/**
 * Offline Sync Queue for Design Insights Hub
 * Ensures that if Azure SQL Server or network connectivity fails,
 * all project edits, dashboards, governance configs, and audit snapshots
 * are safely held in localStorage and automatically retried once restored.
 */

const QUEUE_KEY = 'dih_offline_sync_queue';

class OfflineSyncQueue {
    constructor() {
        this.isProcessing = false;
        if (typeof window !== 'undefined') {
            window.addEventListener('online', () => this.flush());
            // Periodic retry every 60 seconds
            setInterval(() => this.flush(), 60000);
        }
    }

    getQueue() {
        try {
            const raw = localStorage.getItem(QUEUE_KEY);
            return raw ? JSON.parse(raw) : [];
        } catch {
            return [];
        }
    }

    enqueue(url, method, body) {
        try {
            const queue = this.getQueue();
            queue.push({
                id: crypto.randomUUID(),
                url,
                method,
                body,
                timestamp: new Date().toISOString()
            });
            localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
            console.info(`[OfflineSyncQueue] Saved mutation for ${url} in offline outbox (${queue.length} pending).`);
        } catch (e) {
            console.warn('[OfflineSyncQueue] Failed to enqueue mutation:', e);
        }
    }

    async flush() {
        if (this.isProcessing) return;
        if (typeof navigator !== 'undefined' && !navigator.onLine) return;

        this.isProcessing = true;

        try {
            const queue = this.getQueue();
            if (queue.length === 0) {
                this.isProcessing = false;
                return;
            }

            console.info(`[OfflineSyncQueue] Attempting to flush ${queue.length} pending mutations to server...`);
            const remaining = [];

            for (const item of queue) {
                try {
                    const res = await fetch(item.url, {
                        method: item.method,
                        headers: { 'Content-Type': 'application/json' },
                        body: item.body ? JSON.stringify(item.body) : undefined
                    });

                    if (!res.ok && res.status >= 500) {
                        // Server or DB error, retain in queue for next cycle
                        remaining.push(item);
                    }
                } catch (err) {
                    // Network unreachable, keep for next cycle
                    remaining.push(item);
                }
            }

            localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));

            if (remaining.length === 0) {
                console.info('[OfflineSyncQueue] All pending mutations successfully synchronized to database.');
            }
        } catch (e) {
            console.warn('[OfflineSyncQueue] Flush error:', e);
        } finally {
            this.isProcessing = false;
        }
    }

    /**
     * Executes a fetch, and automatically enqueues to the offline outbox if the server/DB fails
     */
    async sendWithFallback(url, method, body) {
        try {
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: body ? JSON.stringify(body) : undefined
            });

            if (!res.ok) {
                console.warn(`[OfflineSyncQueue] Server returned ${res.status} for ${url}. Enqueueing to outbox.`);
                this.enqueue(url, method, body);
            }
        } catch (err) {
            console.warn(`[OfflineSyncQueue] Network/DB unavailable for ${url}. Enqueueing to outbox.`);
            this.enqueue(url, method, body);
        }
    }
}

export const offlineSyncQueue = new OfflineSyncQueue();
export default offlineSyncQueue;
