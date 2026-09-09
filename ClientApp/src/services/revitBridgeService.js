/**
 * RevitBridgeService — WebSocket bridge between Design Insights Hub and Revit
 * 
 * Connects to the Revit Plugin's local WebSocket server (ws://localhost:9001)
 * or a cloud relay for online access. Provides methods to sync element
 * selection from the APS Viewer to Revit (highlight, isolate, reset).
 * 
 * Element ID Mapping:
 *   APS Viewer uses `dbId` (integer) → via getExternalIdMapping() → `externalId` (string)
 *   Revit uses `UniqueId` which is the same as `externalId`
 */

const LOCAL_WS_URL = 'ws://localhost:9001';
const RECONNECT_INTERVAL = 5000;
const HEARTBEAT_INTERVAL = 30000;

class RevitBridgeService {
    constructor() {
        this.ws = null;
        this.sessionId = crypto.randomUUID();
        this.isConnected = false;
        this.connectionMode = null; // 'local' | 'relay'
        this.listeners = new Set();
        this._reconnectTimer = null;
        this._heartbeatTimer = null;
        this._manualDisconnect = false;
        this._lastStatus = null;
    }

    // ── Connection Management ──────────────────────────────────────────

    /**
     * Connect to Revit Bridge.
     * Tries local WebSocket first, falls back to relay URL if provided.
     * @param {string|null} relayUrl - Cloud relay WebSocket URL (optional)
     */
    connect(relayUrl = null) {
        this._manualDisconnect = false;

        // Try local first
        this._tryConnect(LOCAL_WS_URL, 'local')
            .catch(() => {
                if (relayUrl) {
                    console.log('[RevitBridge] Local connection failed, trying relay...');
                    return this._tryConnect(relayUrl, 'relay');
                }
                throw new Error('Local WebSocket not available and no relay URL provided.');
            })
            .catch(err => {
                console.warn('[RevitBridge] Connection failed:', err.message);
                this._notify('error', { message: err.message });
                this._scheduleReconnect(relayUrl);
            });
    }

    /**
     * Disconnect from the bridge.
     */
    disconnect() {
        this._manualDisconnect = true;
        this._clearTimers();
        if (this.ws) {
            this.ws.close();
            this.ws = null;
        }
        this.isConnected = false;
        this.connectionMode = null;
        this._notify('disconnected');
    }

    /**
     * Internal: attempt a WebSocket connection to a specific URL.
     */
    _tryConnect(url, mode) {
        return new Promise((resolve, reject) => {
            try {
                const ws = new WebSocket(url);
                const timeout = setTimeout(() => {
                    ws.close();
                    reject(new Error(`Connection timeout to ${url}`));
                }, 5000);

                ws.onopen = () => {
                    clearTimeout(timeout);
                    this.ws = ws;
                    this.isConnected = true;
                    this.connectionMode = mode;

                    // Register with session ID
                    ws.send(JSON.stringify({
                        type: 'register',
                        role: 'web',
                        sessionId: this.sessionId
                    }));

                    this._startHeartbeat();
                    this._notify('connected', { mode });
                    console.log(`[RevitBridge] Connected via ${mode}: ${url}`);
                    resolve();
                };

                ws.onmessage = (event) => {
                    this._handleMessage(event.data);
                };

                ws.onclose = () => {
                    clearTimeout(timeout);
                    if (this.isConnected) {
                        this.isConnected = false;
                        this.connectionMode = null;
                        this._clearTimers();
                        this._notify('disconnected');
                        if (!this._manualDisconnect) {
                            this._scheduleReconnect();
                        }
                    }
                };

                ws.onerror = (err) => {
                    clearTimeout(timeout);
                    reject(new Error(`WebSocket error for ${url}`));
                };
            } catch (err) {
                reject(err);
            }
        });
    }

