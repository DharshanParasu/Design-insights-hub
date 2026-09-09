import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Save, ShieldCheck, Shield, Gauge, Layers, Calendar, Lock,
    CheckCircle2, AlertTriangle, XCircle, Plus, Trash2, Edit2, Box,
    RefreshCw, ChevronRight, ChevronDown, Check, Info, ExternalLink,
    Filter, Tag, CheckSquare, X, Search, Settings, Pencil, Eye,
    SlidersHorizontal, Sparkles
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { storageService } from '../../services/storageService';
import governanceService from '../../services/governanceService';
import analyticsService from '../../services/analyticsService';
import FileExplorer from '../viewer/FileExplorer';
import { ThemedSelect, MultiSelectDropdown } from '../common';

const STANDARD_CATEGORIES = [
    'Walls', 'Doors', 'Windows', 'Floors', 'Ceilings', 'Roofs',
    'Structural Framing', 'Structural Columns', 'Structural Foundations', 'Rebar',
    'Ducts', 'Duct Fittings', 'Pipes', 'Pipe Fittings',
    'Mechanical Equipment', 'Electrical Equipment', 'Lighting Fixtures', 'Plumbing Fixtures',
    'Air Terminals', 'Cable Trays', 'Conduits', 'Railings', 'Stairs',
    'Curtain Panels', 'Curtain Wall Mullions', 'Rooms', 'Spaces', 'Site', 'Topography'
];

const STANDARD_PROPERTIES = [
    'Category', 'Family Name', 'Type Name', 'Mark', 'Material', 'Comments',
    'Volume', 'Area', 'Length', 'Level', 'Phase Created', 'System Name',
    'Fire Rating', 'Structural Usage', 'Workset', 'Discipline',
    'OmniClass Title', 'Uniclass Title', 'OmniClass Number', 'Uniclass Code',
    'Cost', 'Embodied Carbon'
];

/**
 * ModelMultiSelectDropdown for mapping scoped ACC models to disciplines
 */
const ModelMultiSelectDropdown = ({ scopes = [], mappedUrns = [], onToggle, placeholder = 'Select models to bind...' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [dropUp, setDropUp] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const updatePlacement = () => {
        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            setDropUp(spaceBelow < 260 && spaceAbove > spaceBelow);
        }
    };

    useEffect(() => {
        if (isOpen) {
            updatePlacement();
            window.addEventListener('resize', updatePlacement);
            window.addEventListener('scroll', updatePlacement, true);
            return () => {
                window.removeEventListener('resize', updatePlacement);
                window.removeEventListener('scroll', updatePlacement, true);
            };
        }
    }, [isOpen]);

    const safeSelected = Array.isArray(mappedUrns) ? mappedUrns : [];
    const filteredScopes = scopes.filter(s => String(s.name || '').toLowerCase().includes(search.toLowerCase()));

    return (
        <div ref={containerRef} className={`relative w-full ${isOpen ? 'z-[60]' : 'z-10'}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-3.5 py-2 bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-[var(--color-primary)] rounded-xl text-xs text-[var(--color-text-base)] text-left flex justify-between items-center transition-colors min-h-[36px]"
            >
                <div className="flex items-center gap-2 truncate pr-2">
                    <Box className="w-3.5 h-3.5 text-[var(--color-primary)] flex-shrink-0" />
                    {safeSelected.length === 0 ? (
                        <span className="text-[var(--color-text-muted)]">{placeholder}</span>
                    ) : (
                        <span className="font-semibold text-[var(--color-text-base)]">
                            <span className="text-[var(--color-primary)] font-bold">{safeSelected.length} of {scopes.length}</span> models mapped
                        </span>
                    )}
                </div>
                <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: dropUp ? 4 : -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: dropUp ? 4 : -4 }}
                        className={`absolute left-0 right-0 ${
                            dropUp ? 'bottom-full mb-1' : 'top-full mt-1'
                        } bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl shadow-2xl z-[100] max-h-64 flex flex-col overflow-hidden`}
                    >
                        <div className="p-2 border-b border-[var(--color-border)] bg-[var(--color-bg-base)] flex items-center gap-1.5">
                            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] flex-shrink-0" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search scoped models..."
                                className="w-full bg-transparent text-xs text-[var(--color-text-base)] outline-none"
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                            />
                        </div>

                        <div className="overflow-y-auto flex-1 p-1 max-h-44 divide-y divide-[var(--color-border)]/20 custom-scrollbar">
                            {filteredScopes.length === 0 ? (
                                <div className="p-3 text-center text-xs text-[var(--color-text-muted)] italic">
                                    No models found
                                </div>
                            ) : (
                                filteredScopes.map(s => {
                                    const isSelected = safeSelected.includes(s.urn);
                                    return (
                                        <div
                                            key={s.urn || s.id}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onToggle(s.urn);
                                            }}
                                            className={`px-2.5 py-2 text-xs rounded-lg cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                                                isSelected ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)] font-semibold' : 'hover:bg-[var(--color-bg-surface)] text-[var(--color-text-base)]'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 truncate">
                                                {isSelected ? (
                                                    <CheckSquare className="w-3.5 h-3.5 text-[var(--color-primary)] flex-shrink-0" />
                                                ) : (
                                                    <div className="w-3.5 h-3.5 border border-[var(--color-border)] rounded-sm flex-shrink-0" />
                                                )}
                                                <Box className="w-3.5 h-3.5 text-[var(--color-text-muted)] flex-shrink-0" />
                                                <span className="truncate">{s.name}</span>
                                            </div>
                                            {s.version && (
                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-subdued)] font-mono">
                                                    {s.version}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="p-2 border-t border-[var(--color-border)] bg-[var(--color-bg-base)] flex items-center justify-between">
                            <span className="text-[10px] text-[var(--color-text-muted)]">
                                {safeSelected.length} selected
                            </span>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsOpen(false);
                                }}
                                className="px-3 py-1 bg-[var(--color-primary)] text-black text-[11px] font-bold rounded-lg hover:opacity-90 transition-opacity"
                            >
                                Done
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

/**
 * Filter Condition row with sleek ThemedSelect dropdowns
 */
