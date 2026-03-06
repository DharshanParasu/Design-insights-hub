import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import FileExplorer from './FileExplorer';
import apsService from '../../services/apsService';

import RevitSyncPanel from './RevitSyncPanel';
import { Maximize2, Info, Eye, Zap } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const APSViewer = ({ config = {}, modelUrn, modelName, onViewerReady, onModelLoaded, onRequestFileBrowse, currentThematicColors }) => {
    const viewerContainer = useRef(null);
    const viewerRef = useRef(null); // Always holds latest viewer instance for ResizeObserver
    const [viewer, setViewer] = useState(null);
    const [error, setError] = useState(null);
    const [availableViews, setAvailableViews] = useState([]);
    const [currentDoc, setCurrentDoc] = useState(null);
    const [selectedViewGuid, setSelectedViewGuid] = useState('');
    const { theme } = useTheme();
    const { title = '3D Model Viewer' } = config;

    // 1. Initialize Viewer once
    useEffect(() => {
        if (!viewerContainer.current) return;
        if (typeof window.Autodesk === 'undefined') {
            setError('APS Viewer SDK not loaded.');
            return;
        }

        const options = {
            env: 'AutodeskProduction',
            api: 'derivativeV2',
            getAccessToken: async (onTokenReady) => {
                const token = await apsService.getAccessToken();
                if (token) onTokenReady(token, 3600);
            }
        };

        let viewerInstance = null;

        window.Autodesk.Viewing.Initializer(options, () => {
            const container = viewerContainer.current;
            if (!container) return;
            // Use GuiViewer3D for toolbar support
            viewerInstance = new window.Autodesk.Viewing.GuiViewer3D(container);
            viewerInstance.start();
            viewerRef.current = viewerInstance; // Store in ref immediately
            setViewer(viewerInstance);

            if (onViewerReady) {
                onViewerReady(viewerInstance);
            }
        });

        // ResizeObserver reads from ref so it always has the live viewer instance
        const resizeObserver = new ResizeObserver(() => {
            if (viewerRef.current) {
                viewerRef.current.resize();
            }
        });
        resizeObserver.observe(viewerContainer.current);

        return () => {
            if (viewerInstance) {
                viewerInstance.finish();
                setViewer(null);
            }
            resizeObserver.disconnect();
        };
    }, []);

    // 2. Load Model when viewer is ready or selection changes
    useEffect(() => {
        console.log('[APSViewer] Prop Update:', { viewer: !!viewer, modelUrn });
        if (!viewer || !modelUrn) return;

        const documentId = `urn:${modelUrn}`;
        console.log('[APSViewer] Loading Document:', documentId);

        // Event listener for when model structure/properties are ready
        const onModelReady = () => {
            viewer.removeEventListener(window.Autodesk.Viewing.OBJECT_TREE_CREATED_EVENT, onModelReady);
            console.log('[Viewer] Object tree created, model ready for analytics.');
            if (onModelLoaded) onModelLoaded(viewer);
        };
        viewer.addEventListener(window.Autodesk.Viewing.OBJECT_TREE_CREATED_EVENT, onModelReady);

        window.Autodesk.Viewing.Document.load(
            documentId,
            (doc) => {
                setCurrentDoc(doc);
                // Find all geometry (2d and 3d views)
                const geometryItems = doc.getRoot().search({ type: 'geometry' });
                setAvailableViews(geometryItems || []);

                // Find all 3D viewables
                const geometryItems3d = doc.getRoot().search({ type: 'geometry', role: '3d' });

                // Prefer 3D geometry if available, otherwise fallback to default
                const defaultModel = (geometryItems3d && geometryItems3d.length > 0)
                    ? geometryItems3d[0]
                    : doc.getRoot().getDefaultGeometry();

                if (defaultModel) {
                    setSelectedViewGuid(defaultModel.guid());
                }

                viewer.loadDocumentNode(doc, defaultModel);
                setError(null);
            },
            (errorCode) => {
                console.error('Error loading document:', errorCode);
                setError('Failed to load model.');
            }
        );

        return () => {
            if (viewer) viewer.removeEventListener(window.Autodesk.Viewing.OBJECT_TREE_CREATED_EVENT, onModelReady);
        };
    }, [viewer, modelUrn]);

    const handleModelSelect = (selection) => {
        setSelectedModel(selection);
        setError(null);
    };

    const handleViewChange = (e) => {
        const guid = e.target.value;
        setSelectedViewGuid(guid);
        if (currentDoc && viewer) {
            const viewNode = availableViews.find(v => v.guid() === guid);
            if (viewNode) {
                viewer.loadDocumentNode(currentDoc, viewNode);
            }
        }
    };

    /**
     * Captures the current viewer state as a base64 image
     */
    const handleCapture = async () => {
        return new Promise((resolve, reject) => {
            if (!viewer) {
                return reject(new Error('Viewer is not initialized.'));
            }

            // Check if a model is loaded
            if (!modelUrn || !viewer.model) {
                return reject(new Error('No model is loaded. Please load a 3D model first.'));
            }

            console.log('[APSViewer] Initiating screenshot capture...');
            const timeout = setTimeout(() => {
                reject(new Error('Screenshot capture timed out. Please try again.'));
            }, 8000);

            try {
                // Autodesk Forge Viewer's getScreenShot tool
                viewer.getScreenShot(1024, 768, async (blobOrUrl) => {
                    clearTimeout(timeout);
                    if (!blobOrUrl) {
                        return reject(new Error('Failed to capture viewer screenshot.'));
                    }

                    try {
                        // Handle both Blob objects and Blob URL strings
                        if (typeof blobOrUrl === 'string') {
                            // It's a Blob URL - fetch it to get the actual blob
                            console.log('[APSViewer] Got Blob URL, fetching data...');
                            const response = await fetch(blobOrUrl);
                            const blob = await response.blob();
                            const reader = new FileReader();
                            reader.onloadend = () => {
                                console.log('[APSViewer] Screenshot captured successfully.');
                                resolve(reader.result);
                            };
                            reader.onerror = () => reject(new Error('Failed to read screenshot data.'));
                            reader.readAsDataURL(blob);
                        } else {
                            // It's a Blob object
                            const reader = new FileReader();
                            reader.onloadend = () => {
                                console.log('[APSViewer] Screenshot captured successfully.');
                                resolve(reader.result);
                            };
                            reader.onerror = () => reject(new Error('Failed to read screenshot data.'));
                            reader.readAsDataURL(blobOrUrl);
                        }
                    } catch (e) {
                        reject(new Error('Failed to process screenshot: ' + e.message));
                    }
                });
            } catch (e) {
                clearTimeout(timeout);
                console.error('[APSViewer] Capture error:', e);
                reject(new Error('Screenshot capture failed: ' + e.message));
            }
        });
    };

    return (
        <>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                style={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    background: 'var(--color-bg-elevated)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--color-border)',
                    overflow: 'hidden'
                }}
            >
                <div style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid var(--color-border)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: theme === 'light' ? '#fff' : 'rgba(255,255,255,0.02)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--color-text-subdued)' }}>
                        <span style={{ fontWeight: '500' }}>Project</span>
                        <span style={{ opacity: 0.4 }}>/</span>
                        <h3 style={{ fontSize: '13px', fontWeight: '700', color: 'var(--color-text-base)', margin: 0 }}>
                            {modelName || title}
                        </h3>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {availableViews.length > 1 && (
                            <select
                                value={selectedViewGuid}
                                onChange={handleViewChange}
                                style={{
                                    background: 'var(--color-bg-base)',
                                    color: 'var(--color-text-base)',
                                    border: '1px solid var(--color-border)',
                                    borderRadius: 'var(--radius-sm)',
                                    padding: '4px 8px',
                                    fontSize: '12px',
                                    outline: 'none',
                                    cursor: 'pointer'
                                }}
                            >
                                {availableViews.map((view, idx) => (
                                    <option key={view.guid()} value={view.guid()}>
                                        {view.data.name || `View ${idx + 1}`} ({view.data.role || '2d'})
                                    </option>
                                ))}
                            </select>
                        )}
                        {!error && viewer && (
                            <>
                                <Eye
                                    className="w-3.5 h-3.5 cursor-pointer hover:text-white transition-colors"
                                    style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }}
                                    onClick={() => {
                                        viewer.isolate(0);
                                        viewer.select([]);
                                        viewer.navigation.setRequestHomeView(true);
                                    }}
                                    title="Clear All"
                                />
                                <Zap
                                    className="w-3.5 h-3.5 cursor-pointer hover:text-white transition-colors"
                                    style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }}
                                    onClick={() => viewer?.navigation.setRequestHomeView(true)}
                                    title="Reset View"
                                />
                                <Maximize2
                                    className="w-3.5 h-3.5 cursor-pointer hover:text-white transition-colors"
                                    style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }}
                                    onClick={() => viewer?.navigation.setRequestFitToView(true)}
                                    title="Fit to View"
                                />
                            </>
                        )}
                    </div>
                </div>

                <div
                    ref={viewerContainer}
                    style={{
                        flex: 1,
                        minHeight: 0,
                        overflow: 'hidden',
                        background: 'var(--color-bg-press)',
                        position: 'relative'
                    }}
                >
                    {(!viewer || error || !modelUrn) && (
                        <div style={{
                            position: 'absolute',
                            inset: 0,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: 'var(--spacing-xl)',
                            textAlign: 'center',
                            zIndex: 10,
                            background: 'var(--color-bg-press)' // Ensure opacity
                        }}>
                            <div style={{ fontSize: '64px', marginBottom: 'var(--spacing-md)' }}>
                                {error ? '⚠️' : (modelUrn ? '🏗️' : '📁')}
                            </div>
                            <div style={{
                                fontSize: 'var(--font-size-lg)',
                                fontWeight: 'var(--font-weight-semibold)',
                                color: error ? 'var(--color-error)' : 'var(--color-text-base)',
                                marginBottom: 'var(--spacing-sm)'
                            }}>
                                {error ? error : (modelUrn ? (modelName || 'Loading Model...') : 'No Model Selected')}
                            </div>
                            {error && (
                                <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-subdued)', marginBottom: 'var(--spacing-md)' }}>
                                    Check console for details.
                                </div>
                            )}

                            {!modelUrn && !error && (
                                <div style={{
                                    fontSize: 'var(--font-size-sm)',
                                    color: 'var(--color-text-subdued)',
                                    marginBottom: 'var(--spacing-lg)',
                                    maxWidth: '300px'
                                }}>
                                    Please select a 3D model from the dashboard settings to view it here.
                                </div>
                            )}
                        </div>
                    )}


                </div>

                {/* Revit Bridge Sync Panel - Bottom Bar */}
                {viewer && modelUrn && (
                    <RevitSyncPanel viewer={viewer} thematicColors={currentThematicColors} />
                )}

            </motion.div>
        </>
    );
};

export default APSViewer;
