import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Wifi, WifiOff, Monitor, Eye, EyeOff, RotateCcw,
    Loader2, CheckCircle2, AlertTriangle, XCircle, Palette, ChevronUp, ChevronDown
} from 'lucide-react';
import revitBridge from '../../services/revitBridgeService';

/**
 * RevitSyncPanel — Collapsible bottom bar for syncing elements between the web viewer and Revit.
 */
const RevitSyncPanel = ({ viewer, thematicColors }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [lastStatus, setLastStatus] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [selectionCount, setSelectionCount] = useState(0);
    const [isMinimized, setIsMinimized] = useState(false);
    const [relayUrl, setRelayUrl] = useState('');
    const [showSettings, setShowSettings] = useState(false);

    // Listen to bridge events
    useEffect(() => {
        const unsubscribe = revitBridge.onEvent((eventType, data) => {
            if (eventType === 'connected') {
                setIsConnected(true);
                setLastStatus({ type: 'success', message: 'Connected to Revit' });
            } else if (eventType === 'disconnected') {
                setIsConnected(false);
                setLastStatus({ type: 'info', message: 'Disconnected' });
            } else if (eventType === 'sync-status') {
                setIsSyncing(false);
                setLastStatus({
                    type: data.status || data.Status,
                    message: data.message || data.Message,
                });
                setTimeout(() => setLastStatus(null), 4000);
            } else if (eventType === 'error') {
                setIsSyncing(false);
                setLastStatus({ type: 'error', message: data.message });
            }
        });
        return unsubscribe;
    }, []);

    // Track viewer selection count
    useEffect(() => {
        if (!viewer) return;
        const onSelectionChanged = (event) => {
            let count = 0;
            if (event.dbIdArray) {
                count = event.dbIdArray.length;
            } else if (event.selections && Array.isArray(event.selections)) {
                count = event.selections.reduce((acc, s) => acc + (s.dbIdArray?.length || 0), 0);
            }
            setSelectionCount(count);
        };
        const events = [
            window.Autodesk?.Viewing?.AGGREGATE_SELECTION_CHANGED_EVENT,
            window.Autodesk?.Viewing?.SELECTION_CHANGED_EVENT,
        ].filter(Boolean);
        events.forEach(evt => viewer.addEventListener(evt, onSelectionChanged));
        return () => events.forEach(evt => viewer.removeEventListener(evt, onSelectionChanged));
    }, [viewer]);

    const handleConnect = useCallback(() => {
        if (isConnected) {
            revitBridge.disconnect();
        } else {
            revitBridge.connect(relayUrl || null);
        }
    }, [isConnected, relayUrl]);

    const handleHighlight = useCallback(async () => {
        if (!viewer || !isConnected) return;
        setIsSyncing(true);
        const success = await revitBridge.syncViewerSelectionToRevit(viewer, 'highlight');
        if (!success) {
            setIsSyncing(false);
            setLastStatus({ type: 'warning', message: 'No elements selected.' });
            setTimeout(() => setLastStatus(null), 3000);
        }
    }, [viewer, isConnected]);

    const handleIsolate = useCallback(async () => {
        if (!viewer || !isConnected) return;
        setIsSyncing(true);
        const success = await revitBridge.syncViewerSelectionToRevit(viewer, 'isolate');
        if (!success) {
            setIsSyncing(false);
            setLastStatus({ type: 'warning', message: 'No elements selected.' });
            setTimeout(() => setLastStatus(null), 3000);
        }
    }, [viewer, isConnected]);

    const handleSyncColors = useCallback(async () => {
        if (!viewer || !isConnected) return;
        setIsSyncing(true);
        const success = await revitBridge.syncColorsToRevit(viewer, thematicColors);
        if (!success) {
            setIsSyncing(false);
            setLastStatus({ type: 'warning', message: 'No colors to sync.' });
            setTimeout(() => setLastStatus(null), 3000);
        }
    }, [viewer, isConnected, thematicColors]);

    const handleReset = useCallback(() => {
        if (!isConnected) return;
        setIsSyncing(true);
        revitBridge.resetRevitView();
    }, [isConnected]);

    const handleClearColors = useCallback(async () => {
        if (!viewer || !isConnected) return;
        setIsSyncing(true);
        await revitBridge.clearColorsInRevit(viewer);
        setIsSyncing(false);
        setLastStatus({ type: 'success', message: 'Colors cleared in Revit' });
        setTimeout(() => setLastStatus(null), 3000);
    }, [viewer, isConnected]);

    const getStatusColor = () => {
        if (!lastStatus) return null;
        if (lastStatus.type === 'success') return '#4ade80';
        if (lastStatus.type === 'warning') return '#fbbf24';
        if (lastStatus.type === 'error') return '#f87171';
        return '#9ca3af';
    };

    const getStatusIcon = () => {
        if (!lastStatus) return null;
        if (lastStatus.type === 'success') return <CheckCircle2 size={12} />;
        if (lastStatus.type === 'warning') return <AlertTriangle size={12} />;
        if (lastStatus.type === 'error') return <XCircle size={12} />;
        return null;
    };

    return (
        <div
            style={{
                background: 'var(--color-bg-elevated)',
                borderTop: '1px solid var(--color-border)',
                flexShrink: 0,
            }}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
        >
            {/* Minimized State - Just a thin bar */}
            {isMinimized ? (
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '4px 12px',
                        cursor: 'pointer',
                    }}
                    onClick={() => setIsMinimized(false)}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Monitor size={14} style={{ color: isConnected ? '#4ade80' : '#6b7280' }} />
                        <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                            Revit Bridge
                        </span>
                        {isConnected && (
                            <div style={{
                                width: '6px',
                                height: '6px',
                                borderRadius: '50%',
                                background: '#4ade80',
                                boxShadow: '0 0 6px #4ade80',
                            }} />
                        )}
                    </div>
                    <ChevronUp size={14} style={{ color: 'var(--color-text-muted)' }} />
                </div>
            ) : (
                <>
                    {/* Header with minimize button */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 12px',
                        borderBottom: '1px solid var(--color-border)',
                        background: 'var(--color-bg-base)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Monitor size={14} style={{ color: isConnected ? '#4ade80' : '#6b7280' }} />
                            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-base)' }}>
                                Revit Bridge
                            </span>
                            {isConnected && (
                                <>
                                    <div style={{
                                        width: '6px',
                                        height: '6px',
                                        borderRadius: '50%',
                                        background: '#4ade80',
                                        boxShadow: '0 0 6px #4ade80',
                                    }} />
                                    <span style={{
                                        fontSize: '9px',
                                        fontWeight: 600,
                                        color: '#4ade80',
                                        background: 'rgba(74, 222, 128, 0.1)',
                                        padding: '2px 6px',
                                        borderRadius: '4px',
                                    }}>
                                        CONNECTED
                                    </span>
                                </>
                            )}
                        </div>
                        <button
                            onClick={() => setIsMinimized(true)}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'var(--color-text-muted)',
                                cursor: 'pointer',
                                padding: '2px',
                                display: 'flex',
                                alignItems: 'center',
                            }}
                            title="Minimize"
                        >
                            <ChevronDown size={14} />
                        </button>
                    </div>

                    {/* Main Controls */}
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px 12px',
                        flexWrap: 'wrap',
                    }}>
                        {/* Connect/Disconnect Button */}
                        <button
                            onClick={handleConnect}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '6px 12px',
                                background: isConnected ? 'rgba(248, 113, 113, 0.1)' : 'rgba(59, 130, 246, 0.15)',
                                border: `1px solid ${isConnected ? 'rgba(248, 113, 113, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`,
                                borderRadius: '6px',
                                color: isConnected ? '#f87171' : '#60a5fa',
                                fontSize: '10px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                            }}
                        >
                            {isConnected ? <WifiOff size={12} /> : <Wifi size={12} />}
                            {isConnected ? 'Disconnect' : 'Connect'}
                        </button>

                        {/* Settings toggle for relay URL */}
                        {!isConnected && (
                            <button
                                onClick={() => setShowSettings(!showSettings)}
                                style={{
                                    padding: '6px 8px',
                                    background: showSettings ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                                    border: '1px solid var(--color-border)',
                                    borderRadius: '6px',
                                    color: 'var(--color-text-muted)',
                                    fontSize: '10px',
                                    cursor: 'pointer',
                                }}
                                title="Connection Settings"
                            >
                                ⚙️
                            </button>
                        )}

                        {/* Divider */}
                        {isConnected && (
                            <div style={{ width: '1px', height: '20px', background: 'var(--color-border)' }} />
                        )}

                        {/* Action Buttons - Only visible when connected */}
                        {isConnected && (
                            <>
                                <ActionBtn
                                    icon={<Eye size={12} />}
                                    label="Highlight"
                                    onClick={handleHighlight}
                                    disabled={selectionCount === 0 || isSyncing}
                                    color="#60a5fa"
                                    title={selectionCount > 0 ? `Highlight ${selectionCount} elements` : 'Select elements first'}
                                />
                                <ActionBtn
                                    icon={<EyeOff size={12} />}
                                    label="Isolate"
                                    onClick={handleIsolate}
                                    disabled={selectionCount === 0 || isSyncing}
                                    color="#c084fc"
                                    title="Isolate selection in Revit"
                                />
                                <ActionBtn
                                    icon={<Palette size={12} />}
                                    label="Colors"
                                    onClick={handleSyncColors}
                                    disabled={isSyncing || !thematicColors || Object.keys(thematicColors).length === 0}
                                    color="#34d399"
                                    title="Apply dashboard colors to Revit"
                                />
                                <ActionBtn
                                    icon={<XCircle size={12} />}
                                    label="Clear Colors"
                                    onClick={handleClearColors}
                                    disabled={isSyncing}
                                    color="#f87171"
                                    title="Reset persistent colors in Revit"
                                />
                                <ActionBtn
                                    icon={<RotateCcw size={12} />}
                                    label="Reset View"
                                    onClick={handleReset}
                                    disabled={isSyncing}
                                    color="#9ca3af"
                                    title="Reset selection, isolation & colors"
                                />

                                {isSyncing && (
                                    <Loader2 size={14} className="animate-spin" style={{ color: '#60a5fa' }} />
                                )}
                            </>
                        )}

                        {/* Selection Count Badge */}
                        {selectionCount > 0 && isConnected && (
                            <div style={{
                                marginLeft: 'auto',
                                padding: '4px 8px',
                                background: 'rgba(99, 102, 241, 0.1)',
                                border: '1px solid rgba(99, 102, 241, 0.2)',
                                borderRadius: '4px',
                                fontSize: '10px',
                                fontWeight: 600,
                                color: '#818cf8',
                            }}>
                                {selectionCount} selected
                            </div>
                        )}

                        {/* Status Message */}
                        <AnimatePresence>
                            {lastStatus && (
                                <motion.div
                                    initial={{ opacity: 0, x: 10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 10 }}
                                    style={{
                                        marginLeft: (selectionCount > 0 && isConnected) ? '8px' : 'auto',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        padding: '4px 10px',
                                        background: `${getStatusColor()}15`,
                                        border: `1px solid ${getStatusColor()}30`,
                                        borderRadius: '4px',
                                        fontSize: '10px',
                                        color: getStatusColor(),
                                    }}
                                >
                                    {getStatusIcon()}
                                    {lastStatus.message}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* Relay URL Settings (collapsible) */}
                    <AnimatePresence>
                        {showSettings && !isConnected && (
                            <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                style={{ overflow: 'hidden' }}
                            >
                                <div style={{
                                    padding: '8px 12px',
                                    borderTop: '1px solid var(--color-border)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    background: 'var(--color-bg-base)',
                                }}>
                                    <span style={{ fontSize: '10px', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                                        Relay URL:
                                    </span>
                                    <input
                                        type="text"
                                        placeholder="wss://relay.example.com (Optional)"
                                        value={relayUrl}
                                        onChange={(e) => setRelayUrl(e.target.value)}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{
                                            flex: 1,
                                            padding: '6px 10px',
                                            background: 'var(--color-bg-press)',
                                            border: '1px solid var(--color-border)',
                                            borderRadius: '4px',
                                            color: 'var(--color-text-base)',
                                            fontSize: '10px',
                                            outline: 'none',
                                        }}
                                    />
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </>
            )}
        </div>
    );
};

/** Compact action button */
const ActionBtn = ({ icon, label, onClick, disabled, color, title }) => (
    <button
        onClick={onClick}
        disabled={disabled}
        title={title}
        style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            padding: '6px 10px',
            background: disabled ? 'rgba(255, 255, 255, 0.03)' : `${color}15`,
            border: `1px solid ${disabled ? 'var(--color-border)' : `${color}30`}`,
            borderRadius: '6px',
            color: disabled ? 'var(--color-text-muted)' : color,
            fontSize: '10px',
            fontWeight: 600,
            cursor: disabled ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease',
            opacity: disabled ? 0.5 : 1,
        }}
    >
        {icon}
        {label}
    </button>
);

export default RevitSyncPanel;