const FilterConditionRow = ({ condition, availableProperties, categoryValues, onUpdate, onRemove }) => {
    const isCategory = condition.property?.toLowerCase() === 'category';
    const valuesForProp = isCategory ? STANDARD_CATEGORIES : (categoryValues[condition.property] || []);

    const handleToggle = (val) => {
        const current = Array.isArray(condition.value) ? condition.value : (condition.value ? [condition.value] : []);
        const next = current.includes(val) ? current.filter(v => v !== val) : [...current, val];
        onUpdate({ value: next });
    };

    return (
        <div className="grid grid-cols-1 sm:grid-cols-[160px_120px_1fr_32px] gap-2 items-center p-2.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)]">
            {/* Property Selector */}
            <ThemedSelect
                value={condition.property || 'Category'}
                onChange={(val) => onUpdate({ property: val, value: [] })}
                options={availableProperties}
                searchable={true}
                placeholder="Property..."
                className="w-full"
            />

            {/* Operator Selector */}
            <ThemedSelect
                value={condition.operator || 'equals'}
                onChange={(val) => onUpdate({ operator: val })}
                options={[
                    { value: 'equals', label: 'equals' },
                    { value: 'not_equals', label: 'not equals' },
                    { value: 'contains', label: 'contains' },
                    { value: 'exists', label: 'exists' }
                ]}
                className="w-full"
            />

            {/* Value Input / Dropdown */}
            {condition.operator === 'exists' ? (
                <div className="text-xs text-[var(--color-text-muted)] italic px-3 py-1.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]/50">
                    [Checks for non-empty parameter value]
                </div>
            ) : condition.operator === 'equals' || condition.operator === 'not_equals' ? (
                <MultiSelectDropdown
                    values={valuesForProp}
                    selectedValues={condition.value}
                    onToggle={handleToggle}
                    placeholder="Select or search values..."
                />
            ) : (
                <input
                    type="text"
                    value={Array.isArray(condition.value) ? condition.value.join(', ') : (condition.value || '')}
                    onChange={(e) => onUpdate({ value: e.target.value })}
                    placeholder="Value pattern..."
                    className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] w-full transition-colors"
                />
            )}

            {/* Remove Condition */}
            <button
                type="button"
                onClick={onRemove}
                className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg flex items-center justify-center transition-colors"
                title="Remove condition"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
};

/**
 * Filter Group Component
 */
