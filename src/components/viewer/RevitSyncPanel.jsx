import { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Draggable from 'react-draggable';
import {
    Wifi, WifiOff, Monitor, Eye, EyeOff, RotateCcw,
    ChevronDown, ChevronUp, Loader2, CheckCircle2,
    AlertTriangle, XCircle, Link2, GripVertical, Minimize2
} from 'lucide-react';
import revitBridge from '../../services/revitBridgeService';

/**
 * RevitSyncPanel — Floating toolbar for syncing elements between the web viewer and Revit.
 * Shows connection status, provides highlight/isolate/reset controls.
 */
const RevitSyncPanel = ({ viewer }) => {
    const [isConnected, setIsConnected] = useState(false);
    const [connectionMode, setConnectionMode] = useState(null);
    const [isExpanded, setIsExpanded] = useState(false); // Controls minimized vs expanded
    const [isPanelOpen, setIsPanelOpen] = useState(true); // Controls panel visibility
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
                    // Auto-open panel on connect if it was minimized
                    if (!isExpanded) setIsExpanded(true);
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
    }, [isExpanded]);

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

    // Render using Portal to escape parent transforms/clipping
    if (typeof document === 'undefined') return null;

    return createPortal(
        <AnimatePresence mode="wait">
            {!isExpanded ? (
                // Minimized "Bubble" State
                <motion.button
                    key="bubble"
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsExpanded(true)}
                    style={{
                        position: 'fixed',
                        bottom: '24px',
                        right: '90px', // Offset from AI Chat if needed, or adjust
                        zIndex: 9999,
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: isConnected ? 'rgba(74, 222, 128, 0.15)' : 'rgba(15, 15, 20, 0.9)',
                        backdropFilter: 'blur(10px)',
                        border: `1px solid ${isConnected ? 'rgba(74, 222, 128, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.4)',
                        color: isConnected ? '#4ade80' : '#9ca3af',
                    }}
                    title="Open Revit Bridge"
                >
                    <Monitor size={20} />
                    {isConnected && (
                        <span style={{
                            position: 'absolute',
                            top: '10px',
                            right: '10px',
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: '#4ade80',
                            boxShadow: '0 0 8px #4ade80'
                        }} />
                    )}
                </motion.button>
            ) : (
                // Expanded Draggable Panel
                <Draggable
                    nodeRef={nodeRef}
                    handle=".drag-handle"
                    // bounds="parent" - Removed to allow dragging anywhere on screen since it's portal'd
                    defaultPosition={{ x: window.innerWidth - 360, y: window.innerHeight - 400 }}
                >
                    <motion.div
                        key="panel"
                        ref={nodeRef}
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        style={{
                            position: 'fixed', // Fixed because we're in a portal
                            zIndex: 9999,
                            minWidth: '280px',
                            maxWidth: '320px',
                        }}
                    >
                        {/* Main Panel */}
                        <div style={{
                            background: 'rgba(15, 15, 20, 0.95)',
                            backdropFilter: 'blur(20px)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.6)',
                        }}>
                            {/* Header */}
                            <div
                                className="drag-handle"
                                style={{
                                    width: '100%',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    padding: '12px 16px',
                                    background: 'rgba(255, 255, 255, 0.03)',
                                    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                                    cursor: 'grab',
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <GripVertical size={14} style={{ color: '#6b7280', flexShrink: 0 }} />
                                    <span style={{
                                        fontSize: '13px',
                                        fontWeight: 600,
                                        color: '#e2e8f0',
                                        letterSpacing: '0.5px'
                                    }}>
                                        Revit Bridge
                                    </span>
                                    {isConnected && (
                                        <div style={{
                                            padding: '2px 6px',
                                            borderRadius: '4px',
                                            background: 'rgba(74, 222, 128, 0.1)',
                                            border: '1px solid rgba(74, 222, 128, 0.2)',
                                            color: '#4ade80',
                                            fontSize: '9px',
                                            fontWeight: 700,
                                            textTransform: 'uppercase'
                                        }}>
                                            Connected
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={() => setIsExpanded(false)}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        color: '#9ca3af',
                                        cursor: 'pointer',
                                        padding: '4px',
                                        borderRadius: '4px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        transition: 'all 0.2s'
                                    }}
                                    className="hover:bg-white/10 hover:text-white"
                                >
                                    <Minimize2 size={14} />
                                </button>
                            </div>

                            {/* Content */}
                            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>

                                {/* Connection Control */}
                                {!isConnected && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <input
                                                type="text"
                                                placeholder="wss://relay.example.com (Optional)"
                                                value={relayUrl}
                                                onChange={(e) => setRelayUrl(e.target.value)}
                                                style={{
                                                    flex: 1,
                                                    padding: '8px 12px',
                                                    background: 'rgba(0, 0, 0, 0.3)',
                                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                                    borderRadius: '8px',
                                                    color: '#e2e8f0',
                                                    fontSize: '11px',
                                                    outline: 'none',
                                                }}
                                            />
                                        </div>
                                        <button
                                            onClick={handleConnect}
                                            style={{
                                                width: '100%',
                                                padding: '8px',
                                                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                                border: 'none',
                                                borderRadius: '8px',
                                                color: 'white',
                                                fontSize: '12px',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '8px',
                                                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                                            }}
                                        >
                                            <Wifi size={14} />
                                            Connect to Revit
                                        </button>
                                    </div>
                                )}

                                {/* Main Actions Grid */}
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                                    <SyncButton
                                        icon={<Eye size={14} />}
                                        label="Highlight"
                                        onClick={handleHighlight}
                                        disabled={!isConnected || selectionCount === 0 || isSyncing}
                                        color="#60a5fa"
                                        title={selectionCount > 0 ? `Highlight ${selectionCount} elements in Revit` : 'Select elements first'}
                                    />
                                    <SyncButton
                                        icon={<EyeOff size={14} />}
                                        label="Isolate"
                                        onClick={handleIsolate}
                                        disabled={!isConnected || selectionCount === 0 || isSyncing}
                                        color="#c084fc"
                                        title="Isolate selection in Revit"
                                    />
                                    <SyncButton
                                        icon={<RotateCcw size={14} />}
                                        label="Reset View"
                                        onClick={handleReset}
                                        disabled={!isConnected || isSyncing}
                                        color="#9ca3af"
                                        fullWidth
                                    />
                                </div>

                                {/* Status Feedback */}
                                <AnimatePresence>
                                    {lastStatus && (
                                        <motion.div
                                            initial={{ opacity: 0, height: 0 }}
                                            animate={{ opacity: 1, height: 'auto' }}
                                            exit={{ opacity: 0, height: 0 }}
                                            style={{
                                                fontSize: '11px',
                                                padding: '8px 12px',
                                                background: lastStatus.type === 'success' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                                                border: `1px solid ${lastStatus.type === 'success' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(248, 113, 113, 0.2)'}`,
                                                borderRadius: '8px',
                                                color: lastStatus.type === 'success' ? '#4ade80' : '#f87171',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px'
                                            }}
                                        >
                                            {getStatusIcon()}
                                            {lastStatus.message}
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                {/* Disconnect Button (Small) */}
                                {isConnected && (
                                    <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: '12px', marginTop: '-4px' }}>
                                        <button
                                            onClick={handleConnect}
                                            style={{
                                                width: '100%',
                                                background: 'rgba(248, 113, 113, 0.1)',
                                                border: '1px solid rgba(248, 113, 113, 0.2)',
                                                borderRadius: '6px',
                                                padding: '6px',
                                                color: '#f87171',
                                                fontSize: '10px',
                                                fontWeight: 600,
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '6px'
                                            }}
                                        >
                                            <WifiOff size={12} />
                                            Disconnect Bridge
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </motion.div>
                </Draggable>
            )}
        </AnimatePresence>,
        document.body
    );
};

/**
 * Individual sync action button
 */
const SyncButton = ({ icon, label, onClick, disabled, color, fullWidth, title }) => (
    <motion.button
        whileHover={disabled ? {} : { scale: 1.02 }}
        whileTap={disabled ? {} : { scale: 0.98 }}
        onClick={onClick}
        disabled={disabled}
        title={title}
        style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '10px',
            background: disabled
                ? 'rgba(255, 255, 255, 0.03)'
                : `${color}15`,
            border: `1px solid ${disabled ? 'rgba(255, 255, 255, 0.06)' : `${color}30`}`,
            borderRadius: '10px',
            color: disabled ? '#4b5563' : color,
            fontSize: '11px',
            fontWeight: 600,
            cursor: disabled ? 'not-allowed' : 'pointer',
            gridColumn: fullWidth ? '1 / -1' : undefined,
            transition: 'all 0.2s ease',
        }}
    >
        {isSyncing && !disabled ? <Loader2 size={14} className="animate-spin" /> : icon}
        {label}
    </motion.button>
);

export default RevitSyncPanel;
