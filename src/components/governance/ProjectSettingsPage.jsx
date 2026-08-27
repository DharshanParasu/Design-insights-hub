import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Save, Play, ShieldCheck, Gauge, Layers, Calendar, Lock,
    CheckCircle2, AlertTriangle, XCircle, Plus, Trash2, Edit2, Folder,
    FileCode, RefreshCw, ChevronRight, HelpCircle, Check, Info, Box, ExternalLink,
    Filter, Tag, FileCheck
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { storageService } from '../../services/storageService';
import governanceService from '../../services/governanceService';
import FileExplorer from '../viewer/FileExplorer';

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
    const [editingDiscipline, setEditingDiscipline] = useState(null);
    const [editingStage, setEditingStage] = useState(null);
    const [editingRuleSet, setEditingRuleSet] = useState(null);
    const [editingGuardrail, setEditingGuardrail] = useState(null);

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
                                                        <div className="text-[10px] text-[var(--color-text-subdued)] font-mono truncate">{s.urn}</div>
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
                                        Map disciplines directly to your <strong>scoped ACC model files</strong> or define <strong>parameter & category rules</strong>.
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
                                            filters: []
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
                                    <div key={disc.id || idx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)]">
                                        {/* Discipline Header: Name, Code, Color, Delete */}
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

                                        {/* 1. Mapped Scoped Files Section */}
                                        <div className="mt-3">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                <FileCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                <span>1. Map Scoped Model Files</span>
                                            </div>

                                            {governance.scopes?.length === 0 ? (
                                                <div className="text-[11px] text-[var(--color-text-muted)] italic p-2 rounded bg-[var(--color-bg-elevated)]">
                                                    No models scoped in Model Scope tab. Elements will be classified using parameter rules below.
                                                </div>
                                            ) : (
                                                <div className="flex flex-wrap gap-2">
                                                    {governance.scopes.map(s => {
                                                        const isMapped = disc.mappedFileUrns?.includes(s.urn) || disc.mappedSources?.includes(s.name);
                                                        return (
                                                            <button
                                                                key={s.urn || s.id}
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

                                        {/* 2. Parameter & Category Classification Rules */}
                                        <div className="mt-4 pt-3 border-t border-[var(--color-border)]">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                                    <Filter className="w-3.5 h-3.5 text-amber-400" />
                                                    <span>2. Parameter & Category Rules (Classification Override)</span>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        const updated = [...governance.disciplines];
                                                        const currentFilters = updated[idx].filters || [];
                                                        updated[idx].filters = [
                                                            ...currentFilters,
                                                            { property: 'Category', operator: 'equals', value: 'Walls' }
                                                        ];
                                                        setGovernance({ ...governance, disciplines: updated });
                                                    }}
                                                    className="text-[11px] text-[var(--color-primary)] font-bold hover:underline flex items-center gap-1"
                                                >
                                                    <Plus className="w-3 h-3" /> Add Rule
                                                </button>
                                            </div>

                                            {(!disc.filters || disc.filters.length === 0) ? (
                                                <div className="text-[11px] text-[var(--color-text-subdued)] italic">
                                                    No property rules defined. Discipline will rely on file mapping.
                                                </div>
                                            ) : (
                                                <div className="space-y-1.5">
                                                    {disc.filters.map((filter, fIdx) => (
                                                        <div key={fIdx} className="flex items-center gap-2 p-2 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-xs">
                                                            <span className="text-[var(--color-text-muted)] font-mono">Property:</span>
                                                            <input
                                                                type="text"
                                                                value={filter.property}
                                                                onChange={(e) => {
                                                                    const updated = [...governance.disciplines];
                                                                    updated[idx].filters[fIdx].property = e.target.value;
                                                                    setGovernance({ ...governance, disciplines: updated });
                                                                }}
                                                                className="bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded px-2 py-0.5 text-xs text-[var(--color-text-base)] w-28"
                                                                placeholder="Property"
                                                            />
                                                            <select
                                                                value={filter.operator}
                                                                onChange={(e) => {
                                                                    const updated = [...governance.disciplines];
                                                                    updated[idx].filters[fIdx].operator = e.target.value;
                                                                    setGovernance({ ...governance, disciplines: updated });
                                                                }}
                                                                className="bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded px-2 py-0.5 text-xs text-[var(--color-text-base)]"
                                                            >
                                                                <option value="equals">equals</option>
                                                                <option value="contains">contains</option>
                                                                <option value="exists">exists</option>
                                                            </select>
                                                            <input
                                                                type="text"
                                                                value={Array.isArray(filter.value) ? filter.value.join(', ') : (filter.value || '')}
                                                                onChange={(e) => {
                                                                    const updated = [...governance.disciplines];
                                                                    const val = e.target.value.includes(',') ? e.target.value.split(',').map(s => s.trim()) : e.target.value;
                                                                    updated[idx].filters[fIdx].value = val;
                                                                    setGovernance({ ...governance, disciplines: updated });
                                                                }}
                                                                className="bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded px-2 py-0.5 text-xs text-[var(--color-text-base)] flex-1 min-w-[120px]"
                                                                placeholder="Value (e.g. Walls, Doors)"
                                                            />
                                                            <button
                                                                onClick={() => {
                                                                    const updated = [...governance.disciplines];
                                                                    updated[idx].filters = updated[idx].filters.filter((_, i) => i !== fIdx);
                                                                    setGovernance({ ...governance, disciplines: updated });
                                                                }}
                                                                className="text-red-400 hover:text-red-300 p-1"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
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

                    {/* TAB 4: RULE SETS */}
                    {activeTab === 'rules' && (
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h2 className="text-lg font-black tracking-tight">Pillar 1: Data Compliance Rule Sets</h2>
                                    <p className="text-xs text-[var(--color-text-muted)]">
                                        Configures checks for missing properties, naming standards, and LOD rules evaluated at 0–100%.
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        const newSet = {
                                            id: `ruleset-${Date.now()}`,
                                            name: 'New Quality Rule Set',
                                            description: 'Custom compliance criteria',
                                            disciplines: ['Architecture'],
                                            rules: [
                                                {
                                                    id: `r-${Date.now()}`,
                                                    name: 'Property must not be empty',
                                                    property: 'Mark',
                                                    operator: 'exists',
                                                    severity: 'Error',
                                                    discipline: 'Architecture'
                                                }
                                            ]
                                        };
                                        setGovernance({
                                            ...governance,
                                            ruleSets: [...governance.ruleSets, newSet]
                                        });
                                    }}
                                    className="btn btn-primary px-3 py-1.5 text-xs font-bold flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5" /> Add Rule Set
                                </button>
                            </div>

                            <div className="space-y-4">
                                {governance.ruleSets.map((rs, rsIdx) => (
                                    <div key={rs.id || rsIdx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)]">
                                        <div className="flex items-center justify-between mb-3">
                                            <input
                                                type="text"
                                                value={rs.name}
                                                onChange={(e) => {
                                                    const updated = [...governance.ruleSets];
                                                    updated[rsIdx].name = e.target.value;
                                                    setGovernance({ ...governance, ruleSets: updated });
                                                }}
                                                className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[var(--color-border)] focus:border-[var(--color-primary)] outline-none px-1 text-[var(--color-text-base)] w-2/3"
                                            />
                                            <button
                                                onClick={() => {
                                                    const updated = governance.ruleSets.filter((_, i) => i !== rsIdx);
                                                    setGovernance({ ...governance, ruleSets: updated });
                                                }}
                                                className="p-1 text-red-400 hover:text-red-300"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>

                                        {/* Rules list inside this set */}
                                        <div className="space-y-2 pl-2 border-l-2 border-[var(--color-border)]">
                                            {rs.rules?.map((rule, rIdx) => (
                                                <div key={rule.id || rIdx} className="flex items-center justify-between p-2 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-xs">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-semibold">{rule.name}</span>
                                                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-bg-surface)] text-[var(--color-text-muted)]">
                                                            {rule.property} ({rule.operator})
                                                        </span>
                                                        <span className="text-[10px] px-1.5 py-0.5 rounded font-bold" style={{
                                                            background: rule.severity === 'Error' ? '#ef444420' : '#f59e0b20',
                                                            color: rule.severity === 'Error' ? '#ef4444' : '#f59e0b'
                                                        }}>
                                                            {rule.severity}
                                                        </span>
                                                    </div>
                                                    <button
                                                        onClick={() => {
                                                            const updated = [...governance.ruleSets];
                                                            updated[rsIdx].rules = updated[rsIdx].rules.filter((_, i) => i !== rIdx);
                                                            setGovernance({ ...governance, ruleSets: updated });
                                                        }}
                                                        className="text-red-400 p-1"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            ))}
                                            <button
                                                onClick={() => {
                                                    const updated = [...governance.ruleSets];
                                                    updated[rsIdx].rules.push({
                                                        id: `r-${Date.now()}`,
                                                        name: 'New Check Rule',
                                                        property: 'Comments',
                                                        operator: 'exists',
                                                        severity: 'Warning'
                                                    });
                                                    setGovernance({ ...governance, ruleSets: updated });
                                                }}
                                                className="text-[11px] text-[var(--color-primary)] font-bold hover:underline flex items-center gap-1 mt-2"
                                            >
                                                <Plus className="w-3 h-3" /> Add Rule to Set
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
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

                            <div className="space-y-3">
                                {governance.guardrails.map((gr, idx) => (
                                    <div key={gr.id || idx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex items-center justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <input
                                                type="text"
                                                value={gr.name}
                                                onChange={(e) => {
                                                    const updated = [...governance.guardrails];
                                                    updated[idx].name = e.target.value;
                                                    setGovernance({ ...governance, guardrails: updated });
                                                }}
                                                className="font-bold text-sm bg-transparent border-b border-transparent hover:border-[var(--color-border)] focus:border-[var(--color-primary)] outline-none px-1 text-[var(--color-text-base)] w-full mb-1"
                                            />
                                            <div className="flex items-center gap-3 text-xs text-[var(--color-text-muted)]">
                                                <span>Condition: </span>
                                                <span className="font-mono bg-[var(--color-bg-elevated)] px-2 py-0.5 rounded">
                                                    SUM({gr.computation?.property || 'Volume'}) {gr.target?.operator} {gr.target?.value} {gr.target?.unit}
                                                </span>
                                                <span>Warn at: {gr.target?.warningThresholdPercent || 85}%</span>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                const updated = governance.guardrails.filter((_, i) => i !== idx);
                                                setGovernance({ ...governance, guardrails: updated });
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
                        const itemsToAdd = Array.isArray(selected) ? selected : [selected];
                        const currentScopes = governance.scopes || [];
                        const newScopes = [...currentScopes];
                        itemsToAdd.forEach(item => {
                            if (item && !newScopes.some(s => s.urn === item.urn || s.id === item.id)) {
                                newScopes.push({
                                    id: `scope-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                                    name: item.name || 'Model File',
                                    type: item.type || 'file',
                                    urn: item.urn || item.versionUrn || item.id,
                                    versionUrn: item.versionUrn || item.urn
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
