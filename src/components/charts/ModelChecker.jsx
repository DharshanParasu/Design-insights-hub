import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, AlertCircle, CheckCircle2, XCircle, Info, ChevronDown, ChevronUp, ChevronRight, Download, Eye, Layout, LayoutGrid, List, RotateCcw, ArrowLeft, Layers } from 'lucide-react';
import analyticsService from '../../services/analyticsService';
import governanceService from '../../services/governanceService';

const ModelChecker = ({ id, config, viewer, projectData, updateComponentConfig, onThematicColorChange }) => {
    const [auditResults, setAuditResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [expandedRule, setExpandedRule] = useState(null);
    const [selectedSetId, setSelectedSetId] = useState(null); // Drill-down state

    const [projectGovRules, setProjectGovRules] = useState([]);

    useEffect(() => {
        if (projectData?.projectId) {
            governanceService.getProjectGovernance(projectData.projectId).then(gov => {
                if (gov?.ruleSets?.length > 0) {
                    setProjectGovRules(gov.ruleSets);
                }
            }).catch(e => console.warn(e));
        }
    }, [projectData?.projectId]);

    // Prefer Dashboard-level Rule Sets, fallback to Project Governance Rule Sets, fallback to legacy Rules
    const checksInput = projectData?.modelChecks?.length > 0 
        ? projectData.modelChecks 
        : (projectGovRules.length > 0 ? projectGovRules : (projectData?.validationRules || []));

    useEffect(() => {
        if (!viewer || !viewer.model || checksInput.length === 0) {
            setAuditResults(null);
            return;
        }

        const runAudit = async () => {
            setLoading(true);
            setError(null);
            try {
                const results = await analyticsService.runModelAudit(viewer, checksInput);
                setAuditResults(results);
            } catch (err) {
                console.error("[ModelChecker] Audit failed:", err);
                setError("Failed to complete audit.");
            } finally {
                setLoading(false);
            }
        };

        runAudit();
    }, [viewer, checksInput]);

    // Aggregate Metrics (Global or Per-Set)
    const activeData = useMemo(() => {
        if (!auditResults) return null;

        // If a set is selected, return that set's data
        if (selectedSetId) {
            const set = auditResults.sets.find(s => s.id === selectedSetId);
            if (!set) return null;

            // Recalculate aggregate stats for this set
            const ruleFailing = new Set();
            const rulePassing = new Set();
            set.rules.forEach(r => {
                r.failingDbIds.forEach(id => ruleFailing.add(id));
                r.passingDbIds.forEach(id => rulePassing.add(id));
            });
            const failedArray = Array.from(ruleFailing);
            const passingArray = Array.from(rulePassing);

            // Ignored in a set context is harder to define strictly without global context, 
            // but we can approximation based on set scope if we tracked it, 
            // for now, let's just use what we have.
            // Actually, `runModelAudit` returns `totalChecked` for the set.

            return {
                type: 'set',
                data: set,
                metrics: {
                    total: set.totalChecked,
                    passed: passingArray.length, // unique elements passed at least one rule? Or strictly passed aggregation?
                    // Let's use the explicit set score as the primary metric
                    score: set.score,
                    // For visualization, we might want unions. 
                    // But simpler: just show the list of rules.
                }
            };
        }

        // Global Overview
        return {
            type: 'overview',
            metrics: {
                score: auditResults.overallScore,
                totalElements: auditResults.totalElements,
                setCount: auditResults.sets.length
            }
        };
    }, [auditResults, selectedSetId]);

    const handleHighlightFailing = (failingDbIds, passingDbIds, ignoredDbIds) => {
        if (!viewer) return;

        viewer.clearThemingColors();

        // Red for Failing
        if (failingDbIds && failingDbIds.length > 0) {
            const red = new window.THREE.Vector4(1, 0.2, 0.2, 0.8);
            failingDbIds.forEach(id => viewer.setThemingColor(id, red));
        }

        // Green for Passing
        if (passingDbIds && passingDbIds.length > 0) {
            const green = new window.THREE.Vector4(0.2, 1, 0.2, 0.5);
            passingDbIds.forEach(id => viewer.setThemingColor(id, green));
        }

        // Gray for Ignored
        if (ignoredDbIds && ignoredDbIds.length > 0) {
            const gray = new window.THREE.Vector4(0.5, 0.5, 0.5, 0.3);
            ignoredDbIds.forEach(id => viewer.setThemingColor(id, gray));
        }

        const allTargetIds = [...(failingDbIds || []), ...(passingDbIds || []), ...(ignoredDbIds || [])];
        if (allTargetIds.length > 0) {
            viewer.isolate(allTargetIds);
            viewer.fitToView(allTargetIds);
        }

        // Notify parent of thematic colors for Revit Bridge sync
        if (onThematicColorChange) {
            const auditColors = {};
            if (failingDbIds?.length > 0) auditColors['#ef4444'] = failingDbIds;
            if (passingDbIds?.length > 0) auditColors['#10b981'] = passingDbIds;
            if (ignoredDbIds?.length > 0) auditColors['#9ca3af'] = ignoredDbIds;

            // Pass the aggregation map and the same color map
            onThematicColorChange(auditColors, { '#ef4444': '#ef4444', '#10b981': '#10b981', '#9ca3af': '#9ca3af' });
        }
    };

    const handleResetView = () => {
        if (!viewer) return;
        viewer.clearThemingColors();
        viewer.isolate(0);
        viewer.showAll();
        viewer.setViewFromFile();

        // Clear thematic colors globally
        if (onThematicColorChange) {
            onThematicColorChange(null, null, true);
        }
    };

    // Small SVG Donut Component
    const DonutChart = ({ percent, size = 32, strokeWidth = 3, colorOverride = null }) => {
        const radius = (size - strokeWidth) / 2;
        const circumference = 2 * Math.PI * radius;
        const offset = circumference - (percent / 100) * circumference;

        const color = colorOverride || (percent === 100 ? '#10b881' : percent > 50 ? '#f59e0b' : '#ef4444');

        return (
            <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx={size / 2} cy={size / 2} r={radius} fill="transparent" stroke="rgba(255, 255, 255, 0.05)" strokeWidth={strokeWidth} />
                    <circle
                        cx={size / 2} cy={size / 2} r={radius} fill="transparent"
                        stroke={color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                    />
                </svg>
                <div style={{ position: 'absolute', fontSize: size > 40 ? '10px' : '8px', fontWeight: 'bold', color: 'var(--color-text-base)' }}>
                    {Math.round(percent)}%
                </div>
            </div>
        );
    };

    // Tile for a Rule Set
    const SetTile = ({ set, onClick }) => (
        <motion.div
            whileHover={{ y: -4, borderColor: 'var(--color-primary)' }}
            onClick={onClick}
            style={{
                background: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                direction: 'column',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '12px',
                position: 'relative',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                transition: 'all 0.2s',
                cursor: 'pointer'
            }}
        >
            <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
                <Layers size={14} className="text-muted" opacity={0.5} />
            </div>

            <DonutChart percent={set.score} size={110} strokeWidth={10} />

            <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--color-text-base)', marginBottom: '4px' }}>{set.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>{set.rules?.length || 0} Rules</div>
            </div>

            <div style={{
                marginTop: 'auto',
                width: '100%',
                paddingTop: '10px',
                borderTop: '1px solid var(--color-border)',
                fontSize: '10px',
                color: 'var(--color-text-muted)',
                textAlign: 'center'
            }}>
                {set.description || 'No description provided'}
            </div>
        </motion.div>
    );

    // Tile for a Rule
    const RuleTile = ({ result }) => (
        <motion.div
            whileHover={{ y: -4, borderColor: 'var(--color-primary)' }}
            style={{
                background: 'var(--color-bg-elevated)',
                border: '1px solid var(--color-border)',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                position: 'relative',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                transition: 'all 0.2s',
            }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--color-text-base)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }} title={result.property}>
                    {result.property}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                        onClick={(e) => { e.stopPropagation(); handleHighlightFailing(result.failingDbIds, result.passingDbIds, result.ignoredDbIds); }}
                        className="p-1 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-blue-500 transition-colors"
                        title="Inspect All"
                    >
                        <Eye size={16} />
                    </button>
                    {result.pass === (result.pass + result.fail) ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : result.passRate > 70 ? (
                        <Info className="w-5 h-5 text-blue-400" />
                    ) : (
                        <XCircle className="w-5 h-5 text-red-500" />
                    )}
                </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
                <DonutChart percent={result.passRate} size={90} strokeWidth={8} />
            </div>

            <div style={{ fontSize: '11px', color: 'var(--color-text-muted)', textAlign: 'center' }}>
                {result.operator === 'exists' ? 'Check Existence' : `Regex: ${result.value}`}
            </div>

            <div style={{ display: 'flex', gap: '4px', marginTop: 'auto', paddingTop: '12px', borderTop: '1px solid var(--color-border)' }}>
                <button
                    onClick={() => handleHighlightFailing(result.failingDbIds, [], [])}
                    className="btn-xs"
                    style={{ flex: 1, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.2)', fontSize: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '4px' }}
                    title="Isolate Failed"
                >
                    <span style={{ fontWeight: '700' }}>{result.fail}</span>
                    <span>Fail</span>
                </button>
                <button
                    onClick={() => handleHighlightFailing([], result.passingDbIds, [])}
                    className="btn-xs"
                    style={{ flex: 1, background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', border: '1px solid rgba(16, 185, 129, 0.2)', fontSize: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '4px' }}
                    title="Isolate Passed"
                >
                    <span style={{ fontWeight: '700' }}>{result.pass}</span>
                    <span>Pass</span>
                </button>
                <button
                    onClick={() => handleHighlightFailing([], [], result.ignoredDbIds)}
                    className="btn-xs"
                    style={{ flex: 1, background: 'rgba(156, 163, 175, 0.1)', color: '#9ca3af', border: '1px solid rgba(156, 163, 175, 0.2)', fontSize: '10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '4px' }}
                    title="Isolate Excluded"
                >
                    <span style={{ fontWeight: '700' }}>{result.ignoredDbIds?.length || 0}</span>
                    <span>Excluded</span>
                </button>

            </div>
        </motion.div>
    );

    // List Item for a Rule
    const RuleItem = ({ result }) => (
        <div style={{
            background: 'var(--color-bg-elevated)',
            border: '1px solid var(--color-border)',
            borderRadius: '6px',
            overflow: 'hidden'
        }}>
            <div
                onClick={() => setExpandedRule(expandedRule === result.id ? null : result.id)}
                style={{ padding: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px' }}
            >
                {result.pass === (result.pass + result.fail) ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                ) : result.passRate > 70 ? (
                    <Info className="w-5 h-5 text-blue-400" />
                ) : (
                    <XCircle className="w-5 h-5 text-red-500" />
                )}

                <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', fontWeight: '600', color: 'var(--color-text-base)' }}>{result.property}</div>
                    <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', display: 'flex', gap: '8px' }}>
                        <span>{result.operator === 'exists' ? 'Existence' : `Regex: ${result.value}`}</span>
                        <span>•</span>
                        <span>{result.fail} failed</span>
                    </div>
                </div>

                <div style={{ textAlign: 'right', minWidth: '40px' }}>
                    <DonutChart percent={result.passRate} />
                </div>

                {expandedRule === result.id ? <ChevronUp size={14} className="text-muted" /> : <ChevronRight size={14} className="text-muted" />}
            </div>

            <AnimatePresence>
                {expandedRule === result.id && (
                    <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        style={{ overflow: 'hidden' }}
                    >
                        <div style={{ padding: '12px', borderTop: '1px solid var(--color-border)', background: 'var(--color-bg-base)', fontSize: '11px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                <span style={{ color: 'var(--color-text-muted)', fontSize: '10px', maxWidth: '60%' }}>Click below to visualize compliance status for this specific rule in the viewer.</span>
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleHighlightFailing(result.failingDbIds, result.passingDbIds, result.ignoredDbIds); }}
                                    className="px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-[10px] font-bold flex items-center gap:2 transition-all border border-blue-500/20"
                                >
                                    <Eye size={12} /> INSPECT STATUS
                                </button>
                            </div>

                            <div style={{ background: 'var(--color-bg-base)', borderRadius: '4px', border: '1px solid var(--color-border)', padding: '10px' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                                    <div
                                        style={{ cursor: 'pointer' }}
                                        onClick={(e) => { e.stopPropagation(); handleHighlightFailing([], result.passingDbIds, []); }}
                                    >
                                        <div style={{ color: '#10b881', fontSize: '9px', textTransform: 'uppercase', marginBottom: '2px' }}>Passed</div>
                                        <div style={{ color: '#10b881', fontSize: '14px', fontWeight: '700' }}>{result.pass}</div>
                                    </div>
                                    <div
                                        style={{ cursor: 'pointer' }}
                                        onClick={(e) => { e.stopPropagation(); handleHighlightFailing(result.failingDbIds, [], []); }}
                                    >
                                        <div style={{ color: '#ef4444', fontSize: '9px', textTransform: 'uppercase', marginBottom: '2px' }}>Failed</div>
                                        <div style={{ color: '#ef4444', fontSize: '14px', fontWeight: '700' }}>{result.fail}</div>
                                    </div>
                                    <div
                                        style={{ cursor: 'pointer' }}
                                        onClick={(e) => { e.stopPropagation(); handleHighlightFailing([], [], result.ignoredDbIds); }}
                                    >
                                        <div style={{ color: '#9ca3af', fontSize: '9px', textTransform: 'uppercase', marginBottom: '2px' }}>Excluded</div>
                                        <div style={{ color: '#9ca3af', fontSize: '14px', fontWeight: '700' }}>
                                            {result.ignoredDbIds?.length || '-'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );

    const [displayMode, setDisplayMode] = useState(config?.displayMode || 'tile'); // 'tile' or 'list'

    if (error) {
        return (
            <div style={{ padding: '20px', color: '#ef4444', textAlign: 'center' }}>
                <AlertCircle size={24} style={{ marginBottom: '8px' }} />
                <div>Error running model check: {error}</div>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-text-subdued)' }}>
                <div className="spinner" style={{ margin: '0 auto 16px' }}></div>
                <div>Running Model Audit...</div>
            </div>
        );
    }

    // Empty state
    if (!auditResults || !auditResults.sets || auditResults.sets.length === 0) {
        return (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-text-subdued)' }}>
                <ShieldCheck size={48} style={{ marginBottom: '16px', opacity: 0.2 }} />
                <div>No validation rules defined or audit not run.</div>
                <div style={{ fontSize: '12px', marginTop: '8px' }}>Configure rules in the Checker configuration panel.</div>
            </div>
        );
    }

    return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: '#ffffff', borderRadius: '8px', overflow: 'hidden' }}>
            {/* Header */}
            <div style={{
                padding: '16px',
                borderBottom: '1px solid var(--color-border)',
                background: 'var(--color-bg-elevated)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {selectedSetId ? (
                        <button
                            onClick={() => setSelectedSetId(null)}
                            className="btn-icon"
                            style={{ marginRight: '8px' }}
                        >
                            <ArrowLeft size={16} />
                        </button>
                    ) : (
                        <ShieldCheck size={20} className="text-emerald-500" />
                    )}
                    <div>
                        <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: 'var(--color-text-base)' }}>
                            {selectedSetId ? activeData.data?.name : 'Model Health Overview'}
                        </h3>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-subdued)', display: 'flex', gap: '8px' }}>
                            {selectedSetId ? (
                                <span>{activeData.data.rules?.length || 0} Rules Checked</span>
                            ) : (
                                <span>{auditResults.sets.length} Rule Sets | Total Score: {Math.round(auditResults.overallScore || 0)}%</span>
                            )}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {/* Toggle Display Mode (Visible in both Overview and Detail) */}
                    <div style={{ display: 'flex', background: 'var(--color-bg-base)', padding: '2px', borderRadius: '4px', border: '1px solid var(--color-border)' }}>
                        <button
                            onClick={() => setDisplayMode('tile')}
                            className={`btn-icon ${displayMode === 'tile' ? 'active' : ''}`}
                            style={{ padding: '4px', background: displayMode === 'tile' ? 'var(--color-bg-highlight)' : 'transparent', borderRadius: '3px' }}
                            title="Tile View"
                        >
                            <LayoutGrid size={14} />
                        </button>
                        <button
                            onClick={() => setDisplayMode('list')}
                            className={`btn-icon ${displayMode === 'list' ? 'active' : ''}`}
                            style={{ padding: '4px', background: displayMode === 'list' ? 'var(--color-bg-highlight)' : 'transparent', borderRadius: '3px' }}
                            title="List View"
                        >
                            <List size={14} />
                        </button>
                    </div>

                    <div style={{ width: '40px', height: '40px' }}>
                        <DonutChart
                            percent={selectedSetId ? (activeData.data?.score || 0) : (auditResults.overallScore || 0)}
                            color={
                                (selectedSetId ? (activeData.data?.score || 0) : (auditResults.overallScore || 0)) >= 90 ? '#4ade80' :
                                    (selectedSetId ? (activeData.data?.score || 0) : (auditResults.overallScore || 0)) >= 70 ? '#f59e0b' : '#ef4444'
                            }
                            size={40}
                            strokeWidth={4}
                        />
                    </div>

                    <button onClick={handleResetView} className="btn-icon" title="Reset Viewer" style={{ marginLeft: '8px' }}>
                        <RotateCcw size={16} />
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: 'var(--color-bg-base)' }}>
                {selectedSetId ? (
                    // Detail View: rules in set
                    displayMode === 'tile' ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
                            {activeData.data.rules.map(rule => (
                                <RuleTile key={rule.id} result={rule} />
                            ))}
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {activeData.data.rules.map(rule => (
                                <RuleItem key={rule.id} result={rule} />
                            ))}
                        </div>
                    )
                ) : (
                    // Overview View: Grid or List of Rule Sets
                    displayMode === 'tile' ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px' }}>
                            {auditResults.sets.map(set => (
                                <SetTile key={set.id} set={set} onClick={() => setSelectedSetId(set.id)} />
                            ))}
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {auditResults.sets.map(set => (
                                <motion.div
                                    key={set.id}
                                    whileHover={{ x: 4, borderColor: 'var(--color-primary)' }}
                                    onClick={() => setSelectedSetId(set.id)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        padding: '12px',
                                        background: 'var(--color-bg-elevated)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: '6px',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <DonutChart percent={set.score} size={32} strokeWidth={4} />
                                        <div>
                                            <div style={{ fontSize: '13px', fontWeight: '600' }}>{set.name}</div>
                                            <div style={{ fontSize: '11px', color: 'var(--color-text-subdued)' }}>
                                                {set.rules?.length || 0} rules
                                            </div>
                                        </div>
                                    </div>
                                    <ChevronRight size={16} style={{ opacity: 0.5 }} />
                                </motion.div>
                            ))}
                        </div>
                    )
                )}
            </div>

            {/* Legend / Footer */}
            <div style={{ padding: '8px 16px', background: 'var(--color-bg-base)', borderTop: '1px solid var(--color-border)', fontSize: '11px', color: 'var(--color-text-subdued)', display: 'flex', gap: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#4ade80' }}></div> Passing</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ef4444' }}></div> Failing</div>
                <div style={{ marginLeft: 'auto' }}>
                    {selectedSetId ? 'Click inspect to visualize' : 'Click a set for details'}
                </div>
            </div>
        </div>
    );
};

export default ModelChecker;
