import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Upload, ShieldAlert, BarChart2, List, CheckCircle2, XCircle,
    AlertTriangle, Info, Eye, RotateCcw, Filter, ChevronDown,
    ChevronUp, X, FileSearch, Layers
} from 'lucide-react';
import { clashService } from '../../services/clashService';

const STATUS_CONFIG = {
    new: { color: '#60a5fa', bg: 'rgba(96,165,250,0.1)', border: 'rgba(96,165,250,0.25)', label: 'New', Icon: Info },
    active: { color: '#f87171', bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.25)', label: 'Active', Icon: XCircle },
    reviewed: { color: '#fbbf24', bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.25)', label: 'Reviewed', Icon: AlertTriangle },
    approved: { color: '#4ade80', bg: 'rgba(74,222,128,0.1)', border: 'rgba(74,222,128,0.25)', label: 'Approved', Icon: CheckCircle2 },
};

// ─── Status Badge ───────────────────────────────────────
const StatusBadge = ({ status }) => {
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.active;
    const { Icon } = cfg;
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '4px',
            padding: '2px 8px', borderRadius: '20px', fontSize: '10px', fontWeight: 600,
            background: cfg.bg, border: `1px solid ${cfg.border}`, color: cfg.color,
        }}>
            <Icon size={10} />{cfg.label}
        </span>
    );
};

// ─── KPI Card ────────────────────────────────────────────
const KPI = ({ label, value, color, icon: Icon }) => (
    <div style={{
        flex: 1, padding: '12px 16px', borderRadius: '10px',
        background: `${color}10`, border: `1px solid ${color}25`,
        display: 'flex', flexDirection: 'column', gap: '4px',
    }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color, fontSize: '11px', fontWeight: 600 }}>
            <Icon size={13} />{label}
        </div>
        <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--color-text-base)' }}>{value}</div>
    </div>
);

