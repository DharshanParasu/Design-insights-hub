import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from 'framer-motion';
import FileExplorer from '../viewer/FileExplorer';
import analyticsService from '../../services/analyticsService';
import { useTheme } from '../../context/ThemeContext';

import {
    Box, Calendar, DollarSign, Leaf, Calculator, Eye, EyeOff, AlertTriangle, CheckSquare,
    Database, Save, X, Info, Trash2, Plus, RefreshCw, Inbox, FileSpreadsheet, Search,
    CheckCircle2, XCircle, TableProperties, FileUp, Library, Ghost, Download, Layers,
    ChevronDown, Square, Edit2
} from 'lucide-react';
import SchemaTable from './SchemaTable';
import FormulaBuilder from './FormulaBuilder';
import { validateFormula } from '../../utils/formulaValidator';

const TABS = [
    { id: 'cat-data', label: 'Data Management', isCategory: true },
    { id: 'model', label: '3D Model', icon: Box },
    { id: 'schema', label: 'Schema', icon: TableProperties },
    { id: 'preview', label: 'Data Preview', icon: Eye },
    { id: 'cat-validation', label: 'Validation', isCategory: true },
    { id: 'checker', label: 'Model Checker', icon: CheckSquare },
    { id: 'cat-metrics', label: 'Metrics', isCategory: true },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'cost', label: 'Cost', icon: DollarSign },
    { id: 'carbon', label: 'Carbon', icon: Leaf },
    { id: 'calculations', label: 'Calculations', icon: Calculator }
];

/**
 * Simple multi-select dropdown for filter values
 */