    _scheduleReconnect(relayUrl = null) {
        if (this._manualDisconnect) return;
        this._reconnectTimer = setTimeout(() => {
            console.log('[RevitBridge] Attempting reconnect...');
            this.connect(relayUrl);
        }, RECONNECT_INTERVAL);
    }

    _startHeartbeat() {
        this._heartbeatTimer = setInterval(() => {
            if (this.ws && this.ws.readyState === WebSocket.OPEN) {
                this.ws.send(JSON.stringify({
                    type: 'ping',
                    sessionId: this.sessionId
                }));
            }
        }, HEARTBEAT_INTERVAL);
    }

    _clearTimers() {
        if (this._reconnectTimer) {
            clearTimeout(this._reconnectTimer);
            this._reconnectTimer = null;
        }
        if (this._heartbeatTimer) {
            clearInterval(this._heartbeatTimer);
            this._heartbeatTimer = null;
        }
    }

    // ── Sync Commands ──────────────────────────────────────────────────

    /**
     * Send a sync command to Revit.
     * @param {'highlight'|'isolate'|'reset'} action
     * @param {string[]} externalIds - Revit UniqueIds (from APS externalId mapping)
     * @returns {boolean} true if sent successfully
     */
    syncToRevit(action, externalIds = []) {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
            console.warn('[RevitBridge] Not connected. Cannot send sync command.');
            return false;
        }

        const message = {
            type: 'sync-to-revit',
            action,
            elementIds: externalIds,
            sessionId: this.sessionId
        };

