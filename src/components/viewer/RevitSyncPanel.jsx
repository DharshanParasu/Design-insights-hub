import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Draggable from 'react-draggable';
import {
    Wifi, WifiOff, Monitor, Eye, EyeOff, RotateCcw,
    ChevronDown, ChevronUp, Loader2, CheckCircle2,
    AlertTriangle, XCircle, Link2, GripVertical
} from 'lucide-react';
import revitBridge from '../../services/revitBridgeService';

/**
 * RevitSyncPanel — Floating toolbar for syncing elements between the web viewer and Revit.
 * Shows connection status, provides highlight/isolate/reset controls.
 */
const RevitSyncPanel = ({ viewer }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [connectionMode, setConnectionMode] = useState(null);
    const [isExpanded, setIsExpanded] = useState(false);
    const [lastStatus, setLastStatus] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [selectionCount, setSelectionCount] = useState(0);
    const [relayUrl, setRelayUrl] = useState('');
    const [showSettings, setShowSettings] = useState(false);

    // Listen to bridge events
    useEffect(() => {
        const unsubscribe = revitBridge.onEvent((eventType, data) => {
            switch (eventType) {
                case 'connected':
                    setIsConnected(true);
                    setConnectionMode(data.mode);
                    setLastStatus({ type: 'success', message: 'Connected to Revit' });
                    break;
                case 'disconnected':
                    setIsConnected(false);
                    setConnectionMode(null);
                    break;
                case 'sync-status':
                    setIsSyncing(false);
                    setLastStatus({
                        type: data.status || data.Status,
                        message: data.message || data.Message,
                        count: data.elementCount || data.ElementCount
                    });
                    // Auto-clear status after 5s
                    setTimeout(() => setLastStatus(null), 5000);
                    break;
                case 'error':
                    setIsSyncing(false);
                    setLastStatus({ type: 'error', message: data.message });
                    break;
            }
        });

        return unsubscribe;
    }, []);

    // Track viewer selection count
    useEffect(() => {
        if (!viewer) return;

        const onSelectionChanged = (event) => {
            // Handle both standard and aggregate selection events
            let count = 0;
            if (event.dbIdArray) {
                count = event.dbIdArray.length;
            } else if (event.selections && Array.isArray(event.selections)) {
                count = event.selections.reduce((acc, s) => acc + (s.dbIdArray?.length || 0), 0);
            }

            console.log('[RevitBridge] Selection count changed:', count);
            setSelectionCount(count);
        };

        const SelectionEvents = [
            window.Autodesk?.Viewing?.AGGREGATE_SELECTION_CHANGED_EVENT,
            window.Autodesk?.Viewing?.SELECTION_CHANGED_EVENT
        ].filter(Boolean);

        SelectionEvents.forEach(evt => viewer.addEventListener(evt, onSelectionChanged));

        return () => {
            SelectionEvents.forEach(evt => viewer.removeEventListener(evt, onSelectionChanged));
        };
    }, [viewer]);

    // Connect handler
    const handleConnect = useCallback(() => {
        if (isConnected) {
            revitBridge.disconnect();
        } else {
            revitBridge.connect(relayUrl || null);
        }
    }, [isConnected, relayUrl]);

    // Sync handlers
    const handleHighlight = useCallback(async () => {
        if (!viewer || !isConnected) return;
        setIsSyncing(true);
        const success = await revitBridge.syncViewerSelectionToRevit(viewer, 'highlight');
        if (!success) {
            setIsSyncing(false);
            setLastStatus({ type: 'warning', message: 'No elements selected or no matching IDs.' });
            setTimeout(() => setLastStatus(null), 3000);
        }
    }, [viewer, isConnected]);

    const handleIsolate = useCallback(async () => {
        if (!viewer || !isConnected) return;
        setIsSyncing(true);
        const success = await revitBridge.syncViewerSelectionToRevit(viewer, 'isolate');
        if (!success) {
            setIsSyncing(false);
            setLastStatus({ type: 'warning', message: 'No elements selected or no matching IDs.' });
            setTimeout(() => setLastStatus(null), 3000);
        }
    }, [viewer, isConnected]);

    const handleReset = useCallback(() => {
        if (!isConnected) return;
        setIsSyncing(true);
        revitBridge.resetRevitView();
    }, [isConnected]);

    // Status icon helper
    const getStatusIcon = () => {
        if (!lastStatus) return null;
        switch (lastStatus.type) {
            case 'success': return <CheckCircle2 size={14} style={{ color: '#4ade80' }} />;
            case 'warning': return <AlertTriangle size={14} style={{ color: '#fbbf24' }} />;
            case 'error': return <XCircle size={14} style={{ color: '#f87171' }} />;
            default: return null;
        }
    };

    const nodeRef = useRef(null);

    return (
        <Draggable
            nodeRef={nodeRef}
            handle=".drag-handle"
            bounds="parent"
            defaultPosition={{ x: window.innerWidth - 350, y: 12 }}
        >
            <motion.div
                ref={nodeRef}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{
                    position: 'absolute',
                    zIndex: 100,
                    minWidth: '240px',
                    maxWidth: '320px',
                    cursor: 'move',
                }}
            >
                {/* Main Panel */}
                <div style={{
                    background: 'rgba(15, 15, 20, 0.95)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.5)',
                }}>
                    {/* Header — Always visible with drag handle and shortcut buttons */}
                    <div
                        className="drag-handle"
                        style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '10px 14px',
                            background: 'rgba(255, 255, 255, 0.02)',
                            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                            cursor: 'move',
                        }}
                    >
                        {/* Drag Handle Icon */}
                        <GripVertical size={14} style={{ color: '#6b7280', flexShrink: 0 }} />

                        {/* Connection Indicator */}
                        <div style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: isConnected ? '#4ade80' : '#6b7280',
                            boxShadow: isConnected ? '0 0 8px rgba(74, 222, 128, 0.6)' : 'none',
                            transition: 'all 0.3s ease',
                            flexShrink: 0,
                        }} />

                        <Monitor size={14} style={{ color: isConnected ? '#4ade80' : '#6b7280', flexShrink: 0 }} />

                        <span style={{
                            flex: 1,
                            textAlign: 'left',
                            fontSize: '12px',
                            fontWeight: 600,
                            letterSpacing: '0.02em',
                            color: '#e2e8f0',
                        }}>
                            Revit Bridge
                        </span>

                        {/* Shortcut Buttons - Always Visible */}
                        {isConnected && (
                            <div style={{
                                display: 'flex',
                                gap: '4px',
                                flexShrink: 0,
                            }}>
                                <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleHighlight();
                                    }}
                                    disabled={selectionCount === 0 || isSyncing}
                                    title={selectionCount > 0 ? `Highlight (${selectionCount} selected)` : 'Select elements in viewer to enable highlight'}
                                    style={{
                                        background: selectionCount === 0 || isSyncing
                                            ? 'rgba(255, 255, 255, 0.03)'
                                            : 'rgba(96, 165, 250, 0.15)',
                                        border: 'none',
                                        borderRadius: '6px',
                                        padding: '6px',
                                        cursor: selectionCount === 0 || isSyncing ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        opacity: selectionCount === 0 || isSyncing ? 0.4 : 1,
                                        transition: 'all 0.2s ease',
                                    }}
                                >
                                    <Eye size={14} style={{ color: '#60a5fa' }} />
                                </motion.button>

                                <motion.button
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleIsolate();
                                    }}
                                    disabled={selectionCount === 0 || isSyncing}
                                    title={selectionCount > 0 ? `Isolate (${selectionCount} selected)` : 'Select elements in viewer to enable isolate'}
                                    style={{
                                        background: selectionCount === 0 || isSyncing
                                            ? 'rgba(255, 255, 255, 0.03)'
                                            : 'rgba(192, 132, 252, 0.15)',
                                        border: 'none',
                                        borderRadius: '6px',
                                        padding: '6px',
                                        cursor: selectionCount === 0 || isSyncing ? 'not-allowed' : 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        opacity: selectionCount === 0 || isSyncing ? 0.4 : 1,
                                        transition: 'all 0.2s ease',
                                    }}
                                >
                                    <EyeOff size={14} style={{ color: '#c084fc' }} />
                                </motion.button>
                            </div>
                        )}

                        {isSyncing && (
                            <Loader2 size={14} style={{ color: '#60a5fa', animation: 'spin 1s linear infinite', flexShrink: 0 }} />
                        )}

                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsExpanded(!isExpanded);
                            }}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                padding: '0',
                                display: 'flex',
                                alignItems: 'center',
                                color: '#e2e8f0',
                                flexShrink: 0,
                            }}
                        >
                            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                    </div>

                    {/* Expanded Content */}
                    <AnimatePresence>
                        {isExpanded && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                style={{ overflow: 'hidden' }}
                            >
                                <div style={{
                                    padding: '14px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '10px',
                                }}>
                                    {/* Connection Status */}
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        padding: '8px 10px',
                                        background: isConnected
                                            ? 'rgba(74, 222, 128, 0.08)'
                                            : 'rgba(107, 114, 128, 0.1)',
                                        borderRadius: '8px',
                                        border: `1px solid ${isConnected
                                            ? 'rgba(74, 222, 128, 0.15)'
                                            : 'rgba(107, 114, 128, 0.15)'}`,
                                    }}>
                                        {isConnected ? (
                                            <Wifi size={14} style={{ color: '#4ade80' }} />
                                        ) : (
                                            <WifiOff size={14} style={{ color: '#6b7280' }} />
                                        )}
                                        <span style={{
                                            flex: 1,
                                            fontSize: '11px',
                                            color: isConnected ? '#4ade80' : '#9ca3af',
                                        }}>
                                            {isConnected
                                                ? `Connected (${connectionMode})`
                                                : 'Disconnected'}
                                        </span>
                                        <button
                                            onClick={handleConnect}
                                            style={{
                                                background: isConnected
                                                    ? 'rgba(239, 68, 68, 0.15)'
                                                    : 'rgba(74, 222, 128, 0.15)',
                                                border: 'none',
                                                borderRadius: '6px',
                                                padding: '4px 10px',
                                                fontSize: '10px',
                                                fontWeight: 600,
                                                color: isConnected ? '#f87171' : '#4ade80',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s ease',
                                            }}
                                        >
                                            {isConnected ? 'Disconnect' : 'Connect'}
                                        </button>
                                    </div>

                                    {/* Relay URL Input (toggle) */}
                                    <div>
                                        <button
                                            onClick={() => setShowSettings(!showSettings)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                color: '#6b7280',
                                                fontSize: '10px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '4px',
                                                padding: '0',
                                            }}
                                        >
                                            <Link2 size={10} />
                                            {showSettings ? 'Hide relay settings' : 'Relay settings'}
                                        </button>

                                        <AnimatePresence>
                                            {showSettings && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    style={{ marginTop: '6px' }}
                                                >
                                                    <input
                                                        type="text"
                                                        placeholder="wss://relay.example.com"
                                                        value={relayUrl}
                                                        onChange={(e) => setRelayUrl(e.target.value)}
                                                        style={{
                                                            width: '100%',
                                                            padding: '6px 10px',
                                                            background: 'rgba(255, 255, 255, 0.04)',
                                                            border: '1px solid rgba(255, 255, 255, 0.08)',
                                                            borderRadius: '6px',
                                                            color: '#e2e8f0',
                                                            fontSize: '11px',
                                                            outline: 'none',
                                                            boxSizing: 'border-box',
                                                        }}
                                                    />
                                                    <p style={{
                                                        margin: '4px 0 0',
                                                        fontSize: '9px',
                                                        color: '#6b7280',
                                                    }}>
                                                        For online access. Leave empty for localhost.
                                                    </p>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    {/* Sync Actions */}
                                    {isConnected && (
                                        <div style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '6px',
                                        }}>
                                            <div style={{
                                                fontSize: '10px',
                                                color: '#6b7280',
                                                fontWeight: 500,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em',
                                            }}>
                                                Sync to Revit {selectionCount > 0 && (
                                                    <span style={{ color: '#60a5fa' }}>
                                                        ({selectionCount} selected)
                                                    </span>
                                                )}
                                            </div>

                                            <SyncButton
                                                icon={<RotateCcw size={14} />}
                                                label="Reset Revit View"
                                                onClick={handleReset}
                                                disabled={isSyncing}
                                                color="#6b7280"
                                                fullWidth
                                            />
                                        </div>
                                    )}

                                    {/* Status Feedback */}
                                    <AnimatePresence>
                                        {lastStatus && (
                                            <motion.div
                                                initial={{ opacity: 0, y: 5 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: -5 }}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    padding: '6px 10px',
                                                    borderRadius: '6px',
                                                    fontSize: '11px',
                                                    background: lastStatus.type === 'success'
                                                        ? 'rgba(74, 222, 128, 0.08)'
                                                        : lastStatus.type === 'warning'
                                                            ? 'rgba(251, 191, 36, 0.08)'
                                                            : 'rgba(248, 113, 113, 0.08)',
                                                    color: lastStatus.type === 'success'
                                                        ? '#4ade80'
                                                        : lastStatus.type === 'warning'
                                                            ? '#fbbf24'
                                                            : '#f87171',
                                                }}
                                            >
                                                {getStatusIcon()}
                                                <span>{lastStatus.message}</span>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                {/* Spin animation */}
                <style>{`
                    @keyframes spin {
                        from { transform: rotate(0deg); }
                        to { transform: rotate(360deg); }
                    }
                `}</style>
            </motion.div>
        </Draggable>
    );
};

/**
 * Individual sync action button
 */
const SyncButton = ({ icon, label, onClick, disabled, color, fullWidth }) => (
    <motion.button
        whileHover={disabled ? {} : { scale: 1.02 }}
        whileTap={disabled ? {} : { scale: 0.98 }}
        onClick={onClick}
        disabled={disabled}
        style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            padding: '8px 12px',
            background: disabled
                ? 'rgba(255, 255, 255, 0.02)'
                : `${color}15`,
            border: `1px solid ${disabled ? 'rgba(255, 255, 255, 0.04)' : `${color}25`}`,
            borderRadius: '8px',
            color: disabled ? '#4b5563' : color,
            fontSize: '11px',
            fontWeight: 600,
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.5 : 1,
            transition: 'all 0.2s ease',
            gridColumn: fullWidth ? '1 / -1' : undefined,
        }}
    >
        {icon}
        {label}
    </motion.button>
);

export default RevitSyncPanel;
