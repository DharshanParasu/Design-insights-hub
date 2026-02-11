import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, AlertCircle, CheckCircle2, XCircle, Info, ChevronDown, ChevronUp, Download, Eye, Layout, List, RotateCcw } from 'lucide-react';
import analyticsService from '../../services/analyticsService';

const ModelChecker = ({ id, config, viewer, projectData, updateComponentConfig }) => {
    const [auditResults, setAuditResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [expandedRule, setExpandedRule] = useState(null);

    const rules = projectData?.validationRules || [];

    useEffect(() => {
        if (!viewer || !viewer.model || rules.length === 0) {
            setAuditResults(null);
            return;
        }

        const runAudit = async () => {
            setLoading(true);
            setError(null);
            try {
                const results = await analyticsService.runModelAudit(viewer, rules);
                setAuditResults(results);
            } catch (err) {
                console.error("[ModelChecker] Audit failed:", err);
                setError("Failed to complete audit.");
            } finally {
                setLoading(false);
            }
        };

        runAudit();
    }, [viewer, rules]);

    // Aggregate Audit Metrics
    const aggregateMetrics = useMemo(() => {
        if (!auditResults || !auditResults.results) return null;

        const allFailingIdsSet = new Set();
        const allApplicableIdsSet = new Set();

        auditResults.results.forEach(rule => {
            if (rule.failingDbIds) {
                rule.failingDbIds.forEach(id => {
                    allFailingIdsSet.add(id);
                    allApplicableIdsSet.add(id);
                });
            }
            if (rule.passingDbIds) {
                rule.passingDbIds.forEach(id => allApplicableIdsSet.add(id));
            }
        });

        const failedArray = Array.from(allFailingIdsSet);
        const applicableArray = Array.from(allApplicableIdsSet);
        const allDbIds = auditResults.allDbIds || [];

        // Element is passed if it's applicable to AT LEAST one rule AND failed ZERO rules
        // elements that are ignored by ALL rules are in the 'ignored' set
        const ignoredArray = allDbIds.filter(id => !allApplicableIdsSet.has(id));
        const passingArray = applicableArray.filter(id => !allFailingIdsSet.has(id));

        return {
            total: allDbIds.length,
            passed: passingArray.length,
            failed: failedArray.length,
            ignored: ignoredArray.length,
            failingIds: failedArray,
            passingIds: passingArray,
            ignoredIds: ignoredArray
        };
    }, [auditResults]);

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
    };

    const handleResetView = () => {
        if (!viewer) return;
        viewer.clearThemingColors();
        viewer.isolate(0);
        viewer.showAll();
        viewer.setViewFromFile();
    };

    // Small SVG Donut Component (Enhanced for both List and Tile)
    const DonutChart = ({ percent, size = 32, strokeWidth = 3, showSegments = false, results = null }) => {
        const radius = (size - strokeWidth) / 2;
        const circumference = 2 * Math.PI * radius;

        if (showSegments && results) {
            const { pass = 0, fail = 0 } = results;
            const total = pass + fail;
            const passPercent = total > 0 ? (pass / total) * 100 : 0;
            const failPercent = total > 0 ? (fail / total) * 100 : 0;

            const passOffset = circumference - (passPercent / 100) * circumference;
            const failOffset = circumference - (failPercent / 100) * circumference;

            return (
                <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
                        <circle cx={size / 2} cy={size / 2} r={radius} fill="transparent" stroke="rgba(255, 255, 255, 0.05)" strokeWidth={strokeWidth} />
                        {/* Red Segment (Failing) */}
                        <circle
                            cx={size / 2} cy={size / 2} r={radius} fill="transparent"
                            stroke="#ef4444" strokeWidth={strokeWidth}
                            strokeDasharray={circumference}
                            strokeDashoffset={0}
                            strokeLinecap="round"
                        />
                        {/* Green Segment (Passing) - Sits on top */}
                        <circle
                            cx={size / 2} cy={size / 2} r={radius} fill="transparent"
                            stroke="#10b881" strokeWidth={strokeWidth}
                            strokeDasharray={circumference}
                            strokeDashoffset={passOffset}
                            strokeLinecap="round"
                            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                        />
                    </svg>
                    <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <div style={{ fontSize: size > 60 ? '16px' : '8px', fontWeight: '800', color: 'var(--color-text-base)' }}>
                            {Math.round(passPercent)}%
                        </div>
                        {size > 60 && <div style={{ fontSize: '9px', opacity: 0.5, textTransform: 'uppercase' }}>Passed</div>}
                    </div>
                </div>
            );
        }

        const offset = circumference - (percent / 100) * circumference;
        return (
            <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
                    <circle cx={size / 2} cy={size / 2} r={radius} fill="transparent" stroke="rgba(255, 255, 255, 0.05)" strokeWidth={strokeWidth} />
                    <circle
                        cx={size / 2} cy={size / 2} r={radius} fill="transparent"
                        stroke={percent === 100 ? '#10b881' : percent > 50 ? '#f59e0b' : '#ef4444'}
                        strokeWidth={strokeWidth}
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                    />
                </svg>
                <div style={{ position: 'absolute', fontSize: '8px', fontWeight: 'bold', color: 'var(--color-text-base)' }}>
                    {Math.round(percent)}%
                </div>
            </div>
        );
    };

    const RuleTile = ({ result, onInspect }) => {
        return (
            <motion.div
                whileHover={{ y: -4, borderColor: 'var(--color-primary)' }}
                onClick={onInspect}
                style={{
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '12px',
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                    position: 'relative',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    transition: 'all 0.2s',
                    cursor: 'pointer'
                }}
            >
                <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '10px',
                        fontWeight: '800',
                        background: result.passRate > 80 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        color: result.passRate > 80 ? '#10b881' : '#ef4444',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em'
                    }}>
                        {result.passRate > 80 ? 'Health OK' : 'Issues Found'}
                    </div>
                    <button
                        onClick={(e) => { e.stopPropagation(); onInspect(); }}
                        className="p-1.5 rounded-full hover:bg-white/10 transition-colors"
                        title="Inspect Full Rule"
                    >
                        <Eye size={14} className="text-blue-400" />
                    </button>
                </div>

                <div style={{ position: 'relative' }}>
                    <DonutChart size={110} strokeWidth={10} showSegments={true} results={result} />
                </div>

                <div style={{ textAlign: 'center', width: '100%' }}>
                    <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--color-text-base)', marginBottom: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {result.property}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--color-text-muted)', opacity: 0.7 }}>
                        {result.operator === 'exists' ? 'Check Presence' : `Regex: ${result.value}`}
                    </div>
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                    width: '100%',
                    marginTop: '4px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--color-border)'
                }}>
                    <motion.div
                        whileHover={{ background: 'rgba(16, 185, 129, 0.05)' }}
                        onClick={(e) => { e.stopPropagation(); handleHighlightFailing([], result.passingDbIds, []); }}
                        style={{
                            textAlign: 'center',
                            padding: '8px 4px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            border: '1px solid transparent',
                            transition: 'all 0.2s'
                        }}
                    >
                        <div style={{ fontSize: '16px', fontWeight: '800', color: '#10b881' }}>{result.pass}</div>
                        <div style={{ fontSize: '9px', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 'bold' }}>Pass</div>
                    </motion.div>

                    <motion.div
                        whileHover={{ background: 'rgba(239, 68, 68, 0.05)' }}
                        onClick={(e) => { e.stopPropagation(); handleHighlightFailing(result.failingDbIds, [], []); }}
                        style={{
                            textAlign: 'center',
                            padding: '8px 4px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            border: '1px solid transparent',
                            transition: 'all 0.2s'
                        }}
                    >
                        <div style={{ fontSize: '16px', fontWeight: '800', color: '#ef4444' }}>{result.fail}</div>
                        <div style={{ fontSize: '9px', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 'bold' }}>Fail</div>
                    </motion.div>
                </div>
            </motion.div>
        );
    };

    if (rules.length === 0) {
        return (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--color-bg-elevated)', borderRadius: '8px', border: '1px dashed var(--color-border)', color: 'var(--color-text-muted)', padding: '20px', textAlign: 'center' }}>
                <ShieldCheck className="w-12 h-12 mb-3 opacity-20" />
                <div style={{ fontSize: '14px', fontWeight: '600', marginBottom: '4px' }}>Model Checker Ready</div>
                <div style={{ fontSize: '12px', opacity: 0.7 }}>Define validation rules in "Manage Sources" to start the audit.</div>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-text-muted)' }}>
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                    style={{ marginBottom: '12px' }}
                >
                    <ShieldCheck className="w-8 h-8 text-blue-400" />
                </motion.div>
                <div style={{ fontSize: '13px' }}>Analyzing Model Health...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--color-error)' }}>
                <AlertCircle className="w-8 h-8 mb-2" />
                <div style={{ fontSize: '13px' }}>{error}</div>
            </div>
        );
    }

    if (!auditResults) return null;

    const displayMode = config?.displayMode || 'list';

    return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--color-bg-base)', borderRadius: '8px', overflow: 'hidden' }}>
            {/* Header Dashboard Style */}
            <div style={{ padding: '16px', background: 'var(--color-bg-elevated)', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '10px',
                        background: auditResults.overallScore > 80 ? 'rgba(16, 185, 129, 0.1)' : auditResults.overallScore > 50 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        fontWeight: '700',
                        color: auditResults.overallScore > 80 ? '#10b881' : auditResults.overallScore > 50 ? '#f59e0b' : '#ef4444',
                        border: '1px solid currentColor'
                    }}>
                        {auditResults.overallScore}%
                    </div>
                    <div>
                        <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--color-text-base)' }}>Model Quality Index</div>
                        <div style={{ fontSize: '11px', color: 'var(--color-text-muted)' }}>Tested {auditResults.totalElements} elements</div>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => updateComponentConfig(id, { displayMode: displayMode === 'list' ? 'tile' : 'list' })} className="btn-icon" title={`Switch to ${displayMode === 'list' ? 'Tile' : 'List'} View`}>
                        {displayMode === 'list' ? <Layout size={16} /> : <List size={16} />}
                    </button>
                    <button onClick={handleResetView} className="btn-icon" title="Reset Viewer">
                        <RotateCcw size={16} />
                    </button>
                </div>
            </div>

            {/* Aggregate KPIs */}
            {aggregateMetrics && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', padding: '10px', background: 'rgba(0,0,0,0.1)', borderBottom: '1px solid var(--color-border)' }}>
                    <div
                        style={{ background: 'var(--color-bg-elevated)', padding: '8px', borderRadius: '6px', border: '1px solid var(--color-border)', cursor: 'pointer' }}
                        onClick={handleResetView}
                    >
                        <div style={{ fontSize: '8px', textTransform: 'uppercase', color: 'var(--color-text-muted)', fontWeight: 'bold' }}>Total</div>
                        <div style={{ fontSize: '14px', fontWeight: '800' }}>{aggregateMetrics.total}</div>
                    </div>
                    <div
                        style={{ background: 'var(--color-bg-elevated)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.2)', cursor: 'pointer' }}
                        onClick={() => handleHighlightFailing([], aggregateMetrics.passingIds, [])}
                    >
                        <div style={{ fontSize: '8px', textTransform: 'uppercase', color: '#10b881', fontWeight: 'bold' }}>Passing</div>
                        <div style={{ fontSize: '14px', fontWeight: '800', color: '#10b881' }}>{aggregateMetrics.passed}</div>
                    </div>
                    <div
                        style={{ background: 'var(--color-bg-elevated)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(239, 68, 68, 0.2)', cursor: 'pointer' }}
                        onClick={() => handleHighlightFailing(aggregateMetrics.failingIds, [], [])}
                    >
                        <div style={{ fontSize: '8px', textTransform: 'uppercase', color: '#ef4444', fontWeight: 'bold' }}>Failed</div>
                        <div style={{ fontSize: '14px', fontWeight: '800', color: '#ef4444' }}>{aggregateMetrics.failed}</div>
                    </div>
                    <div
                        style={{ background: 'var(--color-bg-elevated)', padding: '8px', borderRadius: '6px', border: '1px solid rgba(156, 163, 175, 0.2)', cursor: 'pointer' }}
                        onClick={() => handleHighlightFailing([], [], aggregateMetrics.ignoredIds)}
                    >
                        <div style={{ fontSize: '8px', textTransform: 'uppercase', color: '#9ca3af', fontWeight: 'bold' }}>Excluded</div>
                        <div style={{ fontSize: '14px', fontWeight: '800', color: '#9ca3af' }}>{aggregateMetrics.ignored}</div>
                    </div>
                </div>
            )}

            {/* Content View */}
            {displayMode === 'tile' ? (
                <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '16px', background: 'rgba(0,0,0,0.05)' }}>
                    {auditResults.results.map(result => (
                        <RuleTile
                            key={result.id}
                            result={result}
                            onInspect={() => handleHighlightFailing(result.failingDbIds, result.passingDbIds, result.ignoredDbIds)}
                        />
                    ))}
                </div>
            ) : (
                <div style={{ flex: 1, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {auditResults.results.map((result) => (
                        <div key={result.id} style={{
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
                                        {result.ignored > 0 && <span>• {result.ignored} excluded</span>}
                                    </div>
                                </div>

                                <div style={{ textAlign: 'right', minWidth: '40px' }}>
                                    <DonutChart percent={result.passRate} />
                                </div>

                                {expandedRule === result.id ? <ChevronUp size={14} className="text-muted" /> : <ChevronDown size={14} className="text-muted" />}
                            </div>

                            <AnimatePresence>
                                {expandedRule === result.id && (
                                    <motion.div
                                        initial={{ height: 0 }}
                                        animate={{ height: 'auto' }}
                                        exit={{ height: 0 }}
                                        style={{ overflow: 'hidden' }}
                                    >
                                        <div style={{ padding: '12px', borderTop: '1px solid var(--color-border)', background: 'rgba(0,0,0,0.2)', fontSize: '11px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                                <span style={{ color: 'var(--color-text-muted)', fontSize: '10px', maxWidth: '60%' }}>Click below to visualize compliance status for this specific rule in the viewer.</span>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleHighlightFailing(result.failingDbIds, result.passingDbIds, result.ignoredDbIds); }}
                                                    className="px-3 py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-[10px] font-bold flex items-center gap-2 transition-all border border-blue-500/20"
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
                                                        <div style={{ color: '#9ca3af', fontSize: '14px', fontWeight: '700' }}>{result.ignored}</div>
                                                    </div>
                                                </div>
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
    );
};

export default ModelChecker;
