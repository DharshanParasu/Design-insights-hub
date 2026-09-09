import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import FileExplorer from './FileExplorer';
import apsService from '../../services/apsService';

import RevitSyncPanel from './RevitSyncPanel';
import { Maximize2, Info, Eye, Zap, AlertTriangle, Box, FolderOpen, RefreshCw } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { ThemedSelect } from '../common';

const APSViewer = ({ config = {}, modelUrns = [], projectData, onViewerReady, onModelLoaded, currentThematicColors, onPickModel }) => {
    const viewerContainer = useRef(null);
    const viewerRef = useRef(null);
    const [viewer, setViewer] = useState(null);
    const [aggregatedView, setAggregatedView] = useState(null);
    const [error, setError] = useState(null);
    const [availableViews, setAvailableViews] = useState([]);
    const [currentDoc, setCurrentDoc] = useState(null);
    const [selectedViewGuid, setSelectedViewGuid] = useState('');
    const [modelsLoaded, setModelsLoaded] = useState(false);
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

        let aggView = null;

        window.Autodesk.Viewing.Initializer(options, async () => {
            const container = viewerContainer.current;
            if (!container) return;

            aggView = new window.Autodesk.Viewing.AggregatedView();
            await aggView.init(container);
            
            const viewerInstance = aggView.viewer;
            viewerRef.current = viewerInstance;
            setAggregatedView(aggView);
            setViewer(viewerInstance);

            if (onViewerReady) {
                onViewerReady(viewerInstance, aggView);
            }
        });

        const resizeObserver = new ResizeObserver(() => {
            if (viewerRef.current) {
                viewerRef.current.resize();
            }
        });
        resizeObserver.observe(viewerContainer.current);

        return () => {
            if (aggView) {
                aggView.unloadAll();
            }
            if (viewerRef.current) {
                viewerRef.current.finish();
                setViewer(null);
                setAggregatedView(null);
            }
            resizeObserver.disconnect();
        };
    }, []);

    // 2. Load Models when viewer is ready or selection changes
    useEffect(() => {
        if (!aggregatedView || !modelUrns || modelUrns.length === 0) return;

        console.log('[APSViewer] Loading models...', modelUrns);
        const allViewsFound = [];

        const loadTasks = modelUrns.map(rawUrn => {
            return new Promise((resolve) => {
                let documentId = String(rawUrn || '').trim();
                if (documentId.startsWith('urn:adsk.wipprod:') || documentId.startsWith('urn:adsk.objects:')) {
                    try {
                        documentId = `urn:${btoa(documentId).replace(/=/g, '')}`;
                    } catch (e) {
                        console.warn('[APSViewer] Base64 encoding fallback for URN:', documentId);
                    }
                } else if (!documentId.startsWith('urn:')) {
                    documentId = `urn:${documentId}`;
                }
                window.Autodesk.Viewing.Document.load(
                    documentId,
                    (doc) => {
                        try {
                            const rootNode = doc.getRoot();
                            
                            // Extract ALL 3D and 2D views
                            const views3d = rootNode.search({ type: 'geometry', role: '3d' });
                            const views2d = rootNode.search({ type: 'geometry', role: '2d' });
                            
                            let modelName = 'Model';
                            try {
                                const pModel = projectData?.models?.find(m => m && (m.urn === rawUrn || m.urn === documentId));
                                modelName = pModel?.name || (rootNode?.name ? rootNode.name() : 'Model');
                            } catch (e) {
                                modelName = rootNode?.name ? rootNode.name() : 'Model';
                            }
                            
                            views3d.forEach(v => allViewsFound.push({ node: v, doc, modelName, type: '3D' }));
                            views2d.forEach(v => allViewsFound.push({ node: v, doc, modelName, type: '2D' }));
                            
                            console.log(`[APSViewer] Extracted ${views3d.length} 3D views and ${views2d.length} 2D views for ${modelName}`);

                            const defaultModel = (views3d && views3d.length > 0)
                                ? views3d[0]
                                : rootNode.getDefaultGeometry();

                            resolve({ urn: documentId, doc, viewable: defaultModel });
                        } catch (err) {
                            console.error('[APSViewer] Error processing document:', err);
                            resolve(null);
                        }
                    },
                    (err) => {
                        console.error('[APSViewer] Error loading document metadata:', err);
                        resolve(null); // Resolve with null to let others load
                    }
                );
            });
        });

        Promise.all(loadTasks).then(docs => {
            const validDocs = docs.filter(d => d && d.doc && d.viewable);
            if (validDocs.length === 0) {
                console.error('[APSViewer] No valid docs found to load.');
                setError('Failed to load any valid 3D models.');
                return;
            }

            setAvailableViews(allViewsFound);
            setError(null);

            aggregatedView.setNodes(validDocs.map(d => d.viewable)).then((nodes) => {
                console.log('[APSViewer] Nodes set. Waiting for models to initialize...');
                
                let loadedCount = 0;
                const totalTarget = validDocs.length;

                const onModelLoadedHandler = (event) => {
                    loadedCount++;
                    console.log(`[APSViewer] Model ${loadedCount}/${totalTarget} initialized:`, event.model.getSeedUrn());
                    
                    if (loadedCount >= totalTarget) {
                        viewer.removeEventListener(window.Autodesk.Viewing.MODEL_ROOT_LOADED_EVENT, onModelLoadedHandler);
                        
                        setTimeout(() => {
                            setModelsLoaded(true);
                            viewer.resize();
                            viewer.impl.invalidate(true, true, true);
                            
                            // Ensure something is visible
                            const allModels = viewer.getAllModels();
                            if (allModels.length > 0) {
                                viewer.fitToView(allModels);
                            }

                            if (onModelLoaded) onModelLoaded(viewer, aggregatedView);
                        }, 500);
                    }
                };

                viewer.addEventListener(window.Autodesk.Viewing.MODEL_ROOT_LOADED_EVENT, onModelLoadedHandler);

                // Fallback timeout in case events miss
                setTimeout(() => {
                    viewer.removeEventListener(window.Autodesk.Viewing.MODEL_ROOT_LOADED_EVENT, onModelLoadedHandler);
                    if (!modelsLoaded) {
                        console.log('[APSViewer] Loading timeout/fallback reaching...');
                        setModelsLoaded(true);
                        if (onModelLoaded) onModelLoaded(viewer, aggregatedView);
                    }
                }, 10000);

            }).catch(err => {
                console.error('[APSViewer] setNodes failed:', err);
                setError('Failed to display models: ' + err.message);
            });
        });
    }, [aggregatedView, modelUrns]);

    // 3. Handle Visibility
    useEffect(() => {
        if (!viewer || !projectData?.models) return;
        
        const models = viewer.getAllModels();
        if (models.length === 0 && !modelsLoaded) return;

        console.log('[APSViewer] Updating model visibility:', projectData.models);
        projectData.models.forEach(m => {
            const modelInstance = models.find(mod => {
                const urn = mod.getSeedUrn() || (mod.myData && mod.myData.urn);
                const modelUrn = m.urn.startsWith('urn:') ? m.urn : `urn:${m.urn}`;
                const seedUrn = urn && (urn.startsWith('urn:') ? urn : `urn:${urn}`);
                return seedUrn === modelUrn;
            });
            
            if (modelInstance) {
                modelInstance.setInvisible(!!m.hidden);
            }
        });
        viewer.impl.invalidate(true, true, true);
    }, [viewer, projectData?.models, modelsLoaded]);

    const handleViewChange = (e) => {
        const guid = e.target.value;
        setSelectedViewGuid(guid);
        
        const viewData = availableViews.find(v => v.node.guid() === guid);
        if (viewData && viewer) {
            viewer.loadDocumentNode(viewData.doc, viewData.node);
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
            if (modelUrns.length === 0 || !viewer.model) {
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
                            {modelUrns.length > 1 ? `${modelUrns.length} Models Loaded` : title}
                        </h3>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {modelUrns.length > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>View:</span>
                                <ThemedSelect
                                    value={selectedViewGuid}
                                    onChange={(val) => handleViewChange({ target: { value: val } })}
                                    options={
                                        availableViews.length === 0
                                            ? [{ value: '', label: modelsLoaded ? 'No Views Found' : 'Loading Views...' }]
                                            : [
                                                { value: '', label: 'Default View' },
                                                ...availableViews.map(v => ({
                                                    value: v.node.guid(),
                                                    label: `${v.modelName} - ${v.node.name()} (${v.type})`
                                                }))
                                            ]
                                    }
                                    minWidth="160px"
                                />
                            </div>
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
                        background: 'var(--color-bg-base)',
                        position: 'relative'
                    }}
                >
                    {(!viewer || error || modelUrns.length === 0) && (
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
                            background: 'var(--color-bg-base)'
                        }}>
                            <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center mb-3">
                                {error ? (
                                    <AlertTriangle className="w-7 h-7 text-amber-500" />
                                ) : modelUrns.length > 0 ? (
                                    <Box className="w-7 h-7 text-[var(--color-primary)] animate-pulse" />
                                ) : (
                                    <FolderOpen className="w-7 h-7 text-[var(--color-text-muted)]" />
                                )}
                            </div>
                            <div className="text-sm font-bold text-[var(--color-text-base)] mb-1">
                                {error ? '3D Viewing Notice' : (modelUrns.length > 0 ? 'Loading 3D Models...' : 'No Model Selected')}
                            </div>
                            <div className="text-xs text-[var(--color-text-muted)] max-w-sm mb-3">
                                {error
                                    ? (typeof error === 'string' ? error : 'Autodesk Viewing could not render this model derivative.')
                                    : (modelUrns.length === 0 ? 'Please select a model from the list to inspect geometry.' : 'Initializing WebGL scene and streaming geometry...')}
                            </div>
                            {error && (
                                <button
                                    onClick={() => {
                                        setError(null);
                                        window.location.reload();
                                    }}
                                    className="px-4 py-2 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:bg-[var(--color-bg-surface)] text-[var(--color-text-base)] font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                                >
                                    <RefreshCw className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                    <span>Retry Load</span>
                                </button>
                            )}
                            {!error && modelUrns.length === 0 && onPickModel && (
                                <button
                                    onClick={onPickModel}
                                    className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white dark:text-slate-950 font-bold text-xs shadow hover:opacity-90 transition-all flex items-center gap-1.5 cursor-pointer"
                                >
                                    <Box className="w-3.5 h-3.5" />
                                    <span>Browse ACC Models</span>
                                </button>
                            )}
                        </div>
                    )}


                </div>

                {/* Revit Bridge Sync Panel - Bottom Bar */}
                {viewer && modelUrns.length > 0 && (
                    <RevitSyncPanel viewer={viewer} thematicColors={currentThematicColors} />
                )}

            </motion.div>
        </>
    );
};

export default APSViewer;