// ─── Clash Inspector Main Component ─────────────────────
const ClashInspector = ({ id, config, viewer, projectData, updateComponentConfig, onThematicColorChange }) => {
    const [clashData, setClashData] = useState(null); // { clashes, tests, summary }
    const [activeTab, setActiveTab] = useState('summary');
    const [isDragging, setIsDragging] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterTest, setFilterTest] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [sortField, setSortField] = useState('name');
    const [sortDir, setSortDir] = useState('asc');
    const [selectedClash, setSelectedClash] = useState(null);
    const fileInputRef = useRef(null);

    const handleFileRead = useCallback(async (file) => {
        if (!file || !file.name.endsWith('.xml')) {
            setError('Please upload a valid Navisworks XML clash report (.xml).');
            return;
        }
        setIsLoading(true);
        setError(null);
        try {
            const text = await file.text();
            const data = clashService.parseNavisworksXML(text);
            setClashData(data);
            setActiveTab('summary');
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleDrop = useCallback((e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        handleFileRead(file);
    }, [handleFileRead]);

    const handleFileChange = useCallback((e) => {
        const file = e.target.files[0];
        if (file) handleFileRead(file);
        e.target.value = '';
    }, [handleFileRead]);

    const handleIsolateClash = useCallback(async (clash) => {
        if (!viewer) return;
        setSelectedClash(clash.id);

        const externalIdMapping = await new Promise((resolve, reject) => {
            viewer.model.getExternalIdMapping(resolve, reject);
        });
        const extToDbId = {};
        for (const [ext, dbId] of Object.entries(externalIdMapping)) extToDbId[ext] = dbId;

        const dbIds = [clash.element1Guid, clash.element2Guid]
            .filter(Boolean)
            .map(guid => extToDbId[guid])
            .filter(Boolean);

        viewer.clearThemingColors();
        if (dbIds.length > 0) {
            const colors = [
                new window.THREE.Vector4(0.97, 0.44, 0.44, 1.0),
                new window.THREE.Vector4(0.38, 0.65, 0.98, 1.0),
            ];
            dbIds.forEach((id, i) => viewer.setThemingColor(id, colors[i] || colors[0]));
            viewer.isolate(dbIds);
            viewer.fitToView(dbIds);
        }
    }, [viewer]);

    const handleColorAll = useCallback(async (clashesToColor) => {
        if (!viewer) return;
        const colorMap = await clashService.applyClashColorsToViewer(viewer, clashesToColor);
        if (onThematicColorChange && Object.keys(colorMap).length > 0) {
            onThematicColorChange(colorMap, {});
        }
        // Fit to all colored elements
        const allDbIds = Object.values(colorMap).flat();
        if (allDbIds.length > 0) {
            viewer.isolate(allDbIds);
            viewer.fitToView(allDbIds);
        }
    }, [viewer, onThematicColorChange]);

    const handleResetView = useCallback(() => {
        if (!viewer) return;
        viewer.clearThemingColors();
        viewer.isolate(0);
        viewer.showAll();
        setSelectedClash(null);
        if (onThematicColorChange) onThematicColorChange(null, null, true);
    }, [viewer, onThematicColorChange]);

    // ── Filtered & Sorted Clashes ──────────────────────────────────────
    const filteredClashes = clashData?.clashes.filter(c => {
        if (filterStatus !== 'all' && c.status !== filterStatus) return false;
        if (filterTest !== 'all' && c.testName !== filterTest) return false;
        if (searchQuery && !c.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        return true;
    }).sort((a, b) => {
        const va = a[sortField] ?? '';
        const vb = b[sortField] ?? '';
        const cmp = String(va).localeCompare(String(vb), undefined, { numeric: true });
        return sortDir === 'asc' ? cmp : -cmp;
    }) ?? [];

    const toggleSort = (field) => {
        if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        else { setSortField(field); setSortDir('asc'); }
    };

    // ─── Empty / Import State ─────────────────────────────────────────
    if (!clashData && !isLoading) {
        return (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--color-bg-base)', borderRadius: '8px', overflow: 'hidden' }}>
                {/* Header */}
                <div style={{ padding: '16px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-elevated)', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <ShieldAlert size={20} style={{ color: '#f87171' }} />
                    <div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-base)' }}>Clash Inspector</div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Import Navisworks XML or connect to ACC</div>
                    </div>
                </div>

                {/* Drop Zone */}
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px' }}>
                    <motion.div
                        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        animate={{ borderColor: isDragging ? '#60a5fa' : 'var(--color-border)', background: isDragging ? 'rgba(96,165,250,0.06)' : 'var(--color-bg-elevated)' }}
                        style={{
                            width: '100%', maxWidth: '480px', padding: '48px 32px',
                            border: '2px dashed', borderRadius: '16px', textAlign: 'center',
                            cursor: 'pointer', transition: 'all 0.2s',
                        }}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <input ref={fileInputRef} type="file" accept=".xml" style={{ display: 'none' }} onChange={handleFileChange} />
                        <Upload size={40} style={{ color: isDragging ? '#60a5fa' : '#6b7280', marginBottom: '16px' }} />
                        <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-base)', marginBottom: '8px' }}>
                            Drop Navisworks XML here
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--color-text-muted)', marginBottom: '24px' }}>
                            or click to browse. Export from Clash Detective → Reports → XML.
                        </div>
                        <div style={{
                            display: 'inline-flex', alignItems: 'center', gap: '8px',
                            padding: '8px 20px', borderRadius: '8px',
                            background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.3)',
                            color: '#60a5fa', fontSize: '12px', fontWeight: 600,
                        }}>
                            <Upload size={14} /> Browse File
                        </div>
                        {error && (
                            <div style={{ marginTop: '16px', color: '#f87171', fontSize: '11px', background: 'rgba(248,113,113,0.08)', padding: '8px 12px', borderRadius: '6px' }}>
                                {error}
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '16px', color: 'var(--color-text-muted)' }}>
                <div className="spinner" />
                <div>Parsing clash report...</div>
            </div>
        );
    }

    const { summary, tests } = clashData;

    // ─── Main View ─────────────────────────────────────────────────────
    return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--color-bg-base)', borderRadius: '8px', overflow: 'hidden' }}>

            {/* Header */}
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <ShieldAlert size={18} style={{ color: '#f87171' }} />
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-base)' }}>Clash Inspector</div>
                        <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{summary.total} clashes · {summary.testCount} test{summary.testCount !== 1 ? 's' : ''}</div>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={() => handleColorAll(filteredClashes)}
                        title="Apply colors to viewer"
                        style={{ padding: '5px 10px', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.25)', borderRadius: '6px', color: '#60a5fa', fontSize: '10px', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                        <Layers size={12} /> Color View
                    </button>
                    <button onClick={handleResetView} title="Reset viewer" style={{ padding: '5px 8px', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '6px', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                        <RotateCcw size={12} />
                    </button>
                    <button onClick={() => { setClashData(null); setError(null); }} title="Load new file" style={{ padding: '5px 8px', background: 'transparent', border: '1px solid var(--color-border)', borderRadius: '6px', color: 'var(--color-text-muted)', cursor: 'pointer' }}>
                        <Upload size={12} />
                    </button>
                </div>
            </div>

            {/* Tab Bar */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-base)', padding: '0 16px' }}>
                {[{ id: 'summary', label: 'Summary', Icon: BarChart2 }, { id: 'clashes', label: 'Clashes', Icon: List }].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        style={{
                            padding: '8px 14px', background: 'none', border: 'none', cursor: 'pointer',
                            borderBottom: activeTab === tab.id ? '2px solid #60a5fa' : '2px solid transparent',
                            color: activeTab === tab.id ? '#60a5fa' : 'var(--color-text-muted)',
                            fontSize: '11px', fontWeight: 600,
                            display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '-1px',
                        }}
                    >
                        <tab.Icon size={13} />{tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>

                {/* ── Summary Tab ── */}
                {activeTab === 'summary' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {/* KPI Row */}
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            <KPI label="Total" value={summary.total} color="#9ca3af" icon={FileSearch} />
                            <KPI label="Active" value={summary.active} color="#f87171" icon={XCircle} />
                            <KPI label="Reviewed" value={summary.reviewed} color="#fbbf24" icon={AlertTriangle} />
                            <KPI label="Approved" value={summary.approved} color="#4ade80" icon={CheckCircle2} />
                        </div>

                        {/* Per-Test Breakdown */}
                        <div style={{ background: 'var(--color-bg-elevated)', borderRadius: '10px', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
                            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--color-border)', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-base)' }}>
                                By Test
                            </div>
                            {tests.map((test, i) => {
                                const pct = test.total > 0 ? Math.round((test.approved / test.total) * 100) : 0;
                                return (
                                    <div key={i} style={{ padding: '12px 16px', borderBottom: i < tests.length - 1 ? '1px solid var(--color-border)' : 'none' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                            <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--color-text-base)' }}>{test.name}</div>
                                            <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>{test.total} clashes · {pct}% resolved</div>
                                        </div>
                                        {/* Progress bar */}
                                        <div style={{ height: '6px', borderRadius: '3px', background: 'var(--color-bg-press)', overflow: 'hidden' }}>
                                            <div style={{
                                                height: '100%', borderRadius: '3px',
                                                background: pct === 100 ? '#4ade80' : pct > 50 ? '#fbbf24' : '#f87171',
                                                width: `${pct}%`, transition: 'width 0.4s ease'
                                            }} />
                                        </div>
                                        <div style={{ display: 'flex', gap: '10px', marginTop: '6px', fontSize: '10px', color: 'var(--color-text-muted)' }}>
                                            <span style={{ color: '#f87171' }}>●  {test.active} active</span>
                                            <span style={{ color: '#fbbf24' }}>●  {test.reviewed} reviewed</span>
                                            <span style={{ color: '#4ade80' }}>●  {test.approved} approved</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ── Clashes Tab ── */}
                {activeTab === 'clashes' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {/* Filters */}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <input
                                type="text"
                                placeholder="Search clashes..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                style={{ flex: 1, minWidth: '150px', padding: '6px 10px', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: '6px', color: 'var(--color-text-base)', fontSize: '11px', outline: 'none' }}
                            />
                            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
                                style={{ padding: '6px 10px', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: '6px', color: 'var(--color-text-base)', fontSize: '11px', outline: 'none', cursor: 'pointer' }}>
                                <option value="all">All Status</option>
                                <option value="new">New</option>
                                <option value="active">Active</option>
                                <option value="reviewed">Reviewed</option>
                                <option value="approved">Approved</option>
                            </select>
                            <select value={filterTest} onChange={(e) => setFilterTest(e.target.value)}
                                style={{ padding: '6px 10px', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: '6px', color: 'var(--color-text-base)', fontSize: '11px', outline: 'none', cursor: 'pointer' }}>
                                <option value="all">All Tests</option>
                                {tests.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
                            </select>
                            <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', padding: '0 8px', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: '6px' }}>
                                {filteredClashes.length} results
                            </div>
                        </div>

                        {/* Table */}
                        <div style={{ background: 'var(--color-bg-elevated)', borderRadius: '10px', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
                            {/* Table Header */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px 90px 90px 80px', gap: '8px', padding: '8px 14px', borderBottom: '1px solid var(--color-border)', background: 'var(--color-bg-base)' }}>
                                {[['name', 'Name'], ['testName', 'Test'], ['status', 'Status'], ['distance', 'Distance (m)'], [null, 'View']].map(([field, label]) => (
                                    <div key={label}
                                        onClick={() => field && toggleSort(field)}
                                        style={{ fontSize: '10px', fontWeight: 700, color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '4px', cursor: field ? 'pointer' : 'default', userSelect: 'none' }}>
                                        {label}
                                        {field && sortField === field && (sortDir === 'asc' ? <ChevronUp size={10} /> : <ChevronDown size={10} />)}
                                    </div>
                                ))}
                            </div>

                            {/* Rows */}
                            <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
                                {filteredClashes.length === 0 ? (
                                    <div style={{ padding: '32px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '12px' }}>No clashes match your filters.</div>
                                ) : (
                                    filteredClashes.map((clash) => (
                                        <motion.div
                                            key={clash.id}
                                            whileHover={{ background: 'var(--color-bg-press)' }}
                                            style={{
                                                display: 'grid', gridTemplateColumns: '1fr 120px 90px 90px 80px',
                                                gap: '8px', padding: '8px 14px',
                                                borderBottom: '1px solid var(--color-border)',
                                                background: selectedClash === clash.id ? 'rgba(96,165,250,0.06)' : 'transparent',
                                                transition: 'background 0.1s',
                                                cursor: 'pointer',
                                            }}
                                            onClick={() => handleIsolateClash(clash)}
                                        >
                                            <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-base)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={clash.name}>
                                                {clash.name}
                                            </div>
                                            <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={clash.testName}>
                                                {clash.testName}
                                            </div>
                                            <div><StatusBadge status={clash.status} /></div>
                                            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{clash.distance}</div>
                                            <div>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleIsolateClash(clash); }}
                                                    style={{ padding: '3px 8px', background: 'rgba(96,165,250,0.1)', border: '1px solid rgba(96,165,250,0.2)', borderRadius: '4px', color: '#60a5fa', fontSize: '10px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
                                                >
                                                    <Eye size={10} /> View
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ClashInspector;
