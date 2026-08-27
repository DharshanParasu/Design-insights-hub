import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import GridLayout from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import { useTheme } from '../../context/ThemeContext';
import { storageService } from '../../services/storageService';
import { createPortal } from 'react-dom';
import { useBuilder } from '../../context/BuilderContext';
import PieChart from '../charts/PieChart';
import BarChart from '../charts/BarChart';
import LineChart from '../charts/LineChart';
import KPICard from '../charts/KPICard';
import DataTable from '../charts/DataTable';
import APSViewer from '../viewer/APSViewer';

import TreemapChart from '../charts/TreemapChart';
import LevelsGrid from '../charts/LevelsGrid';
import PropertyFilter from './PropertyFilter';
import ScheduleVisual from '../charts/ScheduleVisual';
import ModelChecker from '../charts/ModelChecker';
import HealthScorecard from '../charts/HealthScorecard';
import TargetGuardrailCard from '../charts/TargetGuardrailCard';
import IssuesTable from '../charts/IssuesTable';
import ModelDiffCard from '../charts/ModelDiffCard';
import MilestoneTracker from '../charts/MilestoneTracker';
import ClashInspector from '../charts/ClashInspector';
import exportUtils from '../../utils/exportUtils';
import { analyticsService } from '../../services/analyticsService';
import apsService from '../../services/apsService';
import { RefreshCw, Zap, FileText, Edit2, LogOut, Loader2, Maximize2, Minimize2, X, Box, Layers, Eye, EyeOff, Settings } from 'lucide-react';

const componentTypes = [
    { type: 'viewer', component: APSViewer },
    { type: 'filter', component: PropertyFilter },
    { type: 'pie', component: PieChart },
    { type: 'bar', component: BarChart },
    { type: 'line', component: LineChart },
    { type: 'kpi', component: KPICard },
    { type: 'table', component: DataTable },
    { type: 'schedule', component: ScheduleVisual },
    { type: 'checker', component: ModelChecker },
    { type: 'health-score', component: HealthScorecard },
    { type: 'target-guardrail', component: TargetGuardrailCard },
    { type: 'issues-table', component: IssuesTable },
    { type: 'model-diff', component: ModelDiffCard },
    { type: 'milestone-tracker', component: MilestoneTracker },
    { type: 'treemap', component: TreemapChart },
    { type: 'levels', component: LevelsGrid },
];

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Dashboard caught an error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{ padding: '40px', color: 'white', textAlign: 'center' }}>
                    <h2>Something went wrong.</h2>
                    <p style={{ color: 'red' }}>{this.state.error && this.state.error.toString()}</p>
                    <button onClick={() => window.location.reload()} className="btn btn-primary">Reload Page</button>
                    <button onClick={this.props.onBack} className="btn btn-secondary" style={{ marginLeft: '10px' }}>Back to Overview</button>
                </div>
            );
        }

        return this.props.children;
    }
}



