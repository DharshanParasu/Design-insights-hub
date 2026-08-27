import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Save, Play, ShieldCheck, Gauge, Layers, Calendar, Lock,
    CheckCircle2, AlertTriangle, XCircle, Plus, Trash2, Edit2, Folder,
    FileCode, RefreshCw, ChevronRight, ChevronDown, HelpCircle, Check, Info, Box, ExternalLink,
    Filter, Tag, FileCheck, CheckSquare, X, Search
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { storageService } from '../../services/storageService';
import governanceService from '../../services/governanceService';
import analyticsService from '../../services/analyticsService';
import FileExplorer from '../viewer/FileExplorer';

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
 * MultiSelectDropdown component with search and checkboxes (matches DataSourcesPanel UX)
 */
const MultiSelectDropdown = ({ values = [], selectedValues = [], onToggle, placeholder = 'Select values...' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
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

    const safeSelected = Array.isArray(selectedValues) ? selectedValues : (selectedValues ? [selectedValues] : []);
    const allOptions = Array.from(new Set([...values, ...safeSelected])).filter(Boolean);
    const filtered = allOptions.filter(v => String(v).toLowerCase().includes(search.toLowerCase()));

    return (
        <div ref={containerRef} className="relative w-full z-10">
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-2.5 py-1.5 bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-[var(--color-primary)] rounded-md text-xs text-[var(--color-text-base)] text-left flex justify-between items-center transition-colors min-h-[30px]"
            >
                <span className="truncate pr-2">
                    {safeSelected.length === 0 ? (
                        <span className="text-[var(--color-text-muted)]">{placeholder}</span>
                    ) : (
                        <span className="font-semibold text-[var(--color-primary)]">{safeSelected.length} selected ({safeSelected.slice(0, 2).join(', ')}{safeSelected.length > 2 ? '...' : ''})</span>
                    )}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute top-full left-0 right-0 mt-1 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-lg shadow-xl z-50 max-h-60 flex flex-col overflow-hidden"
                    >
                        <div className="p-2 border-b border-[var(--color-border)] bg-[var(--color-bg-base)] flex items-center gap-1.5">
                            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search values..."
                                className="w-full bg-transparent text-xs text-[var(--color-text-base)] outline-none"
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                            />
                        </div>

                        <div className="overflow-y-auto flex-1 p-1 max-h-40 divide-y divide-[var(--color-border)]/20">
                            {filtered.length === 0 ? (
                                <div className="p-3 text-center text-xs text-[var(--color-text-muted)] italic">
                                    No matching values
                                </div>
                            ) : (
                                filtered.map(v => {
                                    const isSelected = safeSelected.includes(v);
                                    return (
                                        <div
                                            key={v}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onToggle(v);
                                            }}
                                            className={`px-2.5 py-1.5 text-xs rounded cursor-pointer flex items-center gap-2 transition-colors ${
                                                isSelected ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)] font-semibold' : 'hover:bg-[var(--color-bg-surface)] text-[var(--color-text-base)]'
                                            }`}
                                        >
                                            {isSelected ? (
                                                <CheckSquare className="w-3.5 h-3.5 text-[var(--color-primary)] flex-shrink-0" />
                                            ) : (
                                                <div className="w-3.5 h-3.5 border border-[var(--color-border)] rounded-sm flex-shrink-0" />
                                            )}
                                            <span className="truncate">{v}</span>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="p-1.5 border-t border-[var(--color-border)] bg-[var(--color-bg-base)] flex justify-end">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsOpen(false);
                                }}
                                className="px-3 py-1 bg-[var(--color-primary)] text-white text-[10px] font-bold rounded hover:opacity-90 transition-opacity"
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
 * Filter Condition row with property dropdown and dynamic values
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
        <div className="grid grid-cols-[140px_100px_1fr_28px] gap-2 items-center p-2 rounded-lg bg-[var(--color-bg-base)] border border-[var(--color-border)]">
            {/* Property Selector */}
            <select
                value={condition.property || 'Category'}
                onChange={(e) => onUpdate({ property: e.target.value, value: [] })}
                className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
            >
                {availableProperties.map(p => (
                    <option key={p} value={p}>{p}</option>
                ))}
            </select>

            {/* Operator Selector */}
            <select
                value={condition.operator || 'equals'}
                onChange={(e) => onUpdate({ operator: e.target.value })}
                className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
            >
                <option value="equals">equals</option>
                <option value="not_equals">not equals</option>
                <option value="contains">contains</option>
                <option value="exists">exists</option>
            </select>

            {/* Value Input / Dropdown */}
            {condition.operator === 'exists' ? (
                <div className="text-[11px] text-[var(--color-text-muted)] italic px-2">
                    [Checks for non-empty value]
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
                    className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] w-full"
                />
            )}

            {/* Remove Condition */}
            <button
                type="button"
                onClick={onRemove}
                className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded flex items-center justify-center"
                title="Remove condition"
            >
                <X className="w-3.5 h-3.5" />
            </button>
        </div>
    );
};

/**
 * Filter Group Component (Matches Model Checker Element Filter Group)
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
        <div className="p-3 bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-xl space-y-2.5">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-text-subdued)]">Match</span>
                    <select
                        value={group.logic || 'and'}
                        onChange={(e) => onUpdate({ ...group, logic: e.target.value })}
                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-0.5 text-xs font-bold text-[var(--color-primary)]"
                    >
                        <option value="and">ALL (AND)</option>
                        <option value="or">ANY (OR)</option>
                    </select>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-[var(--color-text-subdued)]">of the following conditions:</span>
                </div>
                <button
                    type="button"
                    onClick={addCondition}
                    className="text-xs text-[var(--color-primary)] hover:underline font-bold flex items-center gap-1"
                >
                    <Plus className="w-3 h-3" /> Add Condition
                </button>
            </div>

            {conditions.length === 0 ? (
                <div className="text-xs text-[var(--color-text-muted)] italic p-2 bg-[var(--color-bg-base)] rounded text-center">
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

const TABS = [
    { id: 'scopes', label: 'Model Scope', icon: Folder, desc: 'Selected ACC files & folders' },
    { id: 'disciplines', label: 'Disciplines', icon: Layers, desc: 'File & parameter-based classification' },
    { id: 'stages', label: 'Stages & Milestones', icon: Calendar, desc: 'Submission deadlines & targets' },
    { id: 'rules', label: 'Compliance Rule Sets', icon: ShieldCheck, desc: 'Pillar 1: 0–100% Data Standards' },
    { id: 'guardrails', label: 'Target Guardrails', icon: Gauge, desc: 'Pillar 2: Physical & Budget Limits' },
    { id: 'roles', label: 'Roles & Permissions', icon: Lock, desc: 'ACC Role-based access governance' }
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

    const accent = theme === 'light' ? '#3F32F1' : '#84cc16';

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

    const handleSave = async () => {
        if (!governance) return;
        setSaving(true);
        try {
            await governanceService.saveProjectGovernance(projectId, governance);
            setSaveSuccessMsg('Governance configuration saved successfully!');
            setTimeout(() => setSaveSuccessMsg(null), 3500);
        } catch (err) {
            console.error('[ProjectSettingsPage] Save failed:', err);
            alert('Failed to save settings: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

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

    if (loading || !governance) {
        return (
            <div className="flex h-screen items-center justify-center bg-[var(--color-bg-base)] text-[var(--color-text-muted)]">
                <RefreshCw className="w-8 h-8 animate-spin text-[var(--color-primary)] mb-2" />
                <span className="ml-3 font-semibold">Loading Project Governance Settings...</span>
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
                            className="p-2 rounded-lg bg-[var(--color-bg-elevated)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-[var(--color-text-base)] transition-colors flex items-center gap-2 text-xs font-bold"
                            title="Back to Dashboards overview"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back</span>
                        </button>
                        <div className="h-4 w-[1px] bg-[var(--color-border)]" />
                        <div className="flex items-center gap-2">
                            <h1 className="text-sm font-bold text-[var(--color-text-base)] m-0 tracking-tight">{project?.name || 'Project'}</h1>
                            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                                ⚙️ Project Settings
                            </span>
                        </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2.5">
                        <button
                            onClick={handleRunBatchAudit}
                            disabled={runningAudit}
                            className="px-3.5 py-1.5 rounded-lg bg-[var(--color-bg-elevated)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50 text-[var(--color-text-base)]"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${runningAudit ? 'animate-spin text-[var(--color-primary)]' : ''}`} />
                            <span>{runningAudit ? 'Running...' : 'Run Batch Check'}</span>
                        </button>

                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="btn btn-primary px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 shadow-md"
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
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                            <span>{saveSuccessMsg || auditSuccessMsg}</span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Content Layout */}
            <div className="flex-1 flex max-w-7xl w-full mx-auto p-6 gap-6">
                {/* Left Tabs Sidebar */}
                <div className="w-72 flex-shrink-0 flex flex-col gap-1.5">
                    <div className="text-[11px] uppercase tracking-wider font-bold text-[var(--color-text-subdued)] px-3 mb-1">
                        Configuration Areas
                    </div>
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 border ${
                                    isActive
                                        ? 'bg-[var(--color-bg-elevated)] border-[var(--color-border-hover)] shadow-sm'
                                        : 'bg-transparent border-transparent hover:bg-[var(--color-bg-surface)] text-[var(--color-text-muted)]'
                                }`}
                                style={{
                                    borderLeftWidth: isActive ? '3px' : '1px',
                                    borderLeftColor: isActive ? accent : 'transparent'
                                }}
                            >
                                <div className={`p-2 rounded-lg ${isActive ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-base)]' : 'text-[var(--color-text-subdued)]'}`}>
                                    <Icon className="w-4 h-4" style={{ color: isActive ? accent : undefined }} />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className={`text-sm font-bold truncate ${isActive ? 'text-[var(--color-text-base)]' : 'text-[var(--color-text-muted)]'}`}>
                                        {tab.label}
                                    </div>
                                    <div className="text-[11px] text-[var(--color-text-subdued)] truncate">
                                        {tab.desc}
                                    </div>
                                </div>
                            </button>
                        );
                    })}

                    <div className="mt-8 p-4 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                        <div className="font-bold text-[var(--color-text-base)] mb-1 flex items-center gap-1.5">
                            <Info className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                            <span>Layer 1 Architecture</span>
                        </div>
                        <p className="leading-relaxed text-[11px]">
                            Settings defined here automatically feed into all drag-and-drop dashboard widgets in this project.
                        </p>
                    </div>
                </div>

                {/* Right Tab Content Body */}
                <div className="flex-1 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-2xl p-6 shadow-sm overflow-y-auto">
                    {/* TAB 1: MODEL SCOPE */}
                    {activeTab === 'scopes' && (
                        <div>
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-lg font-black tracking-tight">Selective Model & Folder Scope</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">
                                        Hand-pick specific ACC folders and models to include in project governance audits.
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowFileExplorer(true)}
                                    className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>Browse & Add Models from ACC</span>
                                </button>
                            </div>

                            {/* Scoped Models List */}
                            <div>
                                <h3 className="text-xs uppercase font-bold tracking-wider text-[var(--color-text-subdued)] mb-3">
                                    Currently Scoped Files & Folders ({governance.scopes?.length || 0})
                                </h3>
                                {governance.scopes?.length === 0 ? (
                                    <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-12 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                        <div className="w-12 h-12 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-3">
                                            <Folder className="w-6 h-6 text-[var(--color-primary)]" />
                                        </div>
                                        <h4 className="text-sm font-bold text-[var(--color-text-base)] mb-1">No Models Scoped Yet</h4>
                                        <p className="text-xs text-[var(--color-text-muted)] max-w-sm mb-4">
                                            Select models from Autodesk Construction Cloud (ACC) to run automated compliance checks and track physical quantity targets.
                                        </p>
                                        <button
                                            onClick={() => setShowFileExplorer(true)}
                                            className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Select Models from ACC</span>
                                        </button>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-2.5">
                                        {governance.scopes.map((s, idx) => (
                                            <div key={s.id || idx} className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-xs hover:border-[var(--color-border-hover)] transition-all">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="p-2 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex-shrink-0">
                                                        <FileCode className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-[var(--color-text-base)] truncate">{s.name}</div>
                                                        <div className="flex items-center gap-2 text-[10px] text-[var(--color-text-subdued)] mt-0.5">
                                                            {s.version && <span className="font-bold px-1.5 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">{s.version}</span>}
                                                            {s.size && <span>{s.size}</span>}
                                                            <span className="font-mono truncate opacity-60">{s.urn}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        setGovernance({
                                                            ...governance,
                                                            scopes: governance.scopes.filter((_, i) => i !== idx)
                                                        });
                                                    }}
                                                    className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors flex-shrink-0"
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
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-black tracking-tight">Discipline Registry & Mapping</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">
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
                                    className="btn btn-primary px-3 py-1.5 text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5" /> Add Discipline
                                </button>
                            </div>

                            <div className="space-y-4">
                                {governance.disciplines.map((disc, idx) => (
                                    <div key={disc.id || idx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-4">
                                        {/* Header */}
                                        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--color-border)]">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className="w-3.5 h-8 rounded" style={{ backgroundColor: disc.color }} />
                                                <div className="flex items-center gap-2 flex-1">
                                                    <input
                                                        type="text"
                                                        value={disc.name}
                                                        onChange={(e) => {
                                                            const updated = [...governance.disciplines];
                                                            updated[idx].name = e.target.value;
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[var(--color-border)] focus:border-[var(--color-primary)] outline-none px-1 text-[var(--color-text-base)] min-w-[150px]"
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
                                                        className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] w-16 text-center"
                                                        placeholder="CODE"
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="color"
                                                    value={disc.color}
                                                    onChange={(e) => {
                                                        const updated = [...governance.disciplines];
                                                        updated[idx].color = e.target.value;
                                                        setGovernance({ ...governance, disciplines: updated });
                                                    }}
                                                    className="w-7 h-7 rounded border-none cursor-pointer bg-transparent"
                                                    title="Pick discipline color"
                                                />
                                                <button
                                                    onClick={() => {
                                                        const updated = governance.disciplines.filter((_, i) => i !== idx);
                                                        setGovernance({ ...governance, disciplines: updated });
                                                    }}
                                                    className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded"
                                                    title="Delete discipline"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* 1. Mapped Scoped Files */}
                                        <div>
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                <FileCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                <span>1. Map Scoped Model Files</span>
                                            </div>

                                            {governance.scopes?.length === 0 ? (
                                                <div className="text-[11px] text-[var(--color-text-muted)] italic p-2 rounded bg-[var(--color-bg-elevated)]">
                                                    No models scoped in Model Scope tab. Add models in Tab 1 to bind them here.
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap gap-2">
                                                    {governance.scopes.map(s => {
                                                        const isMapped = disc.mappedFileUrns?.includes(s.urn) || disc.mappedSources?.includes(s.name);
                                                        return (
                                                            <button
                                                                key={s.urn || s.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    const updated = [...governance.disciplines];
                                                                    const currentList = updated[idx].mappedFileUrns || [];
                                                                    if (currentList.includes(s.urn)) {
                                                                        updated[idx].mappedFileUrns = currentList.filter(u => u !== s.urn);
                                                                    } else {
                                                                        updated[idx].mappedFileUrns = [...currentList, s.urn];
                                                                    }
                                                                    setGovernance({ ...governance, disciplines: updated });
                                                                }}
                                                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                                                                    isMapped
                                                                        ? 'bg-[var(--color-primary)]/15 border-[var(--color-primary)] text-[var(--color-text-base)] shadow-sm'
                                                                        : 'bg-[var(--color-bg-elevated)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-[var(--color-text-subdued)]'
                                                                }`}
                                                            >
                                                                <FileCode className="w-3.5 h-3.5" style={{ color: isMapped ? disc.color : undefined }} />
                                                                <span className="truncate max-w-[200px]">{s.name}</span>
                                                                {isMapped && <Check className="w-3 h-3 text-[var(--color-primary)]" />}
                                                            </button>
                                                        );
                                                    })}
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
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-black tracking-tight">Project Submission Stages & Deadlines</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">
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
                                    className="btn btn-primary px-3 py-1.5 text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5" /> Add Stage
                                </button>
                            </div>

                            <div className="space-y-3">
                                {governance.stages.map((stage, idx) => (
                                    <div key={stage.id || idx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex items-center justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <input
                                                type="text"
                                                value={stage.name}
                                                onChange={(e) => {
                                                    const updated = [...governance.stages];
                                                    updated[idx].name = e.target.value;
                                                    setGovernance({ ...governance, stages: updated });
                                                }}
                                                className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[var(--color-border)] focus:border-[var(--color-primary)] outline-none px-1 text-[var(--color-text-base)] w-full mb-1"
                                            />
                                            <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)]">
                                                <span>Deadline: </span>
                                                <input
                                                    type="date"
                                                    value={stage.deadline}
                                                    onChange={(e) => {
                                                        const updated = [...governance.stages];
                                                        updated[idx].deadline = e.target.value;
                                                        setGovernance({ ...governance, stages: updated });
                                                    }}
                                                    className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded px-2 py-0.5 text-xs text-[var(--color-text-base)]"
                                                />
                                                <span>Target Goal: </span>
                                                <input
                                                    type="number"
                                                    value={stage.targetCompliance}
                                                    onChange={(e) => {
                                                        const updated = [...governance.stages];
                                                        updated[idx].targetCompliance = parseInt(e.target.value) || 90;
                                                        setGovernance({ ...governance, stages: updated });
                                                    }}
                                                    className="w-16 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded px-2 py-0.5 text-xs text-[var(--color-text-base)]"
                                                />
                                                <span>%</span>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                const updated = governance.stages.filter((_, i) => i !== idx);
                                                setGovernance({ ...governance, stages: updated });
                                            }}
                                            className="p-1.5 text-red-400 hover:text-red-300 rounded"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 4: COMPLIANCE RULE SETS (IDENTICAL MODEL CHECKER UX) */}
                    {activeTab === 'rules' && (
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-black tracking-tight">Model Health Rule Sets</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">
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
                                    className="btn btn-primary px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5" /> CREATE RULE SET
                                </button>
                            </div>

                            {governance.ruleSets?.length === 0 ? (
                                <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-12 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                    <div className="w-12 h-12 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-3">
                                        <Layers className="w-6 h-6 text-[var(--color-primary)]" />
                                    </div>
                                    <h4 className="text-sm font-bold text-[var(--color-text-base)] mb-1">No Rule Sets Defined</h4>
                                    <p className="text-xs text-[var(--color-text-muted)] max-w-sm mb-4">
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
                                        className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Create First Rule Set</span>
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {governance.ruleSets.map((rs, rsIdx) => (
                                        <div key={rs.id || rsIdx} className="rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] overflow-hidden shadow-sm">
                                            {/* Header */}
                                            <div
                                                onClick={() => {
                                                    const updated = [...governance.ruleSets];
                                                    updated[rsIdx].expanded = !updated[rsIdx].expanded;
                                                    setGovernance({ ...governance, ruleSets: updated });
                                                }}
                                                className="px-4 py-3 bg-[var(--color-bg-elevated)] border-b border-[var(--color-border)] flex items-center justify-between cursor-pointer"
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
                                                        className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[var(--color-border)] focus:border-[var(--color-primary)] outline-none px-1 text-[var(--color-text-base)] w-72"
                                                        placeholder="Rule Set Name"
                                                    />
                                                    <span className="text-[11px] text-[var(--color-text-muted)]">
                                                        ({rs.rules?.length || 0} rules)
                                                    </span>
                                                </div>

                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        const updated = governance.ruleSets.filter((_, i) => i !== rsIdx);
                                                        setGovernance({ ...governance, ruleSets: updated });
                                                    }}
                                                    className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded"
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
                                                        className="p-4 space-y-4"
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
                                                                    <div key={rule.id || rIdx} className="grid grid-cols-[1fr_120px_100px_1fr_32px] gap-2 items-center p-2.5 rounded-lg bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs">
                                                                        <div className="font-semibold text-[var(--color-text-base)] flex items-center gap-1.5">
                                                                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)]" />
                                                                            <span>{rule.property}</span>
                                                                        </div>
                                                                        <div className="text-[11px] font-mono uppercase text-[var(--color-primary)] font-bold">
                                                                            {rule.operator}
                                                                        </div>
                                                                        <div>
                                                                            <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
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
                                                                            className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded flex items-center justify-center"
                                                                        >
                                                                            <Trash2 className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </div>
                                                                ))}

                                                                {(!rs.rules || rs.rules.length === 0) && (
                                                                    <div className="text-xs text-[var(--color-text-muted)] italic p-2 bg-[var(--color-bg-base)] rounded text-center">
                                                                        No validation rules in this set.
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {/* Add Rule to Set Form */}
                                                        <div className="p-3 bg-[var(--color-bg-elevated)] rounded-xl border border-dashed border-[var(--color-border)]">
                                                            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2">
                                                                Add Rule to Set
                                                            </div>
                                                            <div className="grid grid-cols-[1fr_120px_100px_1fr_auto] gap-2 items-center">
                                                                {/* Property Dropdown */}
                                                                <select
                                                                    id={`prop-${rs.id}`}
                                                                    className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                                                >
                                                                    <option value="">Select Property...</option>
                                                                    {availableProperties.map(p => (
                                                                        <option key={p} value={p}>{p}</option>
                                                                    ))}
                                                                </select>

                                                                {/* Operator Dropdown */}
                                                                <select
                                                                    id={`op-${rs.id}`}
                                                                    className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                                                >
                                                                    <option value="exists">Exists</option>
                                                                    <option value="equals">Equals</option>
                                                                    <option value="regex">Regex</option>
                                                                    <option value="contains">Contains</option>
                                                                </select>

                                                                {/* Severity Dropdown */}
                                                                <select
                                                                    id={`sev-${rs.id}`}
                                                                    className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                                                >
                                                                    <option value="Error">Error</option>
                                                                    <option value="Warning">Warning</option>
                                                                </select>

                                                                {/* Pattern / Value Input */}
                                                                <input
                                                                    id={`val-${rs.id}`}
                                                                    type="text"
                                                                    placeholder="Pattern / Value..."
                                                                    className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                                                />

                                                                {/* Add Button */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const propEl = document.getElementById(`prop-${rs.id}`);
                                                                        const opEl = document.getElementById(`op-${rs.id}`);
                                                                        const sevEl = document.getElementById(`sev-${rs.id}`);
                                                                        const valEl = document.getElementById(`val-${rs.id}`);

                                                                        if (!propEl.value) {
                                                                            alert('Please select a property from the model.');
                                                                            return;
                                                                        }

                                                                        const newRule = {
                                                                            id: `r-${Date.now()}`,
                                                                            property: propEl.value,
                                                                            operator: opEl.value,
                                                                            severity: sevEl.value,
                                                                            value: valEl.value
                                                                        };

                                                                        const updated = [...governance.ruleSets];
                                                                        updated[rsIdx].rules = [...(updated[rsIdx].rules || []), newRule];
                                                                        setGovernance({ ...governance, ruleSets: updated });

                                                                        valEl.value = '';
                                                                    }}
                                                                    className="btn btn-primary px-3 py-1 text-xs font-bold flex items-center gap-1"
                                                                >
                                                                    <Plus className="w-3.5 h-3.5" /> Add
                                                                </button>
                                                            </div>
                                                        </div>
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
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-black tracking-tight">Pillar 2: Design Quantity & Target Guardrails</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">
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
                                    className="btn btn-primary px-3 py-1.5 text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5" /> Add Target Guardrail
                                </button>
                            </div>

                            <div className="space-y-4">
                                {governance.guardrails.map((gr, idx) => (
                                    <div key={gr.id || idx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-3">
                                        <div className="flex items-center justify-between gap-4 pb-2 border-b border-[var(--color-border)]">
                                            <input
                                                type="text"
                                                value={gr.name}
                                                onChange={(e) => {
                                                    const updated = [...governance.guardrails];
                                                    updated[idx].name = e.target.value;
                                                    setGovernance({ ...governance, guardrails: updated });
                                                }}
                                                className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[var(--color-border)] focus:border-[var(--color-primary)] outline-none px-1 text-[var(--color-text-base)] w-full"
                                                placeholder="Guardrail Name (e.g. Concrete Volume Cap)"
                                            />
                                            <button
                                                onClick={() => {
                                                    const updated = governance.guardrails.filter((_, i) => i !== idx);
                                                    setGovernance({ ...governance, guardrails: updated });
                                                }}
                                                className="p-1 text-red-400 hover:text-red-300"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* Target Settings */}
                                        <div className="grid grid-cols-4 gap-3">
                                            {/* Aggregation Function & Property */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1">Calculation</label>
                                                <div className="flex gap-1">
                                                    <select
                                                        value={gr.computation?.function || 'SUM'}
                                                        onChange={(e) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].computation = { ...(updated[idx].computation || {}), function: e.target.value };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] w-20"
                                                    >
                                                        <option value="SUM">SUM</option>
                                                        <option value="AVG">AVG</option>
                                                        <option value="COUNT">COUNT</option>
                                                        <option value="MAX">MAX</option>
                                                    </select>
                                                    <select
                                                        value={gr.computation?.property || 'Volume'}
                                                        onChange={(e) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].computation = { ...(updated[idx].computation || {}), property: e.target.value };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] flex-1"
                                                    >
                                                        {availableProperties.map(p => <option key={p} value={p}>{p}</option>)}
                                                    </select>
                                                </div>
                                            </div>

                                            {/* Operator & Limit Value */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1">Target Limit</label>
                                                <div className="flex gap-1">
                                                    <select
                                                        value={gr.target?.operator || '<='}
                                                        onChange={(e) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].target = { ...(updated[idx].target || {}), operator: e.target.value };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] w-16"
                                                    >
                                                        <option value="<=">&lt;=</option>
                                                        <option value=">=">&gt;=</option>
                                                        <option value="==">==</option>
                                                    </select>
                                                    <input
                                                        type="number"
                                                        value={gr.target?.value || 0}
                                                        onChange={(e) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[idx].target = { ...(updated[idx].target || {}), value: parseFloat(e.target.value) || 0 };
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)] flex-1"
                                                    />
                                                </div>
                                            </div>

                                            {/* Unit */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1">Unit</label>
                                                <select
                                                    value={gr.target?.unit || 'm³'}
                                                    onChange={(e) => {
                                                        const updated = [...governance.guardrails];
                                                        updated[idx].target = { ...(updated[idx].target || {}), unit: e.target.value };
                                                        setGovernance({ ...governance, guardrails: updated });
                                                    }}
                                                    className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)]"
                                                >
                                                    <option value="m³">m³ (Cubic Meters)</option>
                                                    <option value="tonnes">tonnes (Metric Tons)</option>
                                                    <option value="kgCO2e">kgCO₂e (Carbon)</option>
                                                    <option value="m²">m² (Square Meters)</option>
                                                    <option value="m">m (Linear Meters)</option>
                                                    <option value="items">items (Count)</option>
                                                </select>
                                            </div>

                                            {/* Warn Threshold */}
                                            <div>
                                                <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1">Warn Trigger (%)</label>
                                                <input
                                                    type="number"
                                                    value={gr.target?.warningThresholdPercent || 85}
                                                    onChange={(e) => {
                                                        const updated = [...governance.guardrails];
                                                        updated[idx].target = { ...(updated[idx].target || {}), warningThresholdPercent: parseInt(e.target.value) || 85 };
                                                        setGovernance({ ...governance, guardrails: updated });
                                                    }}
                                                    className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded px-2 py-1 text-xs text-[var(--color-text-base)]"
                                                />
                                            </div>
                                        </div>

                                        {/* Filter Elements for Guardrail */}
                                        <div className="pt-2">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-1.5 flex items-center gap-1.5">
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
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-black tracking-tight">ACC Role & Governance Permissions</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">
                                        Configure role-based access for setting up Layer 1 rules vs building and viewing Layer 2 dashboards.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)]">
                                    <div className="font-bold text-sm mb-1 text-[var(--color-text-base)]">👑 Admin Roles (Full Governance Access)</div>
                                    <p className="text-xs text-[var(--color-text-muted)] mb-3">Can modify project scopes, create disciplines, configure rule sets and target caps.</p>
                                    <div className="flex flex-wrap gap-2">
                                        {governance.permissions?.adminRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)]">
                                    <div className="font-bold text-sm mb-1 text-[var(--color-text-base)]">✏️ Editor Roles (Dashboard Builders)</div>
                                    <p className="text-xs text-[var(--color-text-muted)] mb-3">Can create and customize visual dashboards using the drag-and-drop builder.</p>
                                    <div className="flex flex-wrap gap-2">
                                        {governance.permissions?.editorRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)]">
                                    <div className="font-bold text-sm mb-1 text-[var(--color-text-base)]">👁️ Viewer Roles (Read-Only Insights)</div>
                                    <p className="text-xs text-[var(--color-text-muted)] mb-3">Can view published dashboards and interact with 3D model inspections.</p>
                                    <div className="flex flex-wrap gap-2">
                                        {governance.permissions?.viewerRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold">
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
                            const itemId = modelData.id || item.id || `scope-${Date.now()}`;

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

                        setGovernance({ ...governance, scopes: newScopes });
                        setShowFileExplorer(false);
                    }}
                    onClose={() => setShowFileExplorer(false)}
                />
            )}
        </div>
    );
};

export default ProjectSettingsPage;