const MultiSelectDropdown = ({ values, selectedValues, onToggle, loading }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const containerRef = React.useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filtered = values.filter(v => String(v).toLowerCase().includes(search.toLowerCase()));
    const safeSelected = Array.isArray(selectedValues) ? selectedValues : [];

    return (
        <div ref={containerRef} style={{ position: 'relative', width: '100%', zIndex: isOpen ? 50 : 1 }}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    width: '100%',
                    padding: '4px 8px',
                    background: 'var(--color-bg-base)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '3px',
                    fontSize: '11px',
                    color: 'var(--color-text-base)',
                    textAlign: 'left',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    minHeight: '26px'
                }}
            >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {safeSelected.length === 0 ? 'Select values...' : `${safeSelected.length} selected`}
                </span>
                <ChevronDown size={12} style={{ opacity: 0.5, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        style={{
                            position: 'absolute',
                            top: 'calc(100% + 4px)',
                            left: 0,
                            right: 0,
                            background: 'var(--color-bg-elevated)',
                            border: '1px solid var(--color-border)',
                            borderRadius: '4px',
                            zIndex: 1000,
                            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                            maxHeight: '250px',
                            display: 'flex',
                            flexDirection: 'column'
                        }}
                    >
                        <div style={{ padding: '6px', borderBottom: '1px solid var(--color-border)' }}>
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search values..."
                                style={{ width: '100%', padding: '4px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '3px', fontSize: '10px', color: 'var(--color-text-base)' }}
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                        <div style={{ overflowY: 'auto', flex: 1, padding: '4px' }}>
                            {loading ? (
                                <div style={{ padding: '10px', textAlign: 'center', fontSize: '10px', color: 'var(--color-text-muted)' }}>Loading...</div>
                            ) : filtered.length === 0 ? (
                                <div style={{ padding: '10px', textAlign: 'center', fontSize: '10px', color: 'var(--color-text-muted)' }}>No values found</div>
                            ) : (
                                filtered.map(v => {
                                    const isSelected = safeSelected.includes(v);
                                    return (
                                        <div
                                            key={v}
                                            onClick={(e) => { e.stopPropagation(); onToggle(v); }}
                                            style={{
                                                padding: '6px 8px',
                                                fontSize: '10px',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                background: isSelected ? 'rgba(var(--color-primary-rgb), 0.1)' : 'transparent',
                                                color: isSelected ? 'var(--color-primary)' : 'var(--color-text-base)',
                                                borderRadius: '2px'
                                            }}
                                            className="hover-highlight"
                                        >
                                            {isSelected ? <CheckSquare size={12} /> : <div style={{ width: 12, height: 12, border: '1px solid var(--color-border)', borderRadius: '2px' }} />}
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v}</span>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                        <div style={{ padding: '6px', borderTop: '1px solid var(--color-border)', display: 'flex', gap: '8px' }}>
                            <button
                                onClick={(e) => { e.stopPropagation(); setSearch(''); setIsOpen(false); }}
                                style={{ flex: 1, padding: '4px', background: 'var(--color-primary)', color: '#ffffff', border: 'none', borderRadius: '3px', fontSize: '10px', cursor: 'pointer', fontWeight: '700' }}
                            >DONE</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

/**
 * Handles individual condition row with dynamic value fetching
 */
const FilterCondition = ({ cond, availableProperties, onUpdate, onRemove, viewer, masterData }) => {
    const [values, setValues] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const isSelectionOp = cond.operator === 'equals' || cond.operator === 'not_equals';
        if (isSelectionOp && cond.property) {
            loadValues(cond.property);
        }
    }, [cond.operator, cond.property, viewer, masterData]);

    const loadValues = async (propName) => {
        setValues([]);
        setLoading(true);
        try {
            if (masterData && masterData.length > 0) {
                const vals = analyticsService.getUniqueValuesFromData(masterData, propName);
                setValues(vals || []);
            } else if (viewer) {
                const vals = await analyticsService.getUniquePropertyValues(viewer, propName);
                setValues(vals || []);
            }
        } finally {
            setLoading(false);
        }
    };

    const handleToggleValue = (val) => {
        const currentSelected = Array.isArray(cond.value) ? cond.value : [];
        const newSelected = currentSelected.includes(val)
            ? currentSelected.filter(v => v !== val)
            : [...currentSelected, val];
        onUpdate({ value: newSelected });
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1fr) 100px minmax(150px, 1.2fr) 24px', gap: '8px', alignItems: 'center', overflow: 'visible' }}>
            <select
                value={cond.property}
                onChange={(e) => onUpdate({ property: e.target.value, value: [] })}
                style={{ padding: '4px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '3px', fontSize: '11px', color: 'var(--color-text-base)' }}
            >
                {availableProperties.map(p => <option key={p} value={p}>{p}</option>)}
            </select>

            <select
                value={cond.operator}
                onChange={(e) => {
                    const newOp = e.target.value;
                    const isSelection = newOp === 'equals' || newOp === 'not_equals';
                    onUpdate({ operator: newOp, value: isSelection ? [] : '' });
                }}
                style={{ padding: '4px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '3px', fontSize: '11px', color: 'var(--color-text-base)' }}
            >
                <option value="exists">Exists</option>
                <option value="equals">Property</option>
                <option value="not_equals">≠ Property</option>
                <option value="regex">Regex</option>
            </select>

            {cond.operator === 'exists' ? (
                <div style={{ fontSize: '10px', color: 'var(--color-text-subdued)', opacity: 0.5 }}>[Check for non-empty]</div>
            ) : (cond.operator === 'equals' || cond.operator === 'not_equals') ? (
                <MultiSelectDropdown
                    values={values}
                    selectedValues={cond.value}
                    onToggle={handleToggleValue}
                    loading={loading}
                />
            ) : (
                <input
                    type="text"
                    value={cond.value}
                    placeholder="Regex pattern..."
                    onChange={(e) => onUpdate({ value: e.target.value })}
                    style={{ padding: '4px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '3px', fontSize: '11px', color: 'var(--color-text-base)' }}
                />
            )}

            <button
                onClick={onRemove}
                style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
                <X size={14} />
            </button>
        </div>
    );
};

/**
 * Handles nested And/Or filter logic for Model Checker rules
 */
const FilterGroup = ({ group, availableProperties, onUpdate, viewer, masterData, depth = 0 }) => {
    const { logic = 'and', conditions = [] } = group;

    const handleUpdateCondition = (index, updates) => {
        const newConditions = [...conditions];
        newConditions[index] = { ...newConditions[index], ...updates };
        onUpdate({ ...group, conditions: newConditions });
    };

    const handleAddCondition = () => {
        onUpdate({
            ...group,
            conditions: [...conditions, { property: availableProperties[0] || 'Category', operator: 'equals', value: '' }]
        });
    };

    const handleAddGroup = () => {
        onUpdate({
            ...group,
            conditions: [...conditions, { logic: 'and', conditions: [] }]
        });
    };

    const handleRemoveCondition = (index) => {
        const newConditions = conditions.filter((_, i) => i !== index);
        onUpdate({ ...group, conditions: newConditions });
    };

    const handleToggleLogic = () => {
        onUpdate({ ...group, logic: logic === 'and' ? 'or' : 'and' });
    };

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '10px',
            background: depth > 0 ? 'rgba(255, 255, 255, 0.03)' : 'transparent',
            borderLeft: depth > 0 ? '2px solid var(--color-primary)' : 'none',
            borderRadius: '4px',
            marginTop: depth > 0 ? '4px' : '0',
            overflow: 'visible',
            position: 'relative'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', background: 'var(--color-bg-base)', borderRadius: '4px', padding: '2px', border: '1px solid var(--color-border)' }}>
                    <button
                        onClick={handleToggleLogic}
                        style={{ padding: '2px 8px', fontSize: '10px', background: logic === 'and' ? 'var(--color-primary)' : 'transparent', color: logic === 'and' ? 'var(--color-bg-base)' : 'var(--color-text-subdued)', border: 'none', borderRadius: '2px', cursor: 'pointer', fontWeight: 'bold' }}
                    >AND</button>
                    <button
                        onClick={handleToggleLogic}
                        style={{ padding: '2px 8px', fontSize: '10px', background: logic === 'or' ? 'var(--color-primary)' : 'transparent', color: logic === 'or' ? 'var(--color-bg-base)' : 'var(--color-text-subdued)', border: 'none', borderRadius: '2px', cursor: 'pointer', fontWeight: 'bold' }}
                    >OR</button>
                </div>

                <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={handleAddCondition} className="btn-icon" title="Add Condition" style={{ color: 'var(--color-primary)' }}>
                        <Plus size={12} />
                    </button>
                    <button onClick={handleAddGroup} className="btn-icon" title="Add Group" style={{ color: 'var(--color-secondary)' }}>
                        <Layers size={12} />
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {conditions.map((cond, idx) => (
                    <div key={idx}>
                        {cond.logic ? (
                            // Sub-group
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                                <div style={{ flex: 1 }}>
                                    <FilterGroup
                                        group={cond}
                                        availableProperties={availableProperties}
                                        onUpdate={(newSubGroup) => handleUpdateCondition(idx, newSubGroup)}
                                        viewer={viewer}
                                        masterData={masterData}
                                        depth={depth + 1}
                                    />
                                </div>
                                <button
                                    onClick={() => handleRemoveCondition(idx)}
                                    style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', padding: '10px 0' }}
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        ) : (
                            // Leaf Condition
                            <FilterCondition
                                cond={cond}
                                availableProperties={availableProperties}
                                onUpdate={(updates) => handleUpdateCondition(idx, updates)}
                                onRemove={() => handleRemoveCondition(idx)}
                                viewer={viewer}
                                masterData={masterData}
                            />
                        )}
                    </div>
                ))}
                {conditions.length === 0 && (
                    <div style={{ fontSize: '10px', color: 'var(--color-text-subdued)', fontStyle: 'italic', textAlign: 'center', padding: '10px' }}>
                        No conditions defined. Rule will apply to all elements.
                    </div>
                )}
            </div>
        </div>
    );
};


const DataSourcesPanel = ({
    projectData,
    onUpdateProjectData,
    viewer,
    onPropertiesLoaded,
    hasViewerComponent,
    onRefreshAll,
    isRefreshing,
    availableProperties,
    isCollapsed,
    masterData,
    modelLoaded,
    forceOpen = false,
    onClose
}) => {
    // Debug: Log when projectData.calculations changes
    useEffect(() => {
        console.log('[DataSourcesPanel] projectData.calculations updated:', projectData?.calculations);
    }, [projectData?.calculations]);
    const { theme } = useTheme();
    const [activeTab, setActiveTab] = useState('model');
    const [showFileExplorer, setShowFileExplorer] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [localProperties, setLocalProperties] = useState([]);
    const [visibleColumns, setVisibleColumns] = useState([]);
    const [showSchemaPopup, setShowSchemaPopup] = useState(false);
    const [pendingSchema, setPendingSchema] = useState(null);
    const [pendingSourceData, setPendingSourceData] = useState(null);
    const [pendingModelScan, setPendingModelScan] = useState(false); // Track if we're waiting for model to load

    // Calculation formula builder state
    const [newCalcName, setNewCalcName] = useState('');
    const [newFormulaState, setNewFormulaState] = useState('');
    const [newFormulaValidation, setNewFormulaValidation] = useState(null);
    const [calcErrorMessage, setCalcErrorMessage] = useState('');
    const [editingCalcIndex, setEditingCalcIndex] = useState(null);

    // Use props if available, otherwise local state
    // const availableProperties = propProperties || localProperties;

    // Helper to merge new properties into schema
    const mergeSchema = (newProps, sourceName, sourceType, detectedTypes = {}) => {
        const currentSchema = projectData.schemaConfig || { properties: {} };
        const newProperties = { ...currentSchema.properties };

        if (!newProps || newProps.length === 0) return;

        newProps.forEach(prop => {
            const uniqueKey = `${sourceName}:${prop}`;

            if (!newProperties[uniqueKey]) {
                newProperties[uniqueKey] = {
                    source: sourceType,
                    sourceName: sourceName,
                    originalName: prop,
                    alias: '',
                    type: detectedTypes[prop] || 'text',
                    include: true
                };
            }
        });

        onUpdateProjectData({
            ...projectData,
            schemaConfig: { properties: newProperties }
        });
    };

    const openSchemaConfig = (newProps, sourceName, sourceType, dataSample = []) => {
        // Auto-detect types if data sample exists
        const detectedTypes = {};
        if (dataSample.length > 0) {
            newProps.forEach(prop => {
                const values = dataSample.map(row => row[prop]).filter(v => v !== undefined && v !== null && v !== '');
                if (values.length === 0) {
                    detectedTypes[prop] = 'text';
                    return;
                }

                const firstVal = values[0];
                if (firstVal instanceof Date) {
                    detectedTypes[prop] = 'date';
                } else if (typeof firstVal === 'number') {
                    detectedTypes[prop] = 'number';
                } else if (typeof firstVal === 'boolean') {
                    detectedTypes[prop] = 'boolean';
                } else {
                    // Try parsing string as date or number
                    const asNum = Number(firstVal);
                    const asDate = new Date(firstVal);
                    if (!isNaN(asNum) && String(firstVal).trim() !== '') {
                        detectedTypes[prop] = 'number';
                    } else if (!isNaN(asDate.getTime()) && String(firstVal).length > 5) {
                        detectedTypes[prop] = 'date';
                    } else {
                        detectedTypes[prop] = 'text';
                    }
                }
            });
        }

        const pendingProps = {};
        newProps.forEach(prop => {
            pendingProps[`${sourceName}:${prop}`] = {
                source: sourceType,
                sourceName: sourceName,
                originalName: prop,
                alias: '',
                type: detectedTypes[prop] || 'text',
                include: true
            };
        });

        setPendingSchema({ properties: pendingProps });
        setPendingSourceData({ sourceName, sourceType, props: newProps });
        setShowSchemaPopup(true);
    };

    const confirmSchemaMerge = () => {
        if (!pendingSchema) return;

        const currentSchema = projectData.schemaConfig || { properties: {} };
        const updatedProperties = { ...currentSchema.properties, ...pendingSchema.properties };

        onUpdateProjectData({
            ...projectData,
            schemaConfig: { properties: updatedProperties },
            isDirty: true
        });

        setShowSchemaPopup(false);
        setPendingSchema(null);
        setPendingSourceData(null);
    };

    // Listen for model load completion to clear the "Waiting for Model" state
    // REMOVED: Conflicted with auto-scan logic. Relying on existing effect at line 500 instead.

    // Auto-populate on tab switch if empty and data exists
    useEffect(() => {
        if (activeTab === 'schema') {
            const hasSchema = projectData.schemaConfig && Object.keys(projectData.schemaConfig.properties).length > 0;
            if (!hasSchema) {
                // Priority: availableProperties (Master List) > localProperties (Local Scan)
                if (availableProperties && availableProperties.length > 0) {
                    console.log("Auto-populating schema from Master List...", availableProperties.length);
                    mergeSchema(availableProperties, 'model', 'model');
                } else if (localProperties.length > 0) {
                    console.log("Auto-populating schema from Local Scan...", localProperties.length);
                    mergeSchema(localProperties, 'model', 'model');
                }
            }
        }
    }, [activeTab, localProperties, availableProperties, projectData.schemaConfig]);

    // AUTO-SCAN LOGIC: Trigger scan when model is loaded if pending
    useEffect(() => {
        if (pendingModelScan && modelLoaded && viewer) {
            console.log("[DataSourcesPanel] Model loaded! Triggering auto-scan...");
            // We don't clear pendingModelScan here yet, fetchProperties will clear it when done
            // to ensure the spinner stays until data is actually ready
            fetchProperties();
        }
    }, [modelLoaded, pendingModelScan, viewer]);


    // Fetch model properties for mapping
    const fetchProperties = async () => {
        if (!viewer) {
            if (!hasViewerComponent) {
                alert("⚠️ scanning requires a 3D Viewer.\n\nPlease add a '3D Viewer' component to your dashboard from the palette on the left.");
                setIsLoading(false);
                setPendingModelScan(false);
            } else {
                console.warn("[DataSourcesPanel] fetchProperties called but viewer not ready.");
                // Don't alert here, the useEffect will retry when viewer is ready
            }
            return;
        }

        setIsLoading(true);
        try {
            const props = await analyticsService.getModelPropertyNames(viewer);
            if (props && props.length > 0) {
                setLocalProperties(props);
                // Update Global Property List in Parent
                if (onPropertiesLoaded) {
                    onPropertiesLoaded(props);
                }
                // Open Schema Config instead of auto-merging
                openSchemaConfig(props, 'model', 'model');
            } else {
                alert("No properties found in the model. Please ensure the model is fully loaded.");
            }
        } catch (err) {
            console.error("[DataSourcesPanel] Scan failed:", err);
            alert("Failed to scan model properties: " + err.message);
        } finally {
            setIsLoading(false);
            setPendingModelScan(false);
            if (isRefreshing && typeof onRefreshAll === 'function') {
                // If we were in a refresh cycle, don't clear refreshing yet - handleSaveData does it
            }
        }
    };

    const handleFileSelect = async (selection) => {
        if (activeTab === 'model') {
            // Handle potential array from multiSelect
            const selections = Array.isArray(selection) ? selection : [selection];
            
            const newModels = selections.map(s => ({
                urn: s.modelUrn,
                name: s.model.name,
                projectName: s.project.name
            }));

            // Update Global Models
            onUpdateProjectData({
                ...projectData,
                models: [...(projectData.models || []), ...newModels]
            });
            
            // Only show loading state if we have a viewer to load it into
            if (hasViewerComponent) {
                setPendingModelScan(true);
                setIsLoading(true); // Show loading state while waiting
            } else {
                alert("Models Linked!\n\nPlease add a '3D Viewer' component to the dashboard to view and scan these models.");
            }
        } else {
            // Handle External Data Sources (Excel)
            if (!selection.model.name.endsWith('.xlsx')) {
                alert("Please select a valid .xlsx file");
                return;
            }

            try {
                setIsLoading(true);
                const buffer = await analyticsService.apsService.getFileContent(
                    selection.model.projectId,
                    selection.model.urn
                );

                const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet);

                if (jsonData && jsonData.length > 0) {
                    const headers = Object.keys(jsonData[0]);
                    // Initialize source config
                    const newSource = {
                        fileName: selection.model.name,
                        urn: selection.model.urn,
                        projectId: selection.model.projectId,
                        headers: headers,
                        data: jsonData,
                        mapping: {
                            modelKey: '',
                            fileKey: ''
                        },
                        isDirty: true
                    };

                    onUpdateProjectData({
                        ...projectData,
                        sources: {
                            ...projectData.sources,
                            [activeTab]: newSource
                        }
                    });

                    // Open Schema Config instead of auto-merging
                    openSchemaConfig(headers, selection.model.name, 'excel', jsonData.slice(0, 10));
                }
            } catch (err) {
                console.error("Error parsing Excel:", err);
                alert("Failed to parse file.");
            } finally {
                setIsLoading(false);
            }
        }
        setShowFileExplorer(false);
    };

    const updateMapping = (key, value) => {
        if (!projectData.sources[activeTab]) return;

        const updatedSource = {
            ...projectData.sources[activeTab],
            mapping: {
                ...projectData.sources[activeTab].mapping,
                [key]: value
            },
            isDirty: true
        };

        onUpdateProjectData({
            ...projectData,
            sources: {
                ...projectData.sources,
                [activeTab]: updatedSource
            }
        });
    };

    const [isExpanded, setIsExpanded] = useState(forceOpen);

    useEffect(() => {
        if (forceOpen) {
            setIsExpanded(true);
        }
    }, [forceOpen]);

    const handleClose = () => {
        setIsExpanded(false);
        onClose?.();
    };

    const containerStyle = {
        position: 'fixed',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '900px',
        height: '700px',
        background: theme === 'dark' ? '#1a1a1a' : '#ffffff',
        opacity: 1,
        backdropFilter: 'none',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--color-border)',
        boxShadow: 'var(--shadow-xl)',
        display: 'flex',
        flexDirection: 'column',
        zIndex: 1000,
        overflow: 'hidden'
    };

    const renderContent = () => (
        <div style={containerStyle}>
            {(isRefreshing || isLoading || pendingModelScan) && (
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: theme === 'dark' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2000,
                    backdropFilter: 'blur(4px)',
                    animation: 'fadeIn 0.2s ease-out'
                }}>
                    <div className="spinner-sm" style={{
                        width: '40px',
                        height: '40px',
                        border: '4px solid var(--color-border)',
                        borderTopColor: 'var(--color-primary)',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite'
                    }}></div>
                    <div style={{
                        marginTop: '16px',
                        color: 'var(--color-text-base)',
                        fontWeight: '700',
                        fontSize: '16px',
                        letterSpacing: '-0.02em'
                    }}>
                        {pendingModelScan
                            ? "Waiting for Model to Load..."
                            : isRefreshing
                                ? "Merging Data..."
                                : "Processing..."}
                    </div>
                </div>
            )}
            {/* Header */}
            <div style={{ padding: '12px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-base)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <div className="flex items-center gap-2">
                        <Database className="w-4 h-4 text-[var(--color-text-base)]" />
                        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: 'var(--color-text-base)' }}>Project Data Sources</h3>
                    </div>
                    {/* Status Indicator */}
                    <div style={{ fontSize: '11px', color: 'var(--color-text-subdued)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {isRefreshing ? (
                            <>
                                <span className="spinner-sm" style={{ width: '8px', height: '8px', border: '1px solid var(--color-text-subdued)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></span>
                                <span>Syncing data...</span>
                            </>
                        ) : masterData && masterData.length > 0 ? (
                            <>
                                <span style={{ color: '#4ade80' }}>●</span>
                                <span>Data Loaded: <strong>{masterData.length}</strong> records</span>
                            </>
                        ) : (
                            <>
                                <span style={{ color: '#fbbf24' }}>●</span>
                                <span>Ready to sync</span>
                            </>
                        )}
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={() => onRefreshAll(true)} // Force refresh on user click
                        disabled={isRefreshing}
                        className="btn btn-primary"
                        style={{ fontSize: '12px', padding: '4px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                        title="Saving changes and merging data"
                    >
                        {isRefreshing ? (
                            <>
                                <RefreshCw className="w-3 h-3 animate-spin" /> Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-3 h-3" /> {projectData.isDirty || Object.values(projectData.sources || {}).some(s => s.isDirty) ? 'Sync & Save Changes' : 'Save Changes'}
                            </>
                        )}
                    </button>
                    <button
                        onClick={handleClose}
                        className="btn-icon"
                        title="Close"
                        style={{ fontSize: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            </div>





            {/* Main Content Area with Vertical Sidebar */}
            <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
                {/* Vertical Sidebar for Tabs */}
                <div style={{ width: '200px', background: 'var(--color-bg-base)', borderRight: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
                    {TABS.map(tab => {
                        if (tab.isCategory) {
                            return (
                                <div key={tab.id} style={{
                                    padding: '16px 16px 8px 16px',
                                    fontSize: '10px',
                                    fontWeight: '800',
                                    textTransform: 'uppercase',
                                    color: 'var(--color-text-muted)',
                                    letterSpacing: '0.05em'
                                }}>
                                    {tab.label}
                                </div>
                            );
                        }

                        const Icon = tab.icon;
                        const source = projectData?.sources?.[tab.id];
                        const status = source?.syncStatus;
                        const stats = source?.matchStats;

                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                style={{
                                    padding: '12px 16px',
                                    background: activeTab === tab.id ? 'var(--color-bg-elevated)' : 'transparent',
                                    border: 'none',
                                    borderLeft: activeTab === tab.id ? '3px solid var(--color-primary)' : '3px solid transparent',
                                    color: activeTab === tab.id ? 'var(--color-text-base)' : 'var(--color-text-subdued)',
                                    cursor: 'pointer',
                                    fontSize: '12px',
                                    fontWeight: activeTab === tab.id ? '600' : '500',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    textAlign: 'left',
                                    transition: 'all 0.2s',
                                    width: '100%'
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <Icon className="w-4 h-4" />
                                    {tab.label}
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    {isRefreshing ? (
                                        <RefreshCw className="w-3 h-3 animate-spin opacity-50" />
                                    ) : (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            {/* Show Match Count if available */}
                                            {tab.id === 'calculations' ? (
                                                projectData.calculations?.length > 0 && (
                                                    <span style={{ fontSize: '10px', opacity: 0.7 }}>{projectData.calculations.length}</span>
                                                )
                                            ) : stats && stats.matchCount >= 0 && (
                                                <span style={{ fontSize: '10px', opacity: 0.7 }}>{stats.matchCount}</span>
                                            )}

                                            {/* Status Dot */}
                                            {tab.id === 'calculations' ? (
                                                projectData.isDirty && (
                                                    <div style={{
                                                        width: '6px',
                                                        height: '6px',
                                                        borderRadius: '50%',
                                                        background: '#f59e0b',
                                                        boxShadow: '0 0 8px #f59e0b'
                                                    }} title="Changes require sync" />
                                                )
                                            ) : (
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    {source?.isDirty ? (
                                                        <div style={{
                                                            width: '6px',
                                                            height: '6px',
                                                            borderRadius: '50%',
                                                            background: '#f59e0b',
                                                            boxShadow: '0 0 8px #f59e0b'
                                                        }} title="Changes require sync" />
                                                    ) : status && (
                                                        <div style={{
                                                            width: '6px',
                                                            height: '6px',
                                                            borderRadius: '50%',
                                                            background: status === 'success' ? '#10b981' : status === 'warning' ? '#f59e0b' : '#ef4444',
                                                            boxShadow: status === 'success' ? '0 0 8px #10b981' : 'none'
                                                        }} />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Content Area */}
                <div style={{ flex: 1, padding: '16px', overflowY: 'auto', position: 'relative' }}>

                    {activeTab === 'calculations' ? (
                        <div>
                            <div style={{ marginBottom: '16px', padding: '12px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '4px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#93c5fd', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Info className="w-4 h-4" /> Create Custom Columns
                                </div>
                                <div style={{ fontSize: '11px', color: '#bfdbfe' }}>
                                    Define new properties using mathematical formulas based on existing data.
                                    <br />Supported functions: ROUND, IF, MIN, MAX, ABS, CONCAT, and more. Use <code>[PropertyName]</code> to reference columns.
                                    <br /><strong>Important:</strong> After adding a calculation, click "SYNC & SAVE CHANGES" at the top to apply it to your data and make it available in charts.
                                </div>
                            </div>

                            {/* List Existing Calculations */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
                                {(!projectData.calculations || projectData.calculations.length === 0) && (
                                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--color-text-subdued)', fontStyle: 'italic' }}>
                                        No calculations defined yet.
                                    </div>
                                )}
                                {(projectData.calculations || []).map((calc, idx) => {
                                    const validation = availableProperties && availableProperties.length > 0
                                        ? validateFormula(calc.formula, availableProperties, masterData?.slice(0, 3))
                                        : null;

                                    return (
                                        <div key={`${calc.name}-${idx}`} style={{ background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '4px', padding: '12px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                                <div style={{ flex: 1 }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                                        <span style={{ fontWeight: '600', fontSize: '12px', color: 'var(--color-text-base)' }}>
                                                            {calc.name}
                                                        </span>
                                                        {validation && (
                                                            validation.isValid ? (
                                                                <CheckCircle2 size={12} color="#10b981" />
                                                            ) : (
                                                                <XCircle size={12} color="#ef4444" />
                                                            )
                                                        )}
                                                    </div>
                                                    <div style={{ fontFamily: 'monospace', fontSize: '11px', color: '#a78bfa' }}>
                                                        = {calc.formula}
                                                    </div>
                                                    {validation && !validation.isValid && validation.errors.length > 0 && (
                                                        <div style={{ fontSize: '10px', color: '#ef4444', marginTop: '4px' }}>
                                                            {validation.errors[0].message}
                                                        </div>
                                                    )}
                                                </div>
                                                <div style={{ display: 'flex', gap: '4px' }}>
                                                    <button
                                                        onClick={() => {
                                                            setEditingCalcIndex(idx);
                                                            setNewCalcName(calc.name);
                                                            setNewFormulaState(calc.formula);
                                                            setCalcErrorMessage('');
                                                            setNewFormulaValidation(null); // Reset validation when editing
                                                        }}
                                                        className="btn-icon"
                                                        style={{ color: '#3b82f6' }}
                                                        title="Edit Calculation"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        onClick={() => {
                                                            const newCalcs = projectData.calculations.filter((_, i) => i !== idx);
                                                            onUpdateProjectData({ ...projectData, calculations: newCalcs, isDirty: true });
                                                        }}
                                                        className="btn-icon"
                                                        style={{ color: '#ef4444' }}
                                                        title="Delete Calculation"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Add/Edit Calculation Form */}
                            <div key={`calc-form-${editingCalcIndex}-${projectData.calculations?.length || 0}`} style={{ borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                                <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--color-text-base)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Plus className="w-4 h-4" />
                                    {editingCalcIndex !== null ? 'Edit Calculation' : 'Add New Calculation'}
                                </div>

                                {/* Column Name Input */}
                                <div style={{ marginBottom: '12px' }}>
                                    <label style={{ fontSize: '10px', color: 'var(--color-text-subdued)', display: 'block', marginBottom: '4px' }}>
                                        COLUMN NAME
                                    </label>
                                    <input
                                        key={`calc-name-${editingCalcIndex}-${projectData.calculations?.length || 0}`}
                                        type="text"
                                        placeholder="e.g. Total Cost"
                                        value={newCalcName}
                                        onChange={(e) => setNewCalcName(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '8px',
                                            background: 'var(--color-bg-base)',
                                            border: '1px solid var(--color-border)',
                                            borderRadius: '4px',
                                            color: 'var(--color-text-base)',
                                            fontSize: '12px'
                                        }}
                                    />
                                </div>

                                {/* Formula Builder */}
                                <div style={{ marginBottom: '12px' }}>
                                    <label style={{ fontSize: '10px', color: 'var(--color-text-subdued)', display: 'block', marginBottom: '4px' }}>
                                        FORMULA
                                    </label>
                                    <FormulaBuilder
                                        formula={newFormulaState}
                                        onFormulaChange={setNewFormulaState}
                                        availableProperties={availableProperties || []}
                                        masterData={masterData}
                                        onValidationChange={setNewFormulaValidation}
                                    />
                                </div>

                                {/* Error/Success Message */}
                                {calcErrorMessage && (
                                    <div style={{
                                        padding: '8px 12px',
                                        background: calcErrorMessage.startsWith('✓') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                        border: calcErrorMessage.startsWith('✓') ? '1px solid #10b981' : '1px solid #ef4444',
                                        borderRadius: '4px',
                                        color: calcErrorMessage.startsWith('✓') ? '#10b981' : '#ef4444',
                                        fontSize: '11px',
                                        marginBottom: '12px'
                                    }}>
                                        {calcErrorMessage}
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                                    {editingCalcIndex !== null && (
                                        <button
                                            className="btn"
                                            onClick={() => {
                                                setEditingCalcIndex(null);
                                                setNewCalcName('');
                                                setNewFormulaState('');
                                                setNewFormulaValidation(null);
                                                setCalcErrorMessage('');
                                            }}
                                        >
                                            Cancel
                                        </button>
                                    )}
                                    <button
                                        className="btn btn-secondary"
                                        onClick={() => {
                                            console.log('[DataSourcesPanel] Add Calculation clicked');
                                            console.log('[DataSourcesPanel] newCalcName:', newCalcName);
                                            console.log('[DataSourcesPanel] newFormulaState:', newFormulaState);
                                            console.log('[DataSourcesPanel] availableProperties:', availableProperties);

                                            // Validate inputs
                                            if (!newCalcName || !newFormulaState) {
                                                console.log('[DataSourcesPanel] Missing name or formula');
                                                setCalcErrorMessage('Please provide both a name and a formula.');
                                                return;
                                            }

                                            // Always validate the formula before saving
                                            const validationResult = validateFormula(
                                                newFormulaState,
                                                availableProperties || [],
                                                null
                                            );

                                            console.log('[DataSourcesPanel] Validation result:', validationResult);

                                            if (!validationResult.isValid) {
                                                console.log('[DataSourcesPanel] Validation failed:', validationResult.errors);
                                                setCalcErrorMessage(`Formula error: ${validationResult.errors[0]?.message || 'Invalid formula'}`);
                                                setNewFormulaValidation(validationResult);
                                                return;
                                            }

                                            // Check for duplicate names (except when editing the same one)
                                            const isDuplicate = projectData.calculations?.some((c, i) =>
                                                c.name === newCalcName && i !== editingCalcIndex
                                            );
                                            if (isDuplicate) {
                                                console.log('[DataSourcesPanel] Duplicate name detected');
                                                setCalcErrorMessage('A calculation with this name already exists.');
                                                return;
                                            }

                                            // Create or update calculation
                                            const newCalc = {
                                                name: newCalcName.trim(),
                                                formula: newFormulaState.trim(),
                                                version: 2,
                                                createdAt: editingCalcIndex !== null
                                                    ? (projectData.calculations[editingCalcIndex]?.createdAt || new Date().toISOString())
                                                    : new Date().toISOString(),
                                                updatedAt: new Date().toISOString()
                                            };

                                            console.log('[DataSourcesPanel] Creating calculation:', newCalc);

                                            let updatedCalcs;
                                            if (editingCalcIndex !== null) {
                                                // Update existing - create completely new array
                                                updatedCalcs = projectData.calculations.map((calc, i) =>
                                                    i === editingCalcIndex ? newCalc : calc
                                                );
                                            } else {
                                                // Add new
                                                updatedCalcs = [...(projectData.calculations || []), newCalc];
                                            }

                                            console.log('[DataSourcesPanel] Updated calculations array:', updatedCalcs);

                                            onUpdateProjectData({
                                                ...projectData,
                                                calculations: updatedCalcs,
                                                isDirty: true
                                            });

                                            console.log('[DataSourcesPanel] Project data updated, triggering refresh...');

                                            // Show success message
                                            setCalcErrorMessage('✓ Calculation saved! Refreshing data...');

                                            // Clear form
                                            setNewCalcName('');
                                            setNewFormulaState('');
                                            setNewFormulaValidation(null);
                                            setEditingCalcIndex(null);

                                            // Trigger data refresh to apply calculations and make them available in charts
                                            // Use setTimeout to ensure state update completes first
                                            setTimeout(() => {
                                                if (onRefreshAll) {
                                                    onRefreshAll(true);
                                                }
                                                // Clear success message after refresh starts
                                                setTimeout(() => {
                                                    setCalcErrorMessage('');
                                                }, 2000);
                                            }, 100);
                                        }}
                                    >
                                        {editingCalcIndex !== null ? 'Update Calculation' : 'Add Calculation'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : activeTab === 'checker' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div style={{ padding: '16px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
                                <div style={{ fontSize: '14px', fontWeight: '600', color: theme === 'light' ? '#2563eb' : '#93c5fd', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <CheckSquare className="w-5 h-5" /> Model Health Rule Sets
                                </div>
                                <div style={{ fontSize: '12px', color: theme === 'light' ? '#3b82f6' : '#bfdbfe', lineHeight: '1.5' }}>
                                    Group validation rules into Sets. Filtering at the Rule Set level allows you to target specific categories or systems for validation.
                                </div>
                            </div>

                            {/* Rule Set Management */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <h4 style={{ margin: 0, fontSize: '13px', fontWeight: '700', color: 'var(--color-text-base)' }}>Rule Sets</h4>

                                    {/* Auto-Migrate Button if Legacy Rules Exist but No Sets */}
                                    {(!projectData.modelChecks || projectData.modelChecks.length === 0) && (projectData.validationRules && projectData.validationRules.length > 0) && (
                                        <button
                                            onClick={() => {
                                                const legacySet = {
                                                    id: 'legacy-set',
                                                    name: 'Legacy Rules',
                                                    description: 'Auto-migrated rules from previous version',
                                                    enabled: true,
                                                    filters: { logic: 'and', conditions: [] },
                                                    rules: projectData.validationRules.map(r => ({ ...r, id: r.id || Date.now() + Math.random() }))
                                                };
                                                onUpdateProjectData({
                                                    ...projectData,
                                                    modelChecks: [legacySet],
                                                    isDirty: true
                                                });
                                            }}
                                            className="btn btn-primary btn-sm"
                                            style={{ marginRight: '8px', background: '#f59e0b', border: 'none', color: '#000' }}
                                        >
                                            <AlertTriangle size={14} style={{ marginRight: '4px' }} /> Migrate Legacy Rules
                                        </button>
                                    )}

                                    <button
                                        onClick={() => {
                                            const newSet = {
                                                id: Date.now(),
                                                name: 'New Rule Set',
                                                description: '',
                                                enabled: true,
                                                filters: { logic: 'and', conditions: [] },
                                                rules: []
                                            };
                                            onUpdateProjectData({
                                                ...projectData,
                                                modelChecks: [...(projectData.modelChecks || []), newSet],
                                                isDirty: true
                                            });
                                        }}
                                        className="btn btn-primary btn-sm"
                                    >
                                        <Plus size={14} style={{ marginRight: '4px' }} /> Create Rule Set
                                    </button>
                                </div>

                                {(!projectData.modelChecks || projectData.modelChecks.length === 0) ? (
                                    <div style={{ textAlign: 'center', padding: '40px', background: 'var(--color-bg-base)', borderRadius: '8px', border: '1px dashed var(--color-border)' }}>
                                        <Layers className="w-8 h-8 opacity-20 mx-auto mb-3" />
                                        <div style={{ color: 'var(--color-text-muted)', fontSize: '13px' }}>No Rule Sets defined. Create one to start.</div>
                                    </div>
                                ) : (
                                    (projectData.modelChecks || []).map((set) => (
                                        <div key={set.id} style={{
                                            background: 'var(--color-bg-base)',
                                            borderRadius: '8px',
                                            border: '1px solid var(--color-border)',
                                            overflow: 'hidden',
                                            marginBottom: '10px'
                                        }}>
                                            {/* Rule Set Header */}
                                            <div style={{
                                                padding: '12px',
                                                background: 'var(--color-bg-elevated)',
                                                borderBottom: '1px solid var(--color-border)',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                cursor: 'pointer'
                                            }}
                                                onClick={() => {
                                                    const updated = projectData.modelChecks.map(s => s.id === set.id ? { ...s, expanded: !s.expanded } : s);
                                                    onUpdateProjectData({ ...projectData, modelChecks: updated });
                                                }}
                                            >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                    {set.expanded ? <ChevronDown size={16} /> : <ChevronDown size={16} style={{ transform: 'rotate(-90deg)' }} />}
                                                    <input
                                                        type="text"
                                                        value={set.name}
                                                        onClick={(e) => e.stopPropagation()}
                                                        onChange={(e) => {
                                                            const updated = projectData.modelChecks.map(s => s.id === set.id ? { ...s, name: e.target.value } : s);
                                                            onUpdateProjectData({ ...projectData, modelChecks: updated, isDirty: true });
                                                        }}
                                                        style={{ background: 'transparent', border: 'none', color: 'var(--color-text-base)', fontWeight: '700', fontSize: '14px', width: '200px' }}
                                                    />
                                                    <span style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>({set.rules?.length || 0} rules)</span>
                                                </div>
                                                <div style={{ display: 'flex', gap: '8px' }}>
                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            const updated = projectData.modelChecks.filter(s => s.id !== set.id);
                                                            onUpdateProjectData({ ...projectData, modelChecks: updated, isDirty: true });
                                                        }}
                                                        className="btn-icon text-red-400 hover:bg-red-400/10"
                                                    >
                                                        <Trash2 size={14} />
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Rule Set Content */}
                                            <AnimatePresence>
                                                {set.expanded && (
                                                    <motion.div
                                                        initial={{ height: 0 }}
                                                        animate={{ height: 'auto' }}
                                                        exit={{ height: 0 }}
                                                        style={{ overflow: 'hidden' }}
                                                    >
                                                        <div style={{ padding: '16px' }}>
                                                            {/* Set-Level Filters */}
                                                            <div style={{ marginBottom: '16px', padding: '12px', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: '6px' }}>
                                                                <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--color-text-subdued)', marginBottom: '8px' }}>
                                                                    Filter Elements (Apply to all rules in this set)
                                                                </div>
                                                                <FilterGroup
                                                                    group={set.filters || { logic: 'and', conditions: [] }}
                                                                    availableProperties={availableProperties}
                                                                    viewer={viewer}
                                                                    masterData={null}
                                                                    onUpdate={(newGroup) => {
                                                                        const updated = projectData.modelChecks.map(s => s.id === set.id ? { ...s, filters: newGroup } : s);
                                                                        onUpdateProjectData({ ...projectData, modelChecks: updated, isDirty: true });
                                                                    }}
                                                                />
                                                            </div>

                                                            {/* Rules in Set */}
                                                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                                                                {(set.rules || []).map((rule, rIdx) => (
                                                                    <div key={rule.id || rIdx} style={{
                                                                        display: 'grid',
                                                                        gridTemplateColumns: '1fr 120px 1fr 40px',
                                                                        gap: '12px',
                                                                        alignItems: 'center',
                                                                        padding: '8px 12px',
                                                                        background: 'var(--color-bg-elevated)',
                                                                        borderRadius: '4px',
                                                                        border: '1px solid var(--color-border)'
                                                                    }}>
                                                                        <div style={{ fontSize: '12px', fontWeight: '500' }}>{rule.property}</div>
                                                                        <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--color-primary)' }}>{rule.operator}</div>
                                                                        <div style={{ fontSize: '11px', fontFamily: 'monospace', opacity: 0.8 }}>{rule.value || '-'}</div>
                                                                        <button
                                                                            onClick={() => {
                                                                                const newRules = set.rules.filter((_, i) => i !== rIdx);
                                                                                const updated = projectData.modelChecks.map(s => s.id === set.id ? { ...s, rules: newRules } : s);
                                                                                onUpdateProjectData({ ...projectData, modelChecks: updated, isDirty: true });
                                                                            }}
                                                                            className="btn-icon text-red-400 hover:bg-red-400/10"
                                                                        >
                                                                            <Trash2 size={12} />
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                                {(!set.rules || set.rules.length === 0) && (
                                                                    <div style={{ fontSize: '11px', color: 'var(--color-text-subdued)', fontStyle: 'italic', padding: '8px' }}>No rules in this set.</div>
                                                                )}
                                                            </div>

                                                            {/* Add Rule Form */}
                                                            <div style={{ padding: '12px', background: 'rgba(0,0,0,0.1)', borderRadius: '6px', border: '1px dashed var(--color-border)' }}>
                                                                <div style={{ fontSize: '11px', fontWeight: '700', marginBottom: '8px', color: 'var(--color-text-subdued)' }}>ADD RULE TO SET</div>
                                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '8px', alignItems: 'end' }}>
                                                                    <div>
                                                                        <select
                                                                            id={`rule-prop-${set.id}`}
                                                                            style={{ width: '100%', padding: '6px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '4px', color: 'var(--color-text-base)', fontSize: '11px' }}
                                                                        >
                                                                            <option value="">Property...</option>
                                                                            {availableProperties.map(p => <option key={p} value={p}>{p}</option>)}
                                                                        </select>
                                                                    </div>
                                                                    <div>
                                                                        <select
                                                                            id={`rule-op-${set.id}`}
                                                                            style={{ width: '100%', padding: '6px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '4px', color: 'var(--color-text-base)', fontSize: '11px' }}
                                                                        >
                                                                            <option value="exists">Exists</option>
                                                                            <option value="regex">Regex</option>
                                                                        </select>
                                                                    </div>
                                                                    <div>
                                                                        <input
                                                                            id={`rule-val-${set.id}`}
                                                                            type="text"
                                                                            placeholder="Pattern..."
                                                                            style={{ width: '100%', padding: '6px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '4px', color: 'var(--color-text-base)', fontSize: '11px' }}
                                                                        />
                                                                    </div>
                                                                    <button
                                                                        onClick={() => {
                                                                            const propEl = document.getElementById(`rule-prop-${set.id}`);
                                                                            const opEl = document.getElementById(`rule-op-${set.id}`);
                                                                            const valEl = document.getElementById(`rule-val-${set.id}`);

                                                                            if (!propEl.value) return;

                                                                            const newRule = {
                                                                                id: Date.now(),
                                                                                property: propEl.value,
                                                                                operator: opEl.value,
                                                                                value: valEl.value
                                                                            };

                                                                            const updated = projectData.modelChecks.map(s => s.id === set.id ? { ...s, rules: [...(s.rules || []), newRule] } : s);
                                                                            onUpdateProjectData({ ...projectData, modelChecks: updated, isDirty: true });

                                                                            valEl.value = '';
                                                                        }}
                                                                        className="btn btn-primary btn-sm"
                                                                    >
                                                                        <Plus size={14} /> Add
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    ) : activeTab === 'schema' ? (
                        <div style={{ height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                            {(!projectData.schemaConfig || Object.keys(projectData.schemaConfig.properties).length === 0) && (
                                <div style={{ padding: '10px', background: 'var(--color-bg-elevated)', borderBottom: '1px solid var(--color-border)', flexShrink: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: '12px', color: 'var(--color-text-subdued)' }}>
                                            No properties in schema.
                                        </span>
                                        <button
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => {
                                                // Priority: availableProperties (Master List) > localProperties
                                                if (availableProperties && availableProperties.length > 0) {
                                                    mergeSchema(availableProperties, 'model', 'model');
                                                } else if (localProperties.length > 0) {
                                                    mergeSchema(localProperties, 'model', 'model');
                                                } else {
                                                    fetchProperties();
                                                }
                                            }}
                                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                                        >
                                            <RefreshCw className="w-3 h-3" />
                                            {(availableProperties?.length > 0 || localProperties.length > 0) ? 'Populate from Master List' : 'Scan Model'}
                                        </button>
                                    </div>
                                </div>
                            )}
                            <SchemaTable
                                schema={projectData.schemaConfig}
                                onUpdateSchema={(newSchema) => onUpdateProjectData({ ...projectData, schemaConfig: newSchema })}
                            />
                        </div>
                    ) : activeTab === 'preview' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                            {!masterData || masterData.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '40px', color: 'var(--color-text-subdued)' }}>
                                    <div style={{ fontSize: '24px', marginBottom: '16px', display: 'flex', justifyContent: 'center' }}><Inbox className="w-8 h-8 opacity-50" /></div>
                                    <div style={{ fontSize: '14px', marginBottom: '8px' }}>No Data Available</div>
                                    <div style={{ fontSize: '12px' }}>Please click <strong>Save Changes</strong> to generate the preview.</div>
                                </div>
                            ) : (
                                <>
                                    {/* Column Selector */}
                                    <div style={{ padding: '12px', background: 'var(--color-bg-base)', borderBottom: '1px solid var(--color-border)', marginBottom: '12px' }}>
                                        <details>
                                            <summary style={{ cursor: 'pointer', fontSize: '12px', color: 'var(--color-text-subdued)', userSelect: 'none' }}>
                                                Select Columns ({visibleColumns.length > 0 ? visibleColumns.length : 'All'}) ⬇
                                            </summary>
                                            <div style={{ marginTop: '8px', maxHeight: '150px', overflowY: 'auto', display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '4px' }}>
                                                {Object.keys(masterData[0] || {}).map(key => (
                                                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', background: 'var(--color-bg-elevated)', padding: '2px 6px', borderRadius: '4px', cursor: 'pointer' }}>
                                                        <div className="relative flex items-center justify-center">
                                                            <input
                                                                type="checkbox"
                                                                checked={visibleColumns.length === 0 || visibleColumns.includes(key)}
                                                                onChange={(e) => {
                                                                    const isChecked = e.target.checked;
                                                                    let newCols = [...visibleColumns];
                                                                    if (newCols.length === 0) {
                                                                        // If empty (showing all), initialize with all EXCEPT the one being unchecked if that's the case
                                                                        // But simpler: just add all current keys then toggle
                                                                        newCols = Object.keys(masterData[0]);
                                                                    }

                                                                    if (isChecked) {
                                                                        if (!newCols.includes(key)) newCols.push(key);
                                                                    } else {
                                                                        newCols = newCols.filter(c => c !== key);
                                                                    }
                                                                    setVisibleColumns(newCols);
                                                                }}
                                                                className="peer appearance-none w-3.5 h-3.5 border border-[var(--color-border)] rounded bg-[var(--color-bg-base)] checked:bg-[var(--color-primary)] checked:border-[var(--color-primary)] transition-all cursor-pointer shadow-sm"
                                                            />
                                                            <svg className="absolute w-2.5 h-2.5 text-white opacity-0 peer-checked:opacity-100 pointer-events-none transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                                                                <polyline points="20 6 9 17 4 12" />
                                                            </svg>
                                                        </div>
                                                        {key}
                                                    </label>
                                                ))}
                                                <button
                                                    onClick={() => setVisibleColumns([])}
                                                    style={{ fontSize: '10px', padding: '2px 6px', background: 'var(--color-bg-highlight)', border: 'none', borderRadius: '4px', color: 'var(--color-text-base)', cursor: 'pointer' }}
                                                >
                                                    Reset (Show All)
                                                </button>
                                            </div>
                                        </details>
                                    </div>

                                    {/* Data Table */}
                                    <div style={{ flex: 1, overflow: 'auto', border: '1px solid var(--color-border)', borderRadius: '4px' }}>
                                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                                            <thead style={{ position: 'sticky', top: 0, background: 'var(--color-bg-elevated)', zIndex: 10 }}>
                                                <tr>
                                                    {(visibleColumns.length > 0 ? visibleColumns : Object.keys(masterData[0] || {})).map(key => (
                                                        <th key={key} style={{ padding: '8px', textAlign: 'left', borderBottom: '1px solid var(--color-border)', whiteSpace: 'nowrap', color: 'var(--color-text-base)' }}>
                                                            {key}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {masterData.slice(0, 100).map((row, idx) => (
                                                    <tr key={idx} style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
                                                        {(visibleColumns.length > 0 ? visibleColumns : Object.keys(masterData[0] || {})).map(key => (
                                                            <td key={`${idx}-${key}`} style={{ padding: '6px 8px', color: 'var(--color-text-subdued)', whiteSpace: 'nowrap', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                {row[key] !== undefined && row[key] !== null ? String(row[key]) : '-'}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    <div style={{ marginTop: '8px', fontSize: '10px', color: 'var(--color-text-subdued)', textAlign: 'right' }}>
                                        Showing first 100 rows of {masterData.length} total items
                                    </div>
                                </>
                            )}
                        </div>
                    ) : activeTab === 'model' ? (
                        <div>
                            <div style={{ marginBottom: '16px' }}>
                                <label style={{ fontSize: '11px', color: 'var(--color-text-subdued)', display: 'block', marginBottom: '4px' }}>LOADED MODELS</label>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {(projectData.models || (projectData.model ? [projectData.model] : [])).map((m, idx) => (
                                        <div key={m.urn + idx} style={{ 
                                            padding: '10px 12px', 
                                            background: m.hidden ? 'rgba(107, 114, 128, 0.05)' : 'rgba(74, 222, 128, 0.05)', 
                                            border: '1px solid var(--color-border)', 
                                            borderRadius: '6px', 
                                            display: 'flex', 
                                            alignItems: 'center', 
                                            gap: '10px',
                                            opacity: m.hidden ? 0.6 : 1,
                                            transition: 'all 0.2s ease'
                                        }}>
                                            <Box className={`w-5 h-5 ${m.hidden ? 'text-gray-500' : 'text-green-400'}`} />
                                            <div style={{ flex: 1, overflow: 'hidden' }}>
                                                <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--color-text-base)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                                    {m.name || 'Untitled Model'}
                                                </div>
                                                <div style={{ fontSize: '10px', color: 'var(--color-text-subdued)' }}>{m.projectName}</div>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    const currentModels = projectData.models || (projectData.model ? [projectData.model] : []);
                                                    const newModels = currentModels.map((mod, i) => 
                                                        i === idx ? { ...mod, hidden: !mod.hidden } : mod
                                                    );
                                                    onUpdateProjectData({ 
                                                        ...projectData, 
                                                        models: newModels,
                                                        model: newModels[0] || null, // Keeping legacy .model in sync
                                                        isDirty: true 
                                                    });
                                                }}
                                                className="btn-icon"
                                                title={m.hidden ? "Show Model" : "Hide Model"}
                                                style={{ padding: '6px', borderRadius: '4px', background: 'transparent' }}
                                            >
                                                {m.hidden ? <EyeOff className="w-4 h-4 text-gray-500" /> : <Eye className="w-4 h-4 text-primary" style={{ color: 'var(--color-primary)' }} />}
                                            </button>
                                        </div>
                                    ))}
                                    {(!projectData.models && !projectData.model) && (
                                        <div style={{ padding: '20px', textAlign: 'center', border: '1px dashed var(--color-border)', borderRadius: '4px', color: 'var(--color-text-subdued)', fontSize: '12px' }}>
                                            No models linked.
                                        </div>
                                    )}
                                </div>
                            </div>
                            <button
                                onClick={() => setShowFileExplorer(true)}
                                className="btn btn-primary"
                                style={{ width: '100%', marginBottom: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                            >
                                {(projectData.models?.length > 0 || projectData.model) ? <><Plus className="w-4 h-4" /> Add Model</> : <><Plus className="w-4 h-4" /> Select Model</>}
                            </button>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderTop: '1px solid var(--color-border)', paddingTop: '16px' }}>
                                <strong style={{ fontSize: '12px', color: 'var(--color-text-base)' }}>MODEL PROPERTIES</strong>
                                <button onClick={fetchProperties} disabled={isLoading} className="btn-icon" style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', width: 'auto', padding: '0 12px' }}>
                                    {isLoading ? (
                                        <>
                                            <div className="spinner-sm" style={{ width: '12px', height: '12px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                                            <span>Scanning...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Search className="w-3 h-3" /> Scan Properties
                                        </>
                                    )}
                                </button>
                            </div>

                            <div style={{ padding: '16px', background: 'var(--color-bg-base)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                                    <span style={{ color: 'var(--color-text-subdued)', fontSize: '12px' }}>Status</span>
                                    <span style={{ color: availableProperties.length > 0 ? '#4ade80' : 'var(--color-text-subdued)', fontSize: '12px', fontWeight: '600' }}>
                                        {availableProperties.length > 0 ? 'Loaded' : 'Not Loaded'}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ color: 'var(--color-text-subdued)', fontSize: '12px' }}>Property Columns</span>
                                    <span style={{ color: 'var(--color-text-base)', fontSize: '12px', fontFamily: 'monospace' }}>
                                        {availableProperties.length}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                                    <span style={{ color: 'var(--color-text-subdued)', fontSize: '12px' }}>Total Elements</span>
                                    <span style={{ color: 'var(--color-text-base)', fontSize: '12px', fontFamily: 'monospace' }}>
                                        {masterData ? masterData.length : 0}
                                    </span>
                                </div>
                                {availableProperties.length > 0 && (
                                    <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--color-border-subtle)', maxHeight: '150px', overflowY: 'auto' }}>
                                        <div style={{ fontSize: '10px', color: 'var(--color-text-subdued)', marginBottom: '8px' }}>PREVIEW</div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                            {availableProperties.slice(0, 10).map(p => (
                                                <span key={p} style={{ fontSize: '10px', padding: '2px 6px', background: 'var(--color-bg-highlight)', borderRadius: '4px', color: 'var(--color-text-base)' }}>
                                                    {p}
                                                </span>
                                            ))}
                                            {availableProperties.length > 10 && (
                                                <span style={{ fontSize: '10px', padding: '2px 6px', color: 'var(--color-text-subdued)' }}>
                                                    +{availableProperties.length - 10} more
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        // External Data Tabs (Schedule, Cost, etc.)
                        <div>
                            {/* Status Banner */}
                            {projectData.sources?.[activeTab] && (projectData.sources[activeTab].syncStatus || !projectData.sources[activeTab].mapping?.modelKey) && (
                                <div style={{
                                    padding: '10px 14px',
                                    borderRadius: '6px',
                                    marginBottom: '16px',
                                    background: !projectData.sources[activeTab]?.mapping?.modelKey
                                        ? 'rgba(245, 158, 11, 0.1)'
                                        : projectData.sources[activeTab].syncStatus === 'success'
                                            ? 'rgba(16, 185, 129, 0.1)'
                                            : projectData.sources[activeTab].syncStatus === 'warning'
                                                ? 'rgba(245, 158, 11, 0.1)'
                                                : 'rgba(239, 68, 68, 0.1)',
                                    border: '1px solid',
                                    borderColor: !projectData.sources[activeTab]?.mapping?.modelKey
                                        ? 'rgba(245, 158, 11, 0.3)'
                                        : projectData.sources[activeTab].syncStatus === 'success'
                                            ? 'rgba(16, 185, 129, 0.3)'
                                            : projectData.sources[activeTab].syncStatus === 'warning'
                                                ? 'rgba(245, 158, 11, 0.3)'
                                                : 'rgba(239, 68, 68, 0.3)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px'
                                }}>
                                    {!projectData.sources[activeTab]?.mapping?.modelKey ? (
                                        <>
                                            <AlertTriangle className="w-4 h-4 text-orange-400" />
                                            <div style={{ fontSize: '12px', color: 'var(--color-text-base)' }}>
                                                <strong>Action Required:</strong> Map a Model Property to link your Excel data.
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            {projectData.sources[activeTab].syncStatus === 'success' ? (
                                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                            ) : projectData.sources[activeTab].syncStatus === 'warning' ? (
                                                <AlertTriangle className="w-4 h-4 text-orange-400" />
                                            ) : (
                                                <XCircle className="w-4 h-4 text-red-500" />
                                            )}
                                            <div style={{ fontSize: '12px', color: 'var(--color-text-base)' }}>
                                                {projectData.sources[activeTab].syncStatus === 'success' && (
                                                    <span><strong>Linked Successfully:</strong> {projectData.sources[activeTab]?.matchStats?.matchCount} items matched from {projectData.sources[activeTab]?.fileName}</span>
                                                )}
                                                {projectData.sources[activeTab].syncStatus === 'warning' && (
                                                    <span><strong>Sync Warning:</strong> {projectData.sources[activeTab].error || "Zero matches. Check your mapping keys."}</span>
                                                )}
                                                {projectData.sources[activeTab].syncStatus === 'error' && (
                                                    <span><strong>Sync Error:</strong> {projectData.sources[activeTab].error || "Failed to merge data."}</span>
                                                )}
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                            <div>
                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{ fontSize: '11px', color: 'var(--color-text-subdued)', display: 'block', marginBottom: '4px' }}>LINKED FILE</label>
                                    {projectData.sources && projectData.sources[activeTab] ? (
                                        <div style={{ padding: '12px', background: 'rgba(74, 222, 128, 0.1)', border: '1px solid rgba(74, 222, 128, 0.2)', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <span style={{ fontSize: '18px' }}><FileSpreadsheet className="w-5 h-5 text-green-400" /></span>
                                            <div style={{ flex: 1, overflow: 'hidden' }}>
                                                <div style={{ fontSize: '13px', fontWeight: '600', color: '#4ade80', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                                    {projectData.sources[activeTab].fileName}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    const newSources = { ...projectData.sources };
                                                    delete newSources[activeTab];
                                                    onUpdateProjectData({ ...projectData, sources: newSources });
                                                }}
                                                style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '14px', display: 'flex' }}
                                                title="Remove Link"
                                            >
                                                <X className="w-4 h-4 text-red-400" />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => setShowFileExplorer(true)}
                                            className="btn btn-secondary"
                                            style={{ width: '100%', borderStyle: 'dashed', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                                        >
                                            <Plus className="w-4 h-4" /> Link Excel File...
                                        </button>
                                    )}
                                </div>

                                {projectData.sources && projectData.sources[activeTab] && (
                                    <div style={{ animation: 'fadeIn 0.3s ease' }}>
                                        <hr style={{ borderColor: 'var(--color-border)', margin: '16px 0' }} />
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                            <strong style={{ fontSize: '12px', color: 'var(--color-text-base)' }}>DATA MAPPING</strong>
                                        </div>

                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                                            {/* Model Key */}
                                            <div>
                                                <label style={{ fontSize: '10px', color: 'var(--color-text-subdued)', display: 'block', marginBottom: '4px' }}>MODEL PROPERTY</label>
                                                <select
                                                    value={projectData.sources[activeTab]?.mapping?.modelKey || ''}
                                                    onChange={(e) => updateMapping('modelKey', e.target.value)}
                                                    style={{ width: '100%', padding: '8px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '4px', color: 'var(--color-text-base)', fontSize: '11px' }}
                                                >
                                                    <option value="">Select Property...</option>
                                                    {availableProperties.map(p => <option key={p} value={p}>{p}</option>)}
                                                </select>
                                            </div>

                                            {/* Excel Key */}
                                            <div>
                                                <label style={{ fontSize: '10px', color: 'var(--color-text-subdued)', display: 'block', marginBottom: '4px' }}>EXCEL COLUMN</label>
                                                <select
                                                    value={projectData.sources[activeTab]?.mapping?.fileKey || ''}
                                                    onChange={(e) => updateMapping('fileKey', e.target.value)}
                                                    style={{ width: '100%', padding: '8px', background: 'var(--color-bg-base)', border: '1px solid var(--color-border)', borderRadius: '4px', color: 'var(--color-text-base)', fontSize: '11px' }}
                                                >
                                                    <option value="">Select Column...</option>
                                                    {projectData.sources[activeTab]?.headers?.map(h => <option key={h} value={h}>{h}</option>)}
                                                </select>
                                            </div>
                                        </div>

                                        <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(59, 130, 246, 0.1)', borderRadius: '4px', fontSize: '11px', color: '#60a5fa', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <Info className="w-4 h-4" /> Ensure these two properties share common values to link the data successfully.
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Schema Selection Popup */}
                    <AnimatePresence>
                        {showSchemaPopup && createPortal(
                            <div style={{
                                position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                                background: 'rgba(0,0,0,0.85)', zIndex: 9999,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                backdropFilter: 'blur(8px)'
                            }}>
                                <motion.div
                                    initial={{ scale: 0.95, opacity: 0, y: 20 }}
                                    animate={{ scale: 1, opacity: 1, y: 0 }}
                                    exit={{ scale: 0.95, opacity: 0, y: 20 }}
                                    style={{
                                        width: '100vw',
                                        height: '100vh',
                                        background: 'var(--color-bg-elevated)',
                                        border: 'none',
                                        borderRadius: 0,
                                        boxShadow: 'none',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        flexDirection: 'column'
                                    }}
                                >
                                    {/* Header */}
                                    <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-base)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <div>
                                            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '700', color: 'var(--color-text-base)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                <TableProperties className="w-5 h-5" style={{ color: 'var(--color-primary)' }} />
                                                Configure Data Schema
                                            </h3>
                                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--color-text-subdued)' }}>
                                                Source: <strong style={{ color: 'var(--color-text-base)' }}>{pendingSourceData?.sourceName}</strong> ({pendingSourceData?.sourceType})
                                            </p>
                                        </div>
                                        <button onClick={() => setShowSchemaPopup(false)} className="btn-icon">
                                            <X className="w-5 h-5" />
                                        </button>
                                    </div>

                                    {/* Content */}
                                    <div style={{ flex: 1, overflow: 'hidden', padding: '0' }}>
                                        <SchemaTable
                                            schema={pendingSchema}
                                            onUpdateSchema={setPendingSchema}
                                        />
                                    </div>

                                    {/* Footer */}
                                    <div style={{ padding: '16px 24px', borderTop: '1px solid var(--color-border)', background: 'var(--color-bg-base)', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                                        <button
                                            onClick={() => setShowSchemaPopup(false)}
                                            className="btn btn-secondary"
                                            style={{ padding: '8px 20px' }}
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            onClick={confirmSchemaMerge}
                                            className="btn btn-primary"
                                            style={{ padding: '8px 24px', display: 'flex', alignItems: 'center', gap: '8px' }}
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            Confirm & Add to Schema
                                        </button>
                                    </div>
                                </motion.div>
                            </div>,
                            document.body
                        )}
                    </AnimatePresence>

                    {/* File Explorer Modal */}
                    <AnimatePresence>
                        {showFileExplorer && (
                            <FileExplorer
                                multiSelect={activeTab === 'model'}
                                onSelect={handleFileSelect}
                                onClose={() => setShowFileExplorer(false)}
                            />
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );

    return (
        <>
            {isExpanded && createPortal(
                <>
                    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 999, backdropFilter: 'blur(4px)' }} onClick={handleClose} />
                    {renderContent()}
                </>,
                document.body
            )}
        </>
    );
};

export default DataSourcesPanel;