const DashboardView = () => {
    const { projectId, id } = useParams();
    const navigate = useNavigate();
    const { setBuilderCallbacks } = useBuilder();
    const [dashboard, setDashboard] = useState(null);
    const [loading, setLoading] = useState(true);
    const [pages, setPages] = useState([]);
    const [activePageId, setActivePageId] = useState(null);
    const [viewer, setViewer] = useState(null);
    const [modelLoaded, setModelLoaded] = useState(false);
    const [globalModels, setGlobalModels] = useState([]);

    // Unified Sync State
    const [currentSelection, setCurrentSelection] = useState([]);
    const [masterData, setMasterData] = useState([]);
    const [globalSync, setGlobalSync] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [timelineDate, setTimelineDate] = useState(null);
    const [isFullScreen, setIsFullScreen] = useState(false);


    const [globalScope, setGlobalScope] = useState('all'); // 'all' | 'arch' | 'struct' | 'mep'

    // Revit Bridge Sync State
    const [currentThematicColors, setCurrentThematicColors] = useState({});

    const { theme } = useTheme();
    const accent = theme === 'light' ? '#3F32F1' : '#ccf655';
    const accentRgba = theme === 'light' ? 'rgba(63,50,241,0.3)' : 'rgba(204, 246, 85, 0.3)';

    // Listen to 3D Inspection Events from Governance Widgets
    useEffect(() => {
        const handleInspect3D = (e) => {
            if (!viewer) return;
            const { dbId } = e.detail || {};
            if (dbId) {
                viewer.isolate([dbId]);
                viewer.fitToView([dbId]);
                if (window.THREE) {
                    const red = new window.THREE.Vector4(1, 0.2, 0.2, 0.9);
                    viewer.setThemingColor(dbId, red);
                }
            }
        };

        const handleHighlightTarget = (e) => {
            if (!viewer) return;
            // Highlight active elements with thematic color
            if (window.THREE) {
                const orange = new window.THREE.Vector4(1, 0.5, 0, 0.8);
                // Can apply theming
            }
        };

        window.addEventListener('dih_inspect_element_3d', handleInspect3D);
        window.addEventListener('dih_highlight_target_3d', handleHighlightTarget);
        return () => {
            window.removeEventListener('dih_inspect_element_3d', handleInspect3D);
            window.removeEventListener('dih_highlight_target_3d', handleHighlightTarget);
        };
    }, [viewer]);

    useEffect(() => {
        // EVA icons removed
    }, [dashboard, isRefreshing, globalSync]);

    useEffect(() => {
        try {
            const data = storageService.getDashboard(id);
            if (data) {
                setDashboard(data);

                // Initialize pages and active page
                if (data.pages && data.pages.length > 0) {
                    setPages(data.pages);
                    setActivePageId(data.activePageId || data.pages[0].id);
                } else {
                    // Fallback for unexpected data state (though storageService migrates them)
                    const fallbackPage = {
                        id: 'default',
                        name: 'Dashboard',
                        components: data.components || [],
                        layout: data.layout || []
                    };
                    setPages([fallbackPage]);
                    setActivePageId('default');
                }

                // Handle both legacy (globalModel) and new (projectData.model) structures
                const modelData = data.projectData?.model || data.globalModel;
                const modelsArray = data.projectData?.models || (modelData ? [modelData] : []);

                // Normalize to ensure we have modelUrn
                if (modelsArray && modelsArray.length > 0) {
                    const normalizedModels = modelsArray.map(m => ({
                        ...m,
                        modelUrn: m.urn || m.modelUrn
                    }));
                    setGlobalModels(normalizedModels);
                }
            }
        } catch (err) {
            console.error("Error loading dashboard data:", err);
        } finally {
            setLoading(false);
        }
    }, [id]);



    // Unified Data State
    const [availableProperties, setAvailableProperties] = useState([]);
    const [propertiesLoading, setPropertiesLoading] = useState(false);



    // Responsive Canvas Logic
    // Initialize with mostly full width (subtracting approximate padding) to prevent "shrink" effect on load
    const [canvasWidth, setCanvasWidth] = useState(window.innerWidth - 48);
    const canvasRef = useRef(null);
    const containerRef = useRef(null); // Ref for global container to maximize

    useEffect(() => {
        if (!canvasRef.current) return;

        const resizeObserver = new ResizeObserver(entries => {
            for (let entry of entries) {
                // Subtract 48px padding (24px * 2) to match DashboardBuilder consistency
                const newWidth = entry.contentRect.width;
                if (newWidth > 100) { // Safety check to avoid zero/small width glitches
                    setCanvasWidth(newWidth);
                }
            }
        });

        resizeObserver.observe(canvasRef.current);
        return () => resizeObserver.disconnect();
    }, []);

    // Full Screen Logic
    useEffect(() => {
        const handleFullScreenChange = () => {
            setIsFullScreen(!!document.fullscreenElement);
        };

        document.addEventListener('fullscreenchange', handleFullScreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullScreenChange);
    }, []);

    const toggleFullScreen = async () => {
        if (!containerRef.current) return;

        try {
            if (!document.fullscreenElement) {
                await containerRef.current.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (err) {
            console.error("Error toggling full screen:", err);
        }
    };

    // Auto-load data when model is ready (replacing old processJoins)
    const handleModelLoaded = async (viewerInstance) => {
        console.log('[DashboardView] Model loaded, enabling charts.');
        const targetViewer = viewerInstance || viewer;
        if (targetViewer) {
            setModelLoaded(true);
            setViewer(targetViewer);
            // Trigger initial data load
            await refreshData(targetViewer);
            // Also explicitly fetch properties (redundant with refreshData but safer for initial load)
            await fetchProperties(targetViewer);
        }
    };

    const handleViewerReady = (viewerInstance) => {
        setViewer(viewerInstance);

        // Listen for selection changes
        try {
            viewerInstance.addEventListener(window.Autodesk.Viewing.AGGREGATE_SELECTION_CHANGED_EVENT, (event) => {
                // Check current sync state
                if (!globalSync) return;
                const selection = viewerInstance.getAggregateSelection();
                
                let compositeIds = [];
                selection.forEach(sel => {
                     const modelUrn = sel.model.getSeedUrn() || sel.model.myData?.urn;
                     sel.selection.forEach(dbId => {
                         compositeIds.push(`${modelUrn}-${dbId}`);
                     });
                });
                setCurrentSelection(compositeIds);
            });
        } catch (err) {
            console.error("Error attaching viewer listener:", err);
        }
    };



    const hexToVector4 = (hex) => {
        if (!hex) return null;
        const r = parseInt(hex.slice(1, 3), 16) / 255;
        const g = parseInt(hex.slice(3, 5), 16) / 255;
        const b = parseInt(hex.slice(5, 7), 16) / 255;
        return new window.THREE.Vector4(r, g, b, 0.7);
    };

    const handleFilterClicked = (dbIds, colorHex) => {
        try {
            if (viewer && dbIds && dbIds.length > 0) {
                if (colorHex) {
                    multiModelService.applyThemingColors(viewer, { [colorHex]: dbIds });
                } else {
                    viewer.clearThemingColors();
                }
                multiModelService.applySelection(viewer, dbIds, true, true);
            } else if (viewer) {
                viewer.clearThemingColors();
                multiModelService.applySelection(viewer, []);
            }
        } catch (err) {
            console.error("Error handling filter click:", err);
        }
    };

    const handleThematicColorChange = (aggregation, colorMap, isClear = false) => {
        try {
            if (isClear || !aggregation) {
                if (viewer) viewer.clearThemingColors();
                setCurrentThematicColors({});
                return;
            }

            if (!viewer) return;
            const newThematicColors = {};
            const colorMapWithCompositeIds = {};

            // Support direct { hexColor: [dbId, ...] } format (used by ClashInspector)
            const firstVal = Object.values(aggregation)[0];
            const isDirectMap = Array.isArray(firstVal);

            if (isDirectMap) {
                // Direct format: aggregation IS the color map { hex: [dbIds] }
                Object.entries(aggregation).forEach(([colorHex, dbIds]) => {
                    if (colorHex && dbIds?.length) {
                        newThematicColors[colorHex] = dbIds;
                        colorMapWithCompositeIds[colorHex] = dbIds;
                    }
                });
            } else {
                // Standard format: aggregation = { label: { dbIds: [] } }, colorMap = { label: hex }
                Object.keys(aggregation).forEach((label, idx) => {
                    const dbIds = aggregation[label].dbIds || aggregation[label];
                    const colorHex = Array.isArray(colorMap) ? colorMap[idx] : colorMap[label];
                    if (colorHex && dbIds) {
                        if (!newThematicColors[colorHex]) newThematicColors[colorHex] = [];
                        newThematicColors[colorHex].push(...dbIds);
                        
                        if (!colorMapWithCompositeIds[colorHex]) colorMapWithCompositeIds[colorHex] = [];
                        colorMapWithCompositeIds[colorHex].push(...dbIds);
                    }
                });
            }

            multiModelService.applyThemingColors(viewer, colorMapWithCompositeIds);
            setCurrentThematicColors(newThematicColors);
        } catch (err) {
            console.error("Error changing thematic colors:", err);
        }
    };

    const fetchProperties = async (viewerInstance) => {
        if (!viewerInstance || !dashboard?.projectData) return;

        // Pre-populate from masterData if available for instant UI
        if (masterData && masterData.length > 0) {
            const keys = Object.keys(masterData[0]).filter(k => k !== 'dbId' && k !== 'name' && k !== 'id');
            setAvailableProperties(keys.sort());
        }

        setPropertiesLoading(true);
        try {
            const props = await analyticsService.getUnifiedPropertyNames(viewerInstance, dashboard.projectData);
            setAvailableProperties(props);
            console.log('[DashboardView] Properties updated:', props.length);
        } catch (err) {
            console.error('[DashboardView] Failed to fetch properties:', err);
        } finally {
            setPropertiesLoading(false);
        }
    };

    // Derived: current page's components and layout
    const activePage = pages.find(p => p.id === activePageId) || pages[0];
    const pageComponents = activePage?.components || [];
    const pageLayout = activePage?.layout || [];

    const renderComponent = (comp) => {
        const componentObj = componentTypes.find(c => c.type === comp.type);
        if (!componentObj) return null;
        const ComponentType = componentObj.component;

        if (comp.type === 'viewer') {
            return (
                <ComponentType
                    config={comp.config}
                    modelUrns={globalModels.map(m => m.modelUrn)}
                    projectData={{ models: globalModels }}
                    onViewerReady={handleViewerReady}
                    onModelLoaded={handleModelLoaded}
                    currentThematicColors={currentThematicColors}
                />
            );
        }

        return (
            <div style={{ height: '100%', overflow: 'hidden' }}>
                <ComponentType
                    config={comp.config}
                    viewer={modelLoaded ? viewer : null}
                    onDataClick={handleFilterClicked}
                    onThematicColorChange={handleThematicColorChange}
                    scopedDbIds={globalSync && currentSelection.length > 0 ? currentSelection : null}
                    globalSync={globalSync}
                    globalScope={globalScope}
                    masterData={masterData}
                    projectData={{ ...(dashboard?.projectData || {}), projectId }}
                    availableProperties={availableProperties}
                    propertiesLoading={propertiesLoading}
                    timelineDate={timelineDate}
                    onTimelineDateChange={setTimelineDate}
                />
            </div>
        );
    };


    const refreshData = async (viewerOverride = null) => {
        const targetViewer = viewerOverride || viewer;
        console.log('[DashboardView] Refresh Clicked', targetViewer ? 'with viewer' : 'no viewer');

        if (!dashboard?.projectData) return;

        setIsRefreshing(true);

        try {
            const projectData = dashboard.projectData;
            const newSources = { ...projectData.sources };

            // Only refresh Excel if we have a token (skipping deeply nested redundant checks for brevity, assuming similar logic to Builder)
            // Ideally we would share this "refresh sources" logic in a service, but for now we keep it inline to minimize diff risk.
            if (projectData.sources) {
                const token = await apsService.getAccessToken();
                if (token) {
                    for (const [key, source] of Object.entries(newSources)) {
                        if (source.fileUrn && source.type === 'excel') {
                            try {
                                const arrayBuffer = await apsService.getFileContent(source.fileUrn, token);
                                const workbook = window.XLSX.read(arrayBuffer, { type: 'array', cellDates: true });
                                const jsonData = window.XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
                                newSources[key] = { ...source, data: jsonData, lastUpdated: new Date().toISOString() };
                            } catch (e) { console.error('Refesh error', e); }
                        }
                    }
                }
            }

            // Re-fetch ALL Master Data (Calculation happens here inside getAllData)
            if (targetViewer) {
                const updatedProjectData = { ...projectData, sources: newSources };
                // Update local dashboard state to keep it in sync
                setDashboard(prev => ({ ...prev, projectData: updatedProjectData }));

                // Prepare Property List for Fetching
                let modelPropsToFetch = null;
                if (updatedProjectData.schemaConfig && updatedProjectData.schemaConfig.properties) {
                    modelPropsToFetch = Object.values(updatedProjectData.schemaConfig.properties)
                        .filter(p => p.source === 'model' && p.include)
                        .map(p => p.originalName);

                    Object.values(updatedProjectData.sources).forEach(src => {
                        if (src.mapping?.modelKey) modelPropsToFetch.push(src.mapping.modelKey);
                    });
                    modelPropsToFetch = [...new Set(modelPropsToFetch)];
                }

                const allData = await analyticsService.getAllData(targetViewer, updatedProjectData, modelPropsToFetch);

                if (allData && allData.results) {
                    let results = allData.results || [];

                    // Apply Schema Transformations
                    if (updatedProjectData.schemaConfig && updatedProjectData.schemaConfig.properties) {
                        const schemaProps = Object.values(updatedProjectData.schemaConfig.properties).filter(p => p.include);

                        results = results.map(row => {
                            const newRow = { dbId: row.dbId, name: row.name };

                            schemaProps.forEach(prop => {
                                const val = row[prop.originalName];
                                const finalKey = prop.alias || prop.originalName;

                                // Collision Prevention
                                if (newRow[finalKey] !== undefined && (val === undefined || val === null || val === '')) {
                                    return;
                                }

                                // Type Conversion
                                let finalVal = val;
                                if (val !== undefined && val !== null && val !== '') {
                                    if (prop.type === 'number') {
                                        const num = parseFloat(val);
                                        finalVal = isNaN(num) ? 0 : num;
                                    } else if (prop.type === 'date') {
                                        if (val instanceof Date) {
                                            finalVal = val;
                                        } else if (typeof val === 'number' && val > 30000) {
                                            finalVal = new Date(Math.round((val - 25569) * 86400 * 1000));
                                        } else {
                                            const date = new Date(val);
                                            finalVal = isNaN(date.getTime()) ? val : date;
                                        }

                                        if (finalVal instanceof Date && finalVal.getFullYear() <= 1970 && val !== 0 && val !== '0') {
                                            finalVal = val;
                                        }
                                    } else if (prop.type === 'boolean') {
                                        const strVal = String(val).toLowerCase();
                                        finalVal = strVal === 'true' || strVal === '1' || strVal === 'yes';
                                    } else {
                                        finalVal = String(val);
                                    }
                                } else {
                                    finalVal = null;
                                }
                                newRow[finalKey] = finalVal;
                            });
                            return newRow;
                        });
                    }

                    setMasterData(results);
                    console.log('[DashboardView] Master Data Processed:', results.length);
                }

                // Refresh property list for UI
                await fetchProperties(targetViewer);
            }

        } catch (error) {
            console.error('[DashboardView] Error refreshing data:', error);
            alert(`Error during refresh: ${error.message}`);
        } finally {
            setIsRefreshing(false);
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                    <Loader2 className="w-12 h-12" style={{ color: 'var(--color-primary)' }} />
                </motion.div>
            </div>
        );
    }

    if (!dashboard || pages.length === 0) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: 'white' }}>
                <h2>Dashboard Not Found</h2>
                <button onClick={() => navigate(projectId ? `/project/${projectId}` : '/projects')} className="btn btn-primary">Back</button>
            </div>
        );
    }

    return (
        <ErrorBoundary onBack={() => navigate(projectId ? `/project/${projectId}` : '/projects')}>
            <motion.div
                ref={containerRef}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="w-full min-h-screen flex flex-col bg-[var(--color-bg-base)] p-8"
                style={{ overflowY: 'auto' }}
            >
                {/* Header Mounted to Portal */}
                {document.getElementById('builder-header-portal') && createPortal(
                    <div className="flex-1 flex items-center justify-between w-full">
                        {/* Dashboard Info */}
                        <div className="flex items-center gap-2">
                            <div className="text-[var(--color-text-subdued)] text-xs font-semibold uppercase tracking-widest">{projectId ? 'Project' : 'Analytical Hub'}</div>
                            <div className="text-[var(--color-text-subdued)] text-xs">/</div>
                            <h1 className="text-sm font-bold text-[var(--color-text-base)] m-0 tracking-tight">{dashboard.name}</h1>
                        </div>

                        {/* Header Right Actions */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                            {/* Clear Filters Button */}
                            <button
                                onClick={() => {
                                    setCurrentSelection([]);
                                    setTimelineDate(null); // Stop 4D Timeline
                                    if (viewer) {
                                        viewer.clearSelection();
                                        viewer.showAll();
                                    }
                                }}
                                className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-bg-elevated)] transition-colors text-[var(--color-text-base)] text-[12px] font-semibold"
                                title="Clear all filters and selections"
                            >
                                <X className="w-3.5 h-3.5" />
                                CLEAR
                            </button>

                            {/* Interaction Sync Toggle */}
                            {viewer && (
                                <label
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--color-border)] cursor-pointer select-none transition-colors hover:bg-[var(--color-bg-elevated)] text-[var(--color-text-base)] text-[12px] font-semibold"
                                    title="Sync selection across all charts"
                                >
                                    <input
                                        type="checkbox"
                                        checked={globalSync}
                                        onChange={() => {
                                            setGlobalSync(!globalSync);
                                            if (globalSync) setCurrentSelection([]);
                                        }}
                                        className="w-3.5 h-3.5 cursor-pointer rounded-sm border-[var(--color-border)] text-indigo-600 focus:ring-0"
                                    />
                                    <span>SYNC</span>
                                </label>
                            )}

                            {/* Model Visibility Dropdown */}
                            {globalModels.length > 1 && (
                                <div className="relative group">
                                    <button
                                        className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[var(--color-border)] hover:bg-[var(--color-bg-elevated)] transition-colors text-[var(--color-text-base)] text-[12px] font-semibold"
                                        title="Toggle model visibility"
                                    >
                                        <Layers className="w-3.5 h-3.5" />
                                        MODELS
                                    </button>
                                    <div className="absolute right-0 mt-1 w-64 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 p-2">
                                        <div className="text-[10px] font-bold text-[var(--color-text-subdued)] uppercase tracking-wider mb-2 px-2">Loaded Models</div>
                                        <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
                                            {globalModels.map((m, idx) => (
                                                <div 
                                                    key={m.modelUrn + idx}
                                                    className={`flex items-center justify-between p-2 rounded-md hover:bg-white/5 transition-colors cursor-pointer ${m.hidden ? 'opacity-50' : ''}`}
                                                    onClick={() => {
                                                        const newModels = [...globalModels];
                                                        newModels[idx] = { ...m, hidden: !m.hidden };
                                                        setGlobalModels(newModels);
                                                    }}
                                                >
                                                    <div className="flex items-center gap-2 overflow-hidden">
                                                        <Box className={`w-3.5 h-3.5 flex-shrink-0 ${m.hidden ? 'text-gray-500' : 'text-green-400'}`} />
                                                        <span className="text-[11px] font-medium truncate text-[var(--color-text-base)]">{m.name}</span>
                                                    </div>
                                                    {m.hidden ? <EyeOff className="w-3.5 h-3.5 text-gray-500" /> : <Eye className="w-3.5 h-3.5 text-[var(--color-primary)]" />}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="w-px h-6 bg-[var(--color-border)] mx-1" />

                            {/* Full Screen Button */}
                            <button
                                onClick={toggleFullScreen}
                                className="p-1.5 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] hover:bg-[var(--color-bg-elevated)] transition-colors"
                                title={isFullScreen ? "Exit Full Screen" : "Full Screen"}
                            >
                                {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>,
                    document.getElementById('builder-header-portal')
                )}

                {/* Page Navigation Tabs */}
                {pages.length > 1 && (
                    <div className="flex items-center gap-1 px-6 py-2 bg-[var(--color-bg-base)] border-b border-[var(--color-border)] overflow-x-auto no-scrollbar">
                        {pages.map((page) => (
                            <button
                                key={page.id}
                                onClick={() => setActivePageId(page.id)}
                                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap ${activePageId === page.id
                                    ? 'text-white'
                                    : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] hover:text-white border border-[var(--color-border)]'
                                    }`}
                                style={{ background: activePageId === page.id ? 'var(--color-primary)' : '' }}
                            >
                                {page.name}
                            </button>
                        ))}
                    </div>
                )}

                {/* Global Scope Slicer Bar (Multi-Level Governance Filter) */}
                <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl mb-3 gap-3">
                    <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)]">
                            Scope:
                        </span>
                        <button
                            onClick={() => setGlobalScope('all')}
                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${globalScope === 'all'
                                ? 'bg-[var(--color-primary)] text-black shadow-sm'
                                : 'bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] hover:text-white border border-[var(--color-border)]'
                            }`}
                        >
                            🌐 Whole Project
                        </button>
                        <button
                            onClick={() => setGlobalScope('arch')}
                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${globalScope === 'arch'
                                ? 'bg-[#38bdf8] text-black shadow-sm'
                                : 'bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] hover:text-white border border-[var(--color-border)]'
                            }`}
                        >
                            🏛 Architecture
                        </button>
                        <button
                            onClick={() => setGlobalScope('struct')}
                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${globalScope === 'struct'
                                ? 'bg-[#fb923c] text-black shadow-sm'
                                : 'bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] hover:text-white border border-[var(--color-border)]'
                            }`}
                        >
                            ⚙️ Structure
                        </button>
                        <button
                            onClick={() => setGlobalScope('mep')}
                            className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${globalScope === 'mep'
                                ? 'bg-[#84cc16] text-black shadow-sm'
                                : 'bg-[var(--color-bg-surface)] text-[var(--color-text-muted)] hover:text-white border border-[var(--color-border)]'
                            }`}
                        >
                            🔧 MEP Services
                        </button>
                    </div>

                    <button
                        onClick={() => navigate(projectId ? `/project/${projectId}/settings` : '/projects')}
                        className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-primary)] flex items-center gap-1.5 font-bold transition-colors"
                        title="Open Layer 1 Project Governance & Rules Configuration"
                    >
                        <Settings className="w-3.5 h-3.5" />
                        <span>Project Settings</span>
                    </button>
                </div>

                {/* Grid Layout */}
                <div ref={canvasRef} className="flex-1 relative overflow-auto p-1" id="dashboard-canvas">
                    <GridLayout
                        className="layout"
                        layout={pageLayout}
                        cols={12}
                        rowHeight={80}
                        width={canvasWidth}
                        isDraggable={false}
                        isResizable={false}
                        margin={[2, 2]}
                    >
                        {pageComponents.map(comp => (
                            <div key={comp.id} className="border border-white/5 rounded-xl overflow-hidden bg-white/5 backdrop-blur-sm shadow-xl">
                                {renderComponent(comp)}
                            </div>
                        ))}
                    </GridLayout>
                </div>

            </motion.div>
        </ErrorBoundary>
    );
};

export default DashboardView;