const FilterGroup = ({ group = { logic: 'and', conditions: [] }, availableProperties, categoryValues, onUpdate }) => {
    const conditions = group.conditions || [];

    const addCondition = () => {
        const next = [...conditions, { property: 'Category', operator: 'equals', value: [] }];
        onUpdate({ ...group, conditions: next });
    };

    const updateCondition = (idx, patch) => {
        const next = conditions.map((c, i) => i === idx ? { ...c, ...patch } : c);
        onUpdate({ ...group, conditions: next });
    };

    const removeCondition = (idx) => {
        const next = conditions.filter((_, i) => i !== idx);
        onUpdate({ ...group, conditions: next });
    };

    return (
        <div className="p-3.5 bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-2xl space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-text-subdued)]">Match</span>
                    <ThemedSelect
                        value={group.logic || 'and'}
                        onChange={(val) => onUpdate({ ...group, logic: val })}
                        options={[
                            { value: 'and', label: 'ALL (AND)' },
                            { value: 'or', label: 'ANY (OR)' }
                        ]}
                        minWidth="105px"
                        buttonClassName="py-1 px-2.5 text-[11px] font-bold text-[var(--color-primary)]"
                    />
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-text-subdued)]">of the following conditions:</span>
                </div>
                <button
                    type="button"
                    onClick={addCondition}
                    className="text-xs text-[var(--color-primary)] hover:underline font-bold flex items-center gap-1.5 transition-colors"
                >
                    <Plus className="w-3.5 h-3.5" /> Add Condition
                </button>
            </div>

            {conditions.length === 0 ? (
                <div className="text-xs text-[var(--color-text-muted)] italic p-3 bg-[var(--color-bg-base)] rounded-xl text-center border border-dashed border-[var(--color-border)]">
                    No filter conditions. All model elements will be included.
                </div>
            ) : (
                <div className="space-y-2">
                    {conditions.map((cond, idx) => (
                        <FilterConditionRow
                            key={idx}
                            condition={cond}
                            availableProperties={availableProperties}
                            categoryValues={categoryValues}
                            onUpdate={(patch) => updateCondition(idx, patch)}
                            onRemove={() => removeCondition(idx)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

/**
 * Dedicated AddRuleRow Component (Replaces brittle document.getElementById)
 */
const AddRuleRow = ({ availableProperties = [], onAdd }) => {
    const [property, setProperty] = useState(availableProperties[0] || 'Mark');
    const [operator, setOperator] = useState('exists');
    const [severity, setSeverity] = useState('Error');
    const [value, setValue] = useState('');

    const handleAdd = () => {
        if (!property) {
            alert('Please select a property from the model.');
            return;
        }
        onAdd({
            id: `r-${Date.now()}`,
            property,
            operator,
            severity,
            value: operator === 'exists' ? '' : value
        });
        setValue('');
    };

    return (
        <div className="p-3.5 bg-[var(--color-bg-elevated)] rounded-xl border border-dashed border-[var(--color-border)] space-y-2.5 relative z-20">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                <Plus className="w-3 h-3 text-[var(--color-primary)]" />
                <span>Add Rule to Set</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px_110px_1fr_auto] gap-2 items-center">
                <ThemedSelect
                    value={property}
                    onChange={setProperty}
                    options={availableProperties}
                    searchable={true}
                    placeholder="Select Property..."
                    className="w-full"
                    direction="auto"
                />
                <ThemedSelect
                    value={operator}
                    onChange={setOperator}
                    options={[
                        { value: 'exists', label: 'Exists' },
                        { value: 'equals', label: 'Equals' },
                        { value: 'regex', label: 'Regex' },
                        { value: 'contains', label: 'Contains' }
                    ]}
                    className="w-full"
                    direction="auto"
                />
                <ThemedSelect
                    value={severity}
                    onChange={setSeverity}
                    options={[
                        { value: 'Error', label: 'Error' },
                        { value: 'Warning', label: 'Warning' }
                    ]}
                    className="w-full"
                    direction="auto"
                />
                {operator !== 'exists' ? (
                    <input
                        type="text"
                        value={value}
                        onChange={(e) => setValue(e.target.value)}
                        placeholder="Pattern / Value..."
                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] w-full transition-colors"
                    />
                ) : (
                    <div className="text-xs text-[var(--color-text-muted)] italic px-3 py-2 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)]/50">
                        [Checks for non-empty value]
                    </div>
                )}
                <button
                    type="button"
                    onClick={handleAdd}
                    className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                </button>
            </div>
        </div>
    );
};

const TABS = [
    { id: 'scopes', label: 'Model Scope', icon: Box, desc: 'Selected ACC files & folders' },
    { id: 'disciplines', label: 'Disciplines', icon: Layers, desc: 'File & parameter-based classification' },
    { id: 'stages', label: 'Stages & Milestones', icon: Calendar, desc: 'Submission deadlines & targets' },
    { id: 'rules', label: 'Compliance Rule Sets', icon: ShieldCheck, desc: 'Pillar 1: 0–100% Data Standards' },
    { id: 'guardrails', label: 'Target Guardrails', icon: Gauge, desc: 'Pillar 2: Physical & Budget Limits' },
    { id: 'roles', label: 'Roles & Permissions', icon: Shield, desc: 'ACC Role-based access governance' }
];

const ProjectSettingsPage = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const { theme } = useTheme();

    const [activeTab, setActiveTab] = useState('scopes');
    const [project, setProject] = useState(null);
    const [governance, setGovernance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [runningAudit, setRunningAudit] = useState(false);
    const [auditSuccessMsg, setAuditSuccessMsg] = useState(null);
    const [saveSuccessMsg, setSaveSuccessMsg] = useState(null);

    const [showFileExplorer, setShowFileExplorer] = useState(false);
    const [availableProperties, setAvailableProperties] = useState(STANDARD_PROPERTIES);
    const [categoryValues, setCategoryValues] = useState({});

    // VoltFlow vibrant lime in dark mode, Company indigo in light mode
    const accent = theme === 'light' ? '#3F32F1' : '#ccf655';
    const accentRgba = theme === 'light' ? 'rgba(63, 50, 241, 0.25)' : 'rgba(204, 246, 85, 0.25)';

    useEffect(() => {
        if (!projectId) return;

        const loadData = async () => {
            setLoading(true);
            try {
                const proj = storageService.getProject(projectId);
                setProject(proj || { id: projectId, name: 'Project Workspace', hubName: 'ACC Hub' });

                const govConfig = await governanceService.getProjectGovernance(projectId);
                setGovernance(govConfig);

                // Collect properties from project & dashboards
                const propsSet = new Set(STANDARD_PROPERTIES);
                if (proj?.availableProperties) {
                    proj.availableProperties.forEach(p => propsSet.add(p));
                }
                const dashboards = storageService.getDashboards(projectId) || [];
                dashboards.forEach(d => {
                    if (d.projectData?.availableProperties) {
                        d.projectData.availableProperties.forEach(p => propsSet.add(p));
                    }
                });
                setAvailableProperties(Array.from(propsSet).sort());

            } catch (err) {
                console.error('[ProjectSettingsPage] Error loading data:', err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [projectId]);

    const handleSave = async (overrideGov = null) => {
        // Strictly guard against React SyntheticEvent / MouseEvent passed by onClick={handleSave}
        const isGovObject = overrideGov && typeof overrideGov === 'object' && !overrideGov.target && !overrideGov.nativeEvent && ('scopes' in overrideGov || 'projectId' in overrideGov);
        const targetGov = isGovObject ? overrideGov : governance;
        if (!targetGov) return;
        setSaving(true);
        try {
            targetGov.hasConfiguredScopes = true;
            await governanceService.saveProjectGovernance(projectId, targetGov);
            // Invalidate headless matrix cache so Model Review immediately syncs with the updated scopes
            localStorage.removeItem(`dih_headless_audit_${projectId}_matrix`);
            setSaveSuccessMsg('Governance configuration saved successfully!');
            setTimeout(() => setSaveSuccessMsg(null), 3500);
            return targetGov;
        } catch (err) {
            console.error('[ProjectSettingsPage] Save failed:', err);
            alert('Failed to save settings: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    // Auto-save scopes on any add/remove action
    const handleUpdateScopes = async (newScopes) => {
        const updatedGov = { ...governance, scopes: newScopes, hasConfiguredScopes: true };
        setGovernance(updatedGov);
        await handleSave(updatedGov);
    };

    // Safely save and navigate to Model Health Matrix
    const handleNavigateToReview = async () => {
        await handleSave();
        navigate(`/project/${projectId}/model-review`);
    };

    // Detect models already configured in this project's dashboards
    const dashboardModels = React.useMemo(() => {
        try {
            const dashboards = storageService.getDashboardsByProject(projectId) || [];
            const found = [];
            dashboards.forEach(d => {
                const list = d.projectData?.models || (d.projectData?.model ? [d.projectData.model] : []);
                list.forEach(m => {
                    if (m && (m.urn || m.modelUrn)) {
                        const urn = m.urn || m.modelUrn;
                        if (!found.some(f => f.urn === urn)) {
                            found.push({
                                id: `scope-dash-${found.length + 1}`,
                                name: m.name || 'Dashboard Model',
                                urn,
                                versionUrn: m.versionUrn || urn,
                                type: 'file',
                                version: m.version || 'v1',
                                size: m.size || 85 * 1024 * 1024
                            });
                        }
                    }
                });
            });
            return found;
        } catch (e) {
            return [];
        }
    }, [projectId]);

    const unimportedDashboardModels = React.useMemo(() => {
        if (!governance?.scopes) return dashboardModels;
        return dashboardModels.filter(dm => !governance.scopes.some(s => s.urn === dm.urn || s.name === dm.name));
    }, [dashboardModels, governance?.scopes]);

    const handleRunBatchAudit = async () => {
        if (!governance) return;
        setRunningAudit(true);
        try {
            const report = await governanceService.runProjectAudit({
                projectId,
                governanceConfig: governance
            });
            setAuditSuccessMsg(`Cloud Audit completed! Overall Score: ${report.overallScore}% · ${report.totalIssues} Issues flagged.`);
            setTimeout(() => setAuditSuccessMsg(null), 5000);
        } catch (err) {
            console.error('[ProjectSettingsPage] Batch audit failed:', err);
            alert('Audit failed: ' + err.message);
        } finally {
            setRunningAudit(false);
        }
    };

    const getTabBadgeCount = (tabId) => {
        if (!governance) return null;
        switch (tabId) {
            case 'scopes':
                return governance.scopes?.length || 0;
            case 'disciplines':
                return governance.disciplines?.length || 0;
            case 'stages':
                return governance.stages?.length || 0;
            case 'rules':
                return governance.ruleSets?.length || 0;
            case 'guardrails':
                return governance.guardrails?.length || 0;
            default:
                return null;
        }
    };

    if (loading || !governance) {
        return (
            <div className="flex h-screen items-center justify-center bg-[var(--color-bg-base)] text-[var(--color-text-muted)]">
                <RefreshCw className="w-8 h-8 animate-spin text-[var(--color-primary)] mb-2" />
                <span className="ml-3 font-semibold text-sm">Loading Project Governance Settings...</span>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-base)] flex flex-col">
            {/* Top Navigation Header Mounted into Global Portal */}
            {document.getElementById('builder-header-portal') && createPortal(
                <div className="flex-1 flex items-center justify-between w-full">
                    {/* Left: Back & Project Info */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate(`/project/${projectId}`)}
                            className="p-2 rounded-xl bg-[var(--color-bg-elevated)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-[var(--color-text-base)] transition-colors flex items-center gap-2 text-xs font-bold cursor-pointer"
                            title="Back to Dashboards overview"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back</span>
                        </button>
                        <div className="h-4 w-[1px] bg-[var(--color-border)]" />
                        <div className="flex items-center gap-2">
                            <div className="text-[var(--color-text-subdued)] text-xs font-semibold uppercase tracking-widest hidden sm:block">Project</div>
                            <div className="text-[var(--color-text-subdued)] text-xs hidden sm:block">/</div>
                            <h1 className="text-sm font-bold text-[var(--color-text-base)] m-0 tracking-tight">{project?.name || 'Project'}</h1>
                            <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 flex items-center gap-1.5 ml-1">
                                <Settings className="w-3 h-3" />
                                <span>Settings</span>
                            </span>
                        </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2.5">
                        <button
                            onClick={handleRunBatchAudit}
                            disabled={runningAudit}
                            className="btn btn-secondary px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${runningAudit ? 'animate-spin text-[var(--color-primary)]' : ''}`} />
                            <span>{runningAudit ? 'Auditing...' : 'Run Batch Check'}</span>
                        </button>

                        <button
                            onClick={() => handleSave()}
                            disabled={saving}
                            className="btn btn-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer"
                            style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                        >
                            <Save className="w-3.5 h-3.5" />
                            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
                        </button>
                    </div>
                </div>,
                document.getElementById('builder-header-portal')
            )}

            {/* Notification Toasts */}
            <AnimatePresence>
                {(saveSuccessMsg || auditSuccessMsg) && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-emerald-500/10 border-b border-emerald-500/30 px-6 py-2.5 text-xs text-emerald-400 font-semibold flex items-center justify-between"
                    >
                        <div className="flex items-center gap-2 max-w-7xl mx-auto w-full">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            <span>{saveSuccessMsg || auditSuccessMsg}</span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Content Layout */}
            <div className="flex-1 max-w-[1600px] w-full mx-auto p-6 sm:p-8 space-y-6">
                {/* Header Row: Title, Subtitle & Mobile Area Switcher */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-[var(--color-text-base)] tracking-tight">Project Governance & Settings</h1>
                        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-1">
                            Configure baseline model scopes, classification disciplines, submission milestones, and automated validation rules.
                        </p>
                    </div>

                    {/* Mobile/Compact View Switcher Dropdown */}
                    <div className="md:hidden">
                        <ThemedSelect
                            value={activeTab}
                            onChange={setActiveTab}
                            options={TABS.map(t => ({ value: t.id, label: t.label, icon: <t.icon className="w-4 h-4" /> }))}
                            className="w-full"
                        />
                    </div>
                </div>

                {/* Sleek Horizontal Navigation Bar */}
                <div className="border-b border-[var(--color-border)] pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        const count = getTabBadgeCount(tab.id);

                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                                    isActive
                                        ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text-base)] border border-[var(--color-border)] shadow-sm'
                                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] hover:bg-[var(--color-bg-surface)]'
                                }`}
                                style={{
                                    borderColor: isActive ? accent : undefined,
                                    boxShadow: isActive ? `0 0 15px ${accentRgba}` : undefined
                                }}
                            >
                                <Icon className="w-4 h-4" style={{ color: isActive ? accent : undefined }} />
                                <span>{tab.label}</span>
                                {count !== null && (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                                        isActive
                                            ? 'bg-[var(--color-primary)]/20 text-[var(--color-primary)]'
                                            : 'bg-[var(--color-bg-highlight)] text-[var(--color-text-subdued)]'
                                    }`}>
                                        {count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Tab Content Body Container */}
                <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-2xl p-6 sm:p-8 shadow-sm">
                    {/* TAB 1: MODEL SCOPE */}
                    {activeTab === 'scopes' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div>
                                    <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Selective Model & Folder Scope</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                        Hand-pick specific ACC 3D models and folders to include in project governance audits and health checks.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    {unimportedDashboardModels.length > 0 && (
                                        <button
                                            onClick={() => handleUpdateScopes([...(governance.scopes || []), ...unimportedDashboardModels])}
                                            className="px-3.5 py-2 rounded-xl bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/25 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                                            title="Import models configured in this project's dashboards into Scope"
                                        >
                                            <Box className="w-4 h-4" />
                                            <span>Import from Dashboards ({unimportedDashboardModels.length})</span>
                                        </button>
                                    )}
                                    <button
                                        onClick={handleNavigateToReview}
                                        className="px-3.5 py-2 rounded-xl bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs font-bold flex items-center gap-2 transition-colors text-[var(--color-text-base)] cursor-pointer"
                                        title="Save scopes and open Model Health Matrix"
                                    >
                                        <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                                        <span>Model Health Matrix ({governance.scopes?.length || 0})</span>
                                    </button>
                                    <button
                                        onClick={() => setShowFileExplorer(true)}
                                        className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                                        style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Browse & Add Models from ACC</span>
                                    </button>
                                </div>
                            </div>

                            {/* Scoped Models List */}
                            <div>
                                <div className="text-xs uppercase font-bold tracking-wider text-[var(--color-text-subdued)] mb-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Box className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                        <span>Currently Scoped Models & Files ({governance.scopes?.length || 0})</span>
                                    </div>
                                    <span className="text-[10px] text-[var(--color-text-muted)] font-normal lowercase italic">
                                        (changes automatically sync with Model Health Matrix)
                                    </span>
                                </div>

                                {governance.scopes?.length === 0 ? (
                                    <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-12 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                        <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-3 shadow-inner">
                                            <Box className="w-7 h-7 text-[var(--color-primary)]" />
                                        </div>
                                        <h4 className="text-base font-bold text-[var(--color-text-base)] mb-1">No Models Scoped Yet</h4>
                                        <p className="text-xs text-[var(--color-text-muted)] max-w-md mb-5 leading-relaxed">
                                            Select 3D models from Autodesk Construction Cloud (ACC) to run automated compliance checks and track physical quantity targets across disciplines.
                                        </p>
                                        <button
                                            onClick={() => setShowFileExplorer(true)}
                                            className="btn btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2"
                                        >
                                            <Plus className="w-4 h-4" />
                                            <span>Select Models from ACC</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {governance.scopes.map((s, idx) => (
                                            <div key={s.id || idx} className="flex items-center justify-between p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-hover)] transition-all">
                                                <div className="flex items-center gap-3.5 min-w-0">
                                                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center flex-shrink-0 border border-[var(--color-primary)]/20">
                                                        <Box className="w-5 h-5" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-sm text-[var(--color-text-base)] truncate">{s.name}</div>
                                                        <div className="flex items-center gap-2 text-[10px] text-[var(--color-text-subdued)] mt-1">
                                                            {s.version && (
                                                                <span className="font-bold px-1.5 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
                                                                    {s.version}
                                                                </span>
                                                            )}
                                                            {s.size && <span>{s.size}</span>}
                                                            <span className="font-mono truncate opacity-60 max-w-[150px]">{s.urn}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        const remaining = governance.scopes.filter((_, i) => i !== idx);
                                                        handleUpdateScopes(remaining);
                                                    }}
                                                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors flex-shrink-0 cursor-pointer"
                                                    title="Remove from scope"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* TAB 2: DISCIPLINES (MAPPED TO SCOPED FILES & MODEL PARAMETERS) */}
                    {activeTab === 'disciplines' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div>
                                    <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Discipline Registry & Mapping</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                        Map disciplines to your <strong>scoped ACC model files</strong> and define <strong>category & property filter rules</strong>.
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        const newDisc = {
                                            id: `disc-${Date.now()}`,
                                            name: 'New Discipline',
                                            code: 'DISC',
                                            color: '#c084fc',
                                            mappedFileUrns: [],
                                            filters: { logic: 'and', conditions: [{ property: 'Category', operator: 'equals', value: [] }] }
                                        };
                                        setGovernance({
                                            ...governance,
                                            disciplines: [...governance.disciplines, newDisc]
                                        });
                                    }}
                                    className="btn btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                    style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                >
                                    <Plus className="w-4 h-4" /> Add Discipline
                                </button>
                            </div>

                            <div className="space-y-4">
                                {governance.disciplines.map((disc, idx) => (
                                    <div key={disc.id || idx} className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-4 shadow-sm">
                                        {/* Header */}
                                        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--color-border)] flex-wrap">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className="w-3.5 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: disc.color }} />
                                                <div className="flex items-center gap-2 flex-1 flex-wrap">
                                                    <input
                                                        type="text"
                                                        value={disc.name}
                                                        onChange={(e) => {
                                                            const updated = [...governance.disciplines];
                                                            updated[idx].name = e.target.value;
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1.5 text-[var(--color-text-base)] outline-none min-w-[180px]"
                                                        placeholder="Discipline Name"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={disc.code}
                                                        onChange={(e) => {
                                                            const updated = [...governance.disciplines];
                                                            updated[idx].code = e.target.value.toUpperCase();
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        className="text-xs font-mono font-bold px-2.5 py-1.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] w-20 text-center outline-none focus:border-[var(--color-primary)]"
                                                        placeholder="CODE"
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)]">
                                                    <input
                                                        type="color"
                                                        value={disc.color}
                                                        onChange={(e) => {
                                                            const updated = [...governance.disciplines];
                                                            updated[idx].color = e.target.value;
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        className="w-5 h-5 rounded-md border-none cursor-pointer bg-transparent"
                                                        title="Pick discipline color"
                                                    />
                                                    <span className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase">{disc.color}</span>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        const updated = governance.disciplines.filter((_, i) => i !== idx);
                                                        setGovernance({ ...governance, disciplines: updated });
                                                    }}
                                                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors"
                                                    title="Delete discipline"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* 1. Mapped Scoped Files via Dropdown */}
                                        <div className="space-y-2">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                                <Box className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                <span>1. Map Scoped Model Files (Multi-Select Dropdown)</span>
                                            </div>

                                            {governance.scopes?.length === 0 ? (
                                                <div className="text-xs text-[var(--color-text-muted)] italic p-3 rounded-xl bg-[var(--color-bg-base)] border border-dashed border-[var(--color-border)]">
                                                    No models scoped in Model Scope tab. Add models in Tab 1 to bind them here.
                                                </div>
                                            ) : (
                                                <div className="space-y-2">
                                                    <ModelMultiSelectDropdown
                                                        scopes={governance.scopes}
                                                        mappedUrns={disc.mappedFileUrns || []}
                                                        onToggle={(urn) => {
                                                            const updated = [...governance.disciplines];
                                                            const currentList = updated[idx].mappedFileUrns || [];
                                                            if (currentList.includes(urn)) {
                                                                updated[idx].mappedFileUrns = currentList.filter(u => u !== urn);
                                                            } else {
                                                                updated[idx].mappedFileUrns = [...currentList, urn];
                                                            }
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        placeholder="Select models to bind to this discipline..."
                                                    />

                                                    {/* Display selected models as clean pills */}
                                                    {(disc.mappedFileUrns || []).length > 0 && (
                                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                                            {(disc.mappedFileUrns || []).map(urn => {
                                                                const modelObj = governance.scopes.find(s => s.urn === urn);
                                                                const name = modelObj?.name || urn;
                                                                return (
                                                                    <span
                                                                        key={urn}
                                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 text-xs font-semibold"
                                                                    >
                                                                        <Box className="w-3 h-3 flex-shrink-0" />
                                                                        <span className="truncate max-w-[220px]">{name}</span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const updated = [...governance.disciplines];
                                                                                updated[idx].mappedFileUrns = (updated[idx].mappedFileUrns || []).filter(u => u !== urn);
                                                                                setGovernance({ ...governance, disciplines: updated });
                                                                            }}
                                                                            className="hover:text-red-400 p-0.5"
                                                                            title="Unmap model"
                                                                        >
                                                                            <X className="w-3 h-3" />
                                                                        </button>
                                                                    </span>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* 2. Filter Elements using Model Properties */}
                                        <div className="pt-2 border-t border-[var(--color-border)]">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                <Filter className="w-3.5 h-3.5 text-amber-400" />
                                                <span>2. Filter Elements (Apply to this discipline)</span>
                                            </div>
                                            <FilterGroup
                                                group={disc.filters && disc.filters.conditions ? disc.filters : { logic: 'and', conditions: Array.isArray(disc.filters) ? disc.filters : [] }}
                                                availableProperties={availableProperties}
                                                categoryValues={categoryValues}
                                                onUpdate={(newGroup) => {
                                                    const updated = [...governance.disciplines];
                                                    updated[idx].filters = newGroup;
                                                    setGovernance({ ...governance, disciplines: updated });
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 3: STAGES & MILESTONES */}
                    {activeTab === 'stages' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div>
                                    <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Project Submission Stages & Deadlines</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                        Define submission milestones, target deadlines, and mandatory compliance thresholds.
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        const newStage = {
                                            id: `stage-${Date.now()}`,
                                            name: 'New Project Stage',
                                            code: 'STAGE',
                                            deadline: '2027-03-30',
                                            targetCompliance: 95,
                                            description: 'Milestone compliance target',
                                            color: '#3b82f6',
                                            isCompleted: false
                                        };
                                        setGovernance({
                                            ...governance,
                                            stages: [...governance.stages, newStage]
                                        });
                                    }}
                                    className="btn btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                    style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                >
                                    <Plus className="w-4 h-4" /> Add Stage
                                </button>
                            </div>

                            <div className="space-y-3">
                                {governance.stages.map((stage, idx) => (
                                    <div key={stage.id || idx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <input
                                                type="text"
                                                value={stage.name}
                                                onChange={(e) => {
                                                    const updated = [...governance.stages];
                                                    updated[idx].name = e.target.value;
                                                    setGovernance({ ...governance, stages: updated });
                                                }}
                                                className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1.5 text-[var(--color-text-base)] w-full mb-2 outline-none"
                                                placeholder="Stage Name"
                                            />
                                            <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)] flex-wrap">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-semibold uppercase tracking-wider text-[10px]">Deadline:</span>
                                                    <input
                                                        type="date"
                                                        value={stage.deadline}
                                                        onChange={(e) => {
                                                            const updated = [...governance.stages];
                                                            updated[idx].deadline = e.target.value;
                                                            setGovernance({ ...governance, stages: updated });
                                                        }}
                                                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                                    />
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-semibold uppercase tracking-wider text-[10px]">Target Goal:</span>
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={stage.targetCompliance}
                                                            onChange={(e) => {
                                                                const updated = [...governance.stages];
                                                                updated[idx].targetCompliance = parseInt(e.target.value) || 90;
                                                                setGovernance({ ...governance, stages: updated });
                                                            }}
                                                            className="w-16 bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-l-xl px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] text-center font-bold"
                                                        />
                                                        <span className="px-2 py-1 bg-[var(--color-bg-elevated)] border border-l-0 border-[var(--color-border)] rounded-r-xl text-xs font-bold text-[var(--color-text-muted)]">%</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                const updated = governance.stages.filter((_, i) => i !== idx);
                                                setGovernance({ ...governance, stages: updated });
                                            }}
                                            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl self-end md:self-center transition-colors"
                                            title="Delete stage"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 4: COMPLIANCE RULE SETS */}
                    {activeTab === 'rules' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div>
                                    <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Model Health Rule Sets</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                        Group validation rules into Sets. Filtering at the Rule Set level allows you to target specific categories or systems for validation.
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        const newSet = {
                                            id: `ruleset-${Date.now()}`,
                                            name: 'New Quality Rule Set',
                                            description: 'Custom compliance criteria',
                                            expanded: true,
                                            filters: { logic: 'and', conditions: [] },
                                            rules: [
                                                {
                                                    id: `r-${Date.now()}`,
                                                    property: 'Mark',
                                                    operator: 'exists',
                                                    value: '',
                                                    severity: 'Error'
                                                }
                                            ]
                                        };
                                        setGovernance({
                                            ...governance,
                                            ruleSets: [...governance.ruleSets, newSet]
                                        });
                                    }}
                                    className="btn btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                    style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                >
                                    <Plus className="w-4 h-4" /> CREATE RULE SET
                                </button>
                            </div>

                            {governance.ruleSets?.length === 0 ? (
                                <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-12 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                    <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-3 shadow-inner">
                                        <ShieldCheck className="w-7 h-7 text-[var(--color-primary)]" />
                                    </div>
                                    <h4 className="text-base font-bold text-[var(--color-text-base)] mb-1">No Rule Sets Defined</h4>
                                    <p className="text-xs text-[var(--color-text-muted)] max-w-md mb-5 leading-relaxed">
                                        Create rule sets to validate missing parameters, naming standards, and data completeness across your BIM models.
                                    </p>
                                    <button
                                        onClick={() => {
                                            const newSet = {
                                                id: `ruleset-${Date.now()}`,
                                                name: 'Architecture Quality Rules',
                                                expanded: true,
                                                filters: { logic: 'and', conditions: [{ property: 'Category', operator: 'equals', value: ['Walls', 'Doors', 'Windows'] }] },
                                                rules: [
                                                    { id: `r-1`, property: 'Mark', operator: 'exists', value: '', severity: 'Error' },
                                                    { id: `r-2`, property: 'Fire Rating', operator: 'exists', value: '', severity: 'Warning' }
                                                ]
                                            };
                                            setGovernance({ ...governance, ruleSets: [newSet] });
                                        }}
                                        className="btn btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Create First Rule Set</span>
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {governance.ruleSets.map((rs, rsIdx) => (
                                        <div key={rs.id || rsIdx} className="rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] shadow-sm">
                                            {/* Header */}
                                            <div
                                                onClick={() => {
                                                    const updated = [...governance.ruleSets];
                                                    updated[rsIdx].expanded = !updated[rsIdx].expanded;
                                                    setGovernance({ ...governance, ruleSets: updated });
                                                }}
                                                className={`px-5 py-3.5 bg-[var(--color-bg-elevated)] flex items-center justify-between cursor-pointer transition-colors ${
                                                    rs.expanded !== false ? 'rounded-t-2xl border-b border-[var(--color-border)]' : 'rounded-2xl'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 flex-1 min-w-0">
                                                    <ChevronDown className={`w-4 h-4 text-[var(--color-text-muted)] transition-transform ${rs.expanded ? '' : '-rotate-90'}`} />
                                                    <input
                                                        type="text"
                                                        value={rs.name}
                                                        onClick={(e) => e.stopPropagation()}
                                                        onChange={(e) => {
                                                            const updated = [...governance.ruleSets];
                                                            updated[rsIdx].name = e.target.value;
                                                            setGovernance({ ...governance, ruleSets: updated });
                                                        }}
                                                        className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1 text-[var(--color-text-base)] w-72 outline-none"
                                                        placeholder="Rule Set Name"
                                                    />
                                                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-bg-highlight)] border border-[var(--color-border)] text-[var(--color-text-muted)] font-mono font-bold">
                                                        {rs.rules?.length || 0} rules
                                                    </span>
                                                </div>

                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const updated = governance.ruleSets.filter((_, i) => i !== rsIdx);
                                                        setGovernance({ ...governance, ruleSets: updated });
                                                    }}
                                                    className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
                                                    title="Delete rule set"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>

                                            {/* Expandable Body */}
                                            <AnimatePresence>
                                                {rs.expanded !== false && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: 'auto', opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        className="p-5 space-y-4"
                                                    >
                                                        {/* Filter Elements */}
                                                        <div>
                                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                                <Filter className="w-3.5 h-3.5 text-indigo-400" />
                                                                <span>Filter Elements (Apply to all rules in this set)</span>
                                                            </div>
                                                            <FilterGroup
                                                                group={rs.filters || { logic: 'and', conditions: [] }}
                                                                availableProperties={availableProperties}
                                                                categoryValues={categoryValues}
                                                                onUpdate={(newGroup) => {
                                                                    const updated = [...governance.ruleSets];
                                                                    updated[rsIdx].filters = newGroup;
                                                                    setGovernance({ ...governance, ruleSets: updated });
                                                                }}
                                                            />
                                                        </div>

                                                        {/* Rules List in Set */}
                                                        <div>
                                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                                                                <span>Rules in Set ({rs.rules?.length || 0})</span>
                                                            </div>

                                                            <div className="space-y-2">
                                                                {(rs.rules || []).map((rule, rIdx) => (
                                                                    <div key={rule.id || rIdx} className="grid grid-cols-[1fr_120px_100px_1fr_32px] gap-2 items-center p-2.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs">
                                                                        <div className="font-semibold text-[var(--color-text-base)] flex items-center gap-1.5">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
                                                                            <span>{rule.property}</span>
                                                                        </div>
                                                                        <div className="text-[11px] font-mono uppercase text-[var(--color-primary)] font-bold">
                                                                            {rule.operator}
                                                                        </div>
                                                                        <div>
                                                                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                                                                rule.severity === 'Error' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                                                            }`}>
                                                                                {rule.severity || 'Error'}
                                                                            </span>
                                                                        </div>
                                                                        <div className="text-[11px] font-mono text-[var(--color-text-muted)] truncate">
                                                                            {rule.value || '-'}
                                                                        </div>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const updated = [...governance.ruleSets];
                                                                                updated[rsIdx].rules = updated[rsIdx].rules.filter((_, i) => i !== rIdx);
                                                                                setGovernance({ ...governance, ruleSets: updated });
                                                                            }}
                                                                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded flex items-center justify-center transition-colors"
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </div>
                                                                ))}

                                                                {(!rs.rules || rs.rules.length === 0) && (
                                                                    <div className="text-xs text-[var(--color-text-muted)] italic p-3 bg-[var(--color-bg-base)] rounded-xl text-center border border-dashed border-[var(--color-border)]">
                                                                        No validation rules in this set.
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Add Rule to Set with Custom Themed Dropdowns */}
                                                        <AddRuleRow
                                                            availableProperties={availableProperties}
                                                            onAdd={(newRule) => {
                                                                const updated = [...governance.ruleSets];
                                                                updated[rsIdx].rules = [...(updated[rsIdx].rules || []), newRule];
                                                                setGovernance({ ...governance, ruleSets: updated });
                                                            }}
                                                        />
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 5: TARGET GUARDRAILS */}
                    {activeTab === 'guardrails' && (
                        <div className="space-y-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div>
                                    <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Pillar 2: Design Quantity & Target Guardrails</h2>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                        Independent physical limits, material volume caps, and carbon budgets (Safe / Warn / Breach).
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        const newGr = {
                                            id: `gr-${Date.now()}`,
                                            name: 'New Target Guardrail',
                                            category: 'Material Budget',
                                            discipline: 'Structure',
                                            elementFilter: { logic: 'and', conditions: [{ property: 'Category', operator: 'equals', value: ['Structural Framing', 'Structural Columns'] }] },
                                            computation: { type: 'aggregation', function: 'SUM', property: 'Volume' },
                                            target: { value: 5000, unit: 'm³', operator: '<=', warningThresholdPercent: 85 }
                                        };
                                        setGovernance({
                                            ...governance,
                                            guardrails: [...governance.guardrails, newGr]
                                        });
                                    }}
                                    className="btn btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5"
                                    style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                >
                                    <Plus className="w-4 h-4" /> Add Target Guardrail
                                </button>
                            </div>

                            <div className="space-y-4">
                                {governance.guardrails.map((gr, idx) => (
                                    <div key={gr.id || idx} className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-4 shadow-sm">
                                        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--color-border)]">
                                            <input
                                                type="text"
                                                value={gr.name}
                                                onChange={(e) => {
                                                    const updated = [...governance.guardrails];
                                                    updated[idx].name = e.target.value;
                                                    setGovernance({ ...governance, guardrails: updated });
                                                }}
                                                className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1.5 text-[var(--color-text-base)] w-full outline-none"
                                                placeholder="Guardrail Name (e.g. Concrete Volume Cap)"
                                            />
                                            <button
                                                onClick={() => {
                                                    const updated = governance.guardrails.filter((_, i) => i !== idx);
                                                    setGovernance({ ...governance, guardrails: updated });
                                                }}
                                                className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors"
                                                title="Delete guardrail"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* Target Settings with Themed Dropdowns */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                            {/* Aggregation Function & Property */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Calculation</label>
                                                <div className="flex gap-1.5">
                                                    <ThemedSelect
                                                        value={gr.computation?.function || 'SUM'}
                                                        onChange={(val) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].computation = { ...(updated[idx].computation || {}), function: val };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        options={['SUM', 'AVG', 'COUNT', 'MAX']}
                                                        minWidth="75px"
                                                        className="w-20"
                                                    />
                                                    <ThemedSelect
                                                        value={gr.computation?.property || 'Volume'}
                                                        onChange={(val) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].computation = { ...(updated[idx].computation || {}), property: val };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        options={availableProperties}
                                                        searchable={true}
                                                        className="flex-1"
                                                    />
                                                </div>
                                            </div>

                                            {/* Operator & Limit Value */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Target Limit</label>
                                                <div className="flex gap-1.5">
                                                    <ThemedSelect
                                                        value={gr.target?.operator || '<='}
                                                        onChange={(val) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].target = { ...(updated[idx].target || {}), operator: val };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        options={[
                                                            { value: '<=', label: '<=' },
                                                            { value: '>=', label: '>=' },
                                                            { value: '==', label: '==' }
                                                        ]}
                                                        minWidth="65px"
                                                        className="w-18"
                                                    />
                                                    <input
                                                        type="number"
                                                        value={gr.target?.value || 0}
                                                        onChange={(e) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].target = { ...(updated[idx].target || {}), value: parseFloat(e.target.value) || 0 };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] flex-1 font-bold"
                                                    />
                                                </div>
                                            </div>

                                            {/* Unit */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Unit</label>
                                                <ThemedSelect
                                                    value={gr.target?.unit || 'm³'}
                                                    onChange={(val) => {
                                                        const updated = [...governance.guardrails];
                                                        updated[idx].target = { ...(updated[idx].target || {}), unit: val };
                                                        setGovernance({ ...governance, guardrails: updated });
                                                    }}
                                                    options={[
                                                        { value: 'm³', label: 'm³ (Cubic Meters)' },
                                                        { value: 'tonnes', label: 'tonnes (Metric Tons)' },
                                                        { value: 'kgCO2e', label: 'kgCO₂e (Carbon)' },
                                                        { value: 'm²', label: 'm² (Square Meters)' },
                                                        { value: 'm', label: 'm (Linear Meters)' },
                                                        { value: 'items', label: 'items (Count)' }
                                                    ]}
                                                    className="w-full"
                                                />
                                            </div>

                                            {/* Warn Threshold */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Warn Trigger (%)</label>
                                                <div className="flex items-center">
                                                    <input
                                                        type="number"
                                                        value={gr.target?.warningThresholdPercent || 85}
                                                        onChange={(e) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].target = { ...(updated[idx].target || {}), warningThresholdPercent: parseInt(e.target.value) || 85 };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-l-xl px-3 py-2 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] font-bold text-center"
                                                    />
                                                    <span className="px-3 py-2 bg-[var(--color-bg-elevated)] border border-l-0 border-[var(--color-border)] rounded-r-xl text-xs font-bold text-[var(--color-text-muted)]">%</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Filter Elements for Guardrail */}
                                        <div className="pt-2 border-t border-[var(--color-border)]">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                <Filter className="w-3.5 h-3.5 text-amber-400" />
                                                <span>Filter Elements (Apply to this guardrail)</span>
                                            </div>
                                            <FilterGroup
                                                group={gr.elementFilter || { logic: 'and', conditions: [] }}
                                                availableProperties={availableProperties}
                                                categoryValues={categoryValues}
                                                onUpdate={(newGroup) => {
                                                    const updated = [...governance.guardrails];
                                                    updated[idx].elementFilter = newGroup;
                                                    setGovernance({ ...governance, guardrails: updated });
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 6: ROLES & PERMISSIONS */}
                    {activeTab === 'roles' && (
                        <div className="space-y-6">
                            <div className="pb-4 border-b border-[var(--color-border)]">
                                <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">ACC Role & Governance Permissions</h2>
                                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                                    Configure role-based access for setting up Layer 1 rules vs building and viewing Layer 2 dashboards.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center gap-2.5 mb-2">
                                            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400">
                                                <Shield className="w-4 h-4" />
                                            </div>
                                            <div className="font-bold text-sm text-[var(--color-text-base)]">Admin Roles</div>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-muted)] mb-4 leading-relaxed">
                                            Full Governance Access: Can modify project scopes, create disciplines, configure rule sets, and target caps.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {governance.permissions?.adminRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold text-[var(--color-text-base)]">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center gap-2.5 mb-2">
                                            <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/25 flex items-center justify-center text-[var(--color-primary)]">
                                                <Pencil className="w-4 h-4" />
                                            </div>
                                            <div className="font-bold text-sm text-[var(--color-text-base)]">Editor Roles</div>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-muted)] mb-4 leading-relaxed">
                                            Dashboard Builders: Can create and customize visual analytical dashboards using the drag-and-drop builder.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {governance.permissions?.editorRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold text-[var(--color-text-base)]">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center gap-2.5 mb-2">
                                            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center text-cyan-400">
                                                <Eye className="w-4 h-4" />
                                            </div>
                                            <div className="font-bold text-sm text-[var(--color-text-base)]">Viewer Roles</div>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-muted)] mb-4 leading-relaxed">
                                            Read-Only Insights: Can view published analytical dashboards and interact with 3D model inspections.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {governance.permissions?.viewerRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold text-[var(--color-text-base)]">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal: ACC File Explorer Scope Picker */}
            {showFileExplorer && (
                <FileExplorer
                    projectId={projectId}
                    multiSelect={true}
                    onSelect={(selected) => {
                        const rawItems = Array.isArray(selected) ? selected : [selected];
                        const currentScopes = governance.scopes || [];
                        const newScopes = [...currentScopes];

                        rawItems.forEach(item => {
                            if (!item) return;
                            const modelData = item.model || item;
                            const name = modelData.name || modelData.displayName || item.name || 'Model File';
                            const urn = item.modelUrn || modelData.urn || modelData.versionUrn || modelData.id || item.urn || item.id;
                            const versionUrn = modelData.versionUrn || item.versionUrn || urn;

                            // Ensure uniqueness by URN or name
                            const alreadyExists = newScopes.some(s => (urn && s.urn === urn) || (name && s.name === name));
                            if (!alreadyExists) {
                                newScopes.push({
                                    id: `scope-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                                    name: name,
                                    type: modelData.type || item.type || 'file',
                                    urn: urn,
                                    versionUrn: versionUrn,
                                    size: modelData.size || item.size,
                                    version: modelData.version || item.version
                                });
                            }
                        });

                        handleUpdateScopes(newScopes);
                        setShowFileExplorer(false);
                    }}
                    onClose={() => setShowFileExplorer(false)}
                />
            )}
        </div>
    );
};

export default ProjectSettingsPage;