        this.ws.send(JSON.stringify(message));
        console.log(`[RevitBridge] Sent: ${action} for ${externalIds.length} elements`);
        return true;
    }

    /**
     * Highlight elements in Revit (blue selection).
     * @param {string[]} externalIds
     */
    highlightInRevit(externalIds) {
        return this.syncToRevit('highlight', externalIds);
    }

    /**
     * Isolate elements in Revit (hide everything else).
     * @param {string[]} externalIds
     */
    isolateInRevit(externalIds) {
        return this.syncToRevit('isolate', externalIds);
    }

    /**
     * Reset Revit view (clear isolation and selection).
     */
    resetRevitView() {
        return this.syncToRevit('reset', []);
    }

    // ── Element ID Mapping ─────────────────────────────────────────────

    /**
     * Convert APS Viewer dbIds to externalIds (Revit UniqueIds).
     * Uses the viewer's built-in external ID mapping.
     * 
     * @param {object} viewer - The APS Viewer instance
     * @param {number[]} dbIds - Array of viewer dbIds
     * @returns {Promise<string[]>} Array of externalIds
     */
    static async getExternalIds(viewer, dbIds) {
        if (!viewer || !viewer.model) {
            console.warn('[RevitBridge] No viewer or model available for ID mapping.');
            return [];
        }

        return new Promise((resolve, reject) => {
            viewer.model.getExternalIdMapping((mapping) => {
                // mapping is { externalId: dbId }, so we need to invert it
                const dbIdToExternalId = {};
                for (const [externalId, dbId] of Object.entries(mapping)) {
                    dbIdToExternalId[dbId] = externalId;
                }

                const result = dbIds
                    .map(id => dbIdToExternalId[id])
                    .filter(Boolean);

                console.log(`[RevitBridge] Mapped ${dbIds.length} dbIds → ${result.length} externalIds`);
                resolve(result);
            }, (err) => {
                console.error('[RevitBridge] Failed to get external ID mapping:', err);
                reject(err);
            });
        });
    }

    /**
     * Convenience: Select in viewer → Get externalIds → Sync to Revit
     * @param {object} viewer - APS Viewer instance
     * @param {'highlight'|'isolate'} action
     */
    async syncViewerSelectionToRevit(viewer, action = 'highlight') {
        if (!viewer) return false;

        const selection = viewer.getSelection();
        if (!selection || selection.length === 0) {
            console.warn('[RevitBridge] No elements selected in viewer.');
            return false;
        }

        const externalIds = await RevitBridgeService.getExternalIds(viewer, selection);
        if (externalIds.length === 0) {
            console.warn('[RevitBridge] No matching externalIds found for selection.');
            return false;
        }

        return this.syncToRevit(action, externalIds);
    }

    /**
     * Send thematic colors to Revit
     * @param {object} viewer - APS Viewer instance
     * @param {object} thematicColors - Map of { hexColor: [dbId, ...] }
     */
    async syncColorsToRevit(viewer, thematicColors) {
        if (!viewer || !thematicColors || Object.keys(thematicColors).length === 0) return false;
        return this._sendColorMapping(viewer, thematicColors);
    }

    /**
     * Clear all persistent thematic colors in Revit.
     * @param {object} viewer - APS Viewer instance
     */
    async clearColorsInRevit(viewer) {
        if (!viewer) return false;
        return this._sendColorMapping(viewer, {}); // Sending empty map triggers clear-then-do-nothing in Revit
    }

    /**
     * Internal helper to send color mappings to Revit.
     */
    async _sendColorMapping(viewer, colorMappingInput) {
        try {
            // Get mapping once to avoid multiple async calls
            const externalIdMapping = await new Promise((resolve, reject) => {
                viewer.model.getExternalIdMapping(resolve, reject);
            });

            const dbIdToExternalId = {};
            for (const [externalId, dbId] of Object.entries(externalIdMapping)) {
                dbIdToExternalId[dbId] = externalId;
            }

            const colorMapping = {};
            for (const [hexColor, dbIds] of Object.entries(colorMappingInput)) {
                const externalIds = dbIds.map(id => dbIdToExternalId[id]).filter(Boolean);
                if (externalIds.length > 0) {
                    colorMapping[hexColor] = externalIds;
                }
            }

            if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
                console.warn('[RevitBridge] Not connected. Cannot send apply_colors command.');
                return false;
            }

            const message = {
                type: 'sync-to-revit',
                action: 'apply_colors',
                colorMapping: colorMapping,
                sessionId: this.sessionId
            };

            this.ws.send(JSON.stringify(message));
            console.log(`[RevitBridge] Sent: apply_colors with ${Object.keys(colorMapping).length} colors`);
            return true;
        } catch (err) {
            console.error('[RevitBridge] Failed to sync colors:', err);
            return false;
        }
    }

    // ── Event Handling ─────────────────────────────────────────────────

    /**
     * Subscribe to bridge events.
     * Events: 'connected', 'disconnected', 'error', 'sync-status'
     * @param {function} callback - (eventType, data) => void
     * @returns {function} Unsubscribe function
     */
    onEvent(callback) {
        this.listeners.add(callback);
        return () => this.listeners.delete(callback);
    }

    _notify(eventType, data = {}) {
        for (const listener of this.listeners) {
            try {
                listener(eventType, data);
            } catch (err) {
                console.error('[RevitBridge] Listener error:', err);
            }
        }
    }

    _handleMessage(raw) {
        try {
            const msg = JSON.parse(raw);

            switch (msg.type || msg.Type) {
                case 'sync-status':
                    this._lastStatus = msg;
                    this._notify('sync-status', msg);
                    break;
                case 'connected':
                    console.log('[RevitBridge] Server confirmed connection:', msg.message || msg.Message);
                    break;
                case 'pong':
                    // Heartbeat response — server is alive
                    break;
                default:
                    console.log('[RevitBridge] Unknown message:', msg);
            }
        } catch (err) {
            console.warn('[RevitBridge] Failed to parse message:', raw);
        }
    }

    // ── Getters ────────────────────────────────────────────────────────

    get connected() {
        return this.isConnected;
    }

    get mode() {
        return this.connectionMode;
    }

    get lastStatus() {
        return this._lastStatus;
    }
}

// Export singleton instance
export const revitBridge = new RevitBridgeService();
export default revitBridge;
