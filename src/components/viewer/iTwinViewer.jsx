import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import { Maximize2, RotateCcw, ExternalLink } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import iTwinService from '../../services/iTwinService';

const iTwinViewer = ({
    iTwinId,
    iModelId,
    modelName,
    onRequestFileBrowse,
    config = {},
}) => {
    const { theme } = useTheme();
    const [isLoading, setIsLoading] = useState(true);
    const [iframeKey, setIframeKey] = useState(0); // Used to force reload
    const iframeRef = useRef(null);
    const { title = '3D Model Viewer' } = config;

    // Construct the viewer URL, attempting to append the token
    const viewerUrl = useMemo(() => {
        if (!iTwinId || !iModelId) return '';

        // Use the newer viewer pattern and pass token directly in query parameters
        let url = `https://viewer.itwin.bentley.com/?projectid=${iTwinId}&imodelid=${iModelId}`;

        // Try passing the token in the URL.
        if (iTwinService.accessToken) {
            const cleanToken = iTwinService.accessToken.replace('Bearer ', '');
            // Provide the token exactly how the Bentley SPA handles it
            url += `&token=${cleanToken}#access_token=${cleanToken}`;
        }

        return url;
    }, [iTwinId, iModelId, iframeKey]);

    useEffect(() => {
        if (iTwinId && iModelId) {
            setIsLoading(true);
        }
    }, [iTwinId, iModelId]);

    // Listen for postMessage events from the Bentley Viewer iframe
    useEffect(() => {
        const handleMessage = async (event) => {
            // Ensure the message is coming from the Bentley viewer
            if (!event.origin.includes('bentley.com')) return;

            console.log('[iTwinViewer] Received message from iframe:', event.data);

            // If the viewer is asking for an access token
            if (event.data && typeof event.data === 'object' && (event.data.type === 'getAccessToken' || event.data.action === 'getToken')) {
                const token = await iTwinService.getAccessToken();
                if (token && iframeRef.current && iframeRef.current.contentWindow) {
                    console.log('[iTwinViewer] Sending token back to iframe');
                    iframeRef.current.contentWindow.postMessage({
                        type: 'accessToken',
                        token: token.replace('Bearer ', '')
                    }, event.origin);
                }
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    const handleIframeLoad = () => {
        setIsLoading(false);
    };

    const handleReload = () => {
        setIsLoading(true);
        setIframeKey(prev => prev + 1);
    };

    const handleOpenExternal = () => {
        if (viewerUrl) {
            window.open(viewerUrl, '_blank');
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
            style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--color-bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: `1px solid var(--color-border)`,
                overflow: 'hidden',
                position: 'relative'
            }}
        >
            {/* Toolbar */}
            <div style={{
                padding: '10px 16px',
                borderBottom: `1px solid var(--color-border)`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: theme === 'light' ? '#fff' : 'rgba(255,255,255,0.02)',
                flexShrink: 0
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        padding: '2px 8px', borderRadius: '20px',
                        background: theme === 'light' ? 'rgba(63, 50, 241, 0.08)' : 'rgba(204, 246, 85, 0.08)',
                        border: `1px solid ${theme === 'light' ? 'rgba(63, 50, 241, 0.2)' : 'rgba(204, 246, 85, 0.2)'}`,
                    }}>
                        <span style={{
                            fontSize: '10px',
                            fontWeight: 600,
                            color: theme === 'light' ? '#3F32F1' : '#ccf655',
                            letterSpacing: '0.06em'
                        }}>iTwin Hosted Viewer</span>
                    </div>
                    <span style={{ color: 'var(--color-text-subdued)', opacity: 0.4 }}>/</span>
                    <h3 style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-base)', margin: 0 }}>
                        {modelName || title}
                    </h3>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                    {onRequestFileBrowse && (
                        <button
                            onClick={onRequestFileBrowse}
                            style={buttonStyle}
                            title="Browse iTwin Models"
                        >
                            Browse Models
                        </button>
                    )}
                    <button onClick={handleReload} style={buttonStyle} title="Reload Viewer">
                        <RotateCcw size={14} />
                    </button>
                    <button onClick={handleOpenExternal} style={buttonStyle} title="Open in New Tab">
                        <ExternalLink size={14} />
                    </button>
                </div>
            </div>

            {/* Viewer Area */}
            <div style={{ flex: 1, position: 'relative', background: '#e5e7eb' }}>
                {iTwinId && iModelId ? (
                    <>
                        {isLoading && (
                            <div style={loadingOverlayStyle}>
                                <div style={spinnerStyle(theme)}></div>
                                <span style={{ marginTop: 12, fontSize: 13, color: 'var(--color-text-subdued)' }}>
                                    Loading iTwin Viewer...
                                </span>
                            </div>
                        )}
                        <iframe
                            ref={iframeRef}
                            key={iframeKey}
                            src={viewerUrl}
                            title="iTwin Viewer"
                            style={{
                                width: '100%',
                                height: '100%',
                                border: 'none',
                                display: 'block'
                            }}
                            onLoad={handleIframeLoad}
                            allow="fullscreen"
                        />
                    </>
                ) : (
                    <div style={placeholderContainerStyle}>
                        <div style={{ fontSize: 48, marginBottom: 16 }}>🏢</div>
                        <h4 style={{ margin: '0 0 8px 0', color: 'var(--color-text-base)' }}>Ready to load iModel</h4>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--color-text-subdued)', maxWidth: 280 }}>
                            Select an iModel from the browser to visualize it.
                        </p>
                        {onRequestFileBrowse && (
                            <button
                                onClick={onRequestFileBrowse}
                                style={{
                                    marginTop: 20,
                                    padding: '8px 24px',
                                    borderRadius: 8,
                                    border: '1px solid var(--color-border)',
                                    background: 'var(--color-bg-elevated)',
                                    color: 'var(--color-text-base)',
                                    cursor: 'pointer',
                                    fontSize: 14,
                                    fontWeight: 600
                                }}
                            >
                                Browse Models
                            </button>
                        )}
                    </div>
                )}
            </div>
        </motion.div>
    );
};

// --- Styles ---

const buttonStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '28px',
    height: '28px',
    borderRadius: '6px',
    border: '1px solid var(--color-border)',
    background: 'transparent',
    color: 'var(--color-text-subdued)',
    cursor: 'pointer',
    padding: 0
};

const placeholderContainerStyle = {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    textAlign: 'center',
    padding: 32,
    background: 'var(--color-bg-press)'
};

const loadingOverlayStyle = {
    position: 'absolute',
    inset: 0,
    zIndex: 10,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--color-bg-elevated)',
};

const spinnerStyle = (theme) => ({
    width: '30px',
    height: '30px',
    border: '2px solid var(--color-border)',
    borderTopColor: theme === 'light' ? '#3F32F1' : '#ccf655',
    borderRadius: '50%',
    animation: 'itwin-spin 1s linear infinite'
});

export default iTwinViewer;
