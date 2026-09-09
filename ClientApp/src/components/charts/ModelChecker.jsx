import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, AlertCircle, CheckCircle2, XCircle, Info, ChevronDown, ChevronUp, ChevronRight, Download, Eye, Layout, LayoutGrid, List, RotateCcw, ArrowLeft, Layers, Sliders, Calculator, Check, X } from 'lucide-react';
import analyticsService from '../../services/analyticsService';
import governanceService from '../../services/governanceService';
import { formatRuleValue, getOperatorMeta } from '../../utils/ruleEvaluator.js';

/**
 * Interactive Weightage & Mathematical Calculation Breakdown Modal
 */
const WeightageModal = ({ isOpen, onClose, auditResults, onSaveWeights }) => {
    if (!isOpen || !auditResults?.sets) return null;

    const [weights, setWeights] = useState(() => {
        const init = {};
        auditResults.sets.forEach(s => {
            init[s.id] = s.weight !== undefined ? Number(s.weight) : 1.0;
        });
        return init;
    });

    const [activePreset, setActivePreset] = useState('custom');

    // Recalculate audit results preview dynamically as user modifies weights
    const previewAudit = useMemo(() => {
        return analyticsService.recalculateWeightedAudit(auditResults, weights);
    }, [auditResults, weights]);

    const handleWeightChange = (setId, val) => {
        const num = Math.max(0, Math.min(10, parseFloat(val) || 0));
        setWeights(prev => ({ ...prev, [setId]: num }));
        setActivePreset('custom');
    };

    const applyPreset = (presetKey) => {
        setActivePreset(presetKey);
        const newW = {};
        if (presetKey === 'equal') {
            auditResults.sets.forEach(s => { newW[s.id] = 1.0; });
        } else if (presetKey === 'severity') {
            auditResults.sets.forEach(s => {
                const errors = (s.rules || []).filter(r => r.severity === 'Error').length;
                const warnings = (s.rules || []).filter(r => r.severity === 'Warning').length;
                newW[s.id] = errors > 0 ? 3.0 : (warnings > 0 ? 1.5 : 1.0);
            });
        } else if (presetKey === 'volume') {
            const maxElem = Math.max(1, ...auditResults.sets.map(s => s.totalChecked || 1));
            auditResults.sets.forEach(s => {
                const ratio = (s.totalChecked || 1) / maxElem;
                newW[s.id] = Math.max(1, Math.round(ratio * 5 * 2) / 2);
            });
        } else if (presetKey === 'risk') {
            auditResults.sets.forEach(s => {
                const name = (s.name || '').toLowerCase();
                if (name.includes('fire') || name.includes('safety') || name.includes('struct') || name.includes('egress')) {
                    newW[s.id] = 5.0;
                } else if (name.includes('lod') || name.includes('bep') || name.includes('clearance')) {
                    newW[s.id] = 3.0;
                } else {
                    newW[s.id] = 1.0;
                }
            });
        }
        setWeights(newW);
    };

    const handleSave = () => {
        onSaveWeights(weights);
        onClose();
    };

    const diff = (previewAudit.overallScore || 0) - (auditResults.overallScore || 0);

    const activeSets = previewAudit.sets.filter(s => (weights[s.id] ?? 1) > 0);
    const sumProducts = activeSets.reduce((acc, s) => acc + (s.score * (weights[s.id] ?? 1)), 0);
    const sumWeights = activeSets.reduce((acc, s) => acc + (weights[s.id] ?? 1), 0);

    return (
        <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            backdropFilter: 'blur(6px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px'
        }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                style={{
                    background: 'var(--color-bg-elevated)',
                    border: '1px solid var(--color-border)',
                    borderRadius: '16px',
                    width: '100%',
                    maxWidth: '700px',
                    maxHeight: '90vh',
                    display: 'flex',
                    flexDirection: 'column',
                    boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
                    overflow: 'hidden'
                }}
            >
                {/* Header */}
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(204, 246, 85, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-primary)' }}>
                            <Sliders size={18} />
                        </div>
                        <div>
                            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: 'var(--color-text-base)' }}>
                                Overall Score Calculation & Weightage
                            </h3>
                            <p style={{ margin: 0, fontSize: '11px', color: 'var(--color-text-muted)' }}>
                                Alter component weights to customize compliance prioritization
                            </p>
                        </div>
                    </div>
                    <button onClick={onClose} className="btn-icon text-muted hover:text-base">
                        <X size={18} />
                    </button>
                </div>

                {/* Body */}
                <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {/* Live Metric Banner */}
                    <div style={{
                        background: 'var(--color-bg-base)',
                        border: '1px solid var(--color-border)',
                        borderRadius: '12px',
                        padding: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '16px',
                        flexWrap: 'wrap'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div>
                                <div style={{ fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--color-text-subdued)' }}>
                                    Recalculated Score
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                    <span style={{ fontSize: '28px', fontWeight: '900', color: previewAudit.overallScore >= 85 ? 'var(--color-primary)' : previewAudit.overallScore >= 70 ? '#f59e0b' : '#ef4444' }}>
                                        {previewAudit.overallScore}%
                                    </span>
                                    {diff !== 0 && (
                                        <span style={{
                                            fontSize: '11px',
                                            fontWeight: '700',
                                            padding: '2px 6px',
                                            borderRadius: '4px',
                                            background: diff > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                            color: diff > 0 ? '#10b981' : '#ef4444'
                                        }}>
                                            {diff > 0 ? `+${diff}%` : `${diff}%`}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div style={{ height: '32px', width: '1px', background: 'var(--color-border)' }} />
                            <div>
                                <div style={{ fontSize: '10px', color: 'var(--color-text-subdued)', fontWeight: '600' }}>Active Components</div>
                                <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--color-text-base)' }}>
                                    {activeSets.length} of {previewAudit.sets.length} Sets
                                </div>
                            </div>
                            <div>
                                <div style={{ fontSize: '10px', color: 'var(--color-text-subdued)', fontWeight: '600' }}>Total Weight</div>
                                <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--color-primary)' }}>
                                    {sumWeights}x
                                </div>
                            </div>
                        </div>

                        {/* Exact Formula with Real Dynamic Substitution */}
                        <div style={{
                            padding: '8px 12px',
                            borderRadius: '8px',
                            background: 'var(--color-bg-elevated)',
                            border: '1px solid var(--color-border)',
                            fontSize: '11px',
                            fontFamily: 'monospace',
                            color: 'var(--color-text-muted)',
                            maxWidth: '100%'
                        }}>
                            <div style={{ fontWeight: '700', color: 'var(--color-text-base)', marginBottom: '2px' }}>
                                ∑(Score × Weight) / ∑Weight
                            </div>
                            <div style={{ fontSize: '10px', color: 'var(--color-primary)' }}>
                                {sumWeights > 0 ? `${Math.round(sumProducts)} / ${sumWeights} = ${previewAudit.overallScore}%` : 'No active weights'}
                            </div>
                        </div>
                    </div>

                    {/* Presets Row */}
                    <div>
                        <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--color-text-subdued)', marginBottom: '8px' }}>
                            Weighting Strategy Presets
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                                type="button"
                                onClick={() => applyPreset('equal')}
                                className={`btn btn-sm ${activePreset === 'equal' ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ fontSize: '11px', padding: '4px 10px' }}
                            >
                                Equal (1x)
                            </button>
                            <button
                                type="button"
                                onClick={() => applyPreset('severity')}
                                className={`btn btn-sm ${activePreset === 'severity' ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ fontSize: '11px', padding: '4px 10px' }}
                                title="Sets with Errors get 3x, Warnings get 1.5x"
                            >
                                Severity-Weighted (3x / 1.5x)
                            </button>
                            <button
                                type="button"
                                onClick={() => applyPreset('risk')}
                                className={`btn btn-sm ${activePreset === 'risk' ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ fontSize: '11px', padding: '4px 10px' }}
                                title="Prioritizes Life Safety, Fire, and Structure (5x)"
                            >
                                Risk-Prioritized (5x / 3x / 1x)
                            </button>
                            <button
                                type="button"
                                onClick={() => applyPreset('volume')}
                                className={`btn btn-sm ${activePreset === 'volume' ? 'btn-primary' : 'btn-secondary'}`}
                                style={{ fontSize: '11px', padding: '4px 10px' }}
                                title="Weights proportional to element volume tested"
                            >
                                Element Volume
                            </button>
                        </div>
                    </div>

                    {/* Components List & Sliders */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--color-text-subdued)', display: 'flex', justifyContent: 'space-between' }}>
                            <span>Component Rule Sets</span>
                            <span>Weight & Contribution</span>
                        </div>

                        {previewAudit.sets.map(s => {
                            const w = weights[s.id] !== undefined ? weights[s.id] : (s.weight ?? 1.0);
                            const isExcluded = w === 0;
                            const breakdownItem = previewAudit.calculationBreakdown?.sets?.find(b => b.id === s.id);
                            const contribPct = breakdownItem?.contributionPct || 0;

                            return (
                                <div
                                    key={s.id}
                                    style={{
                                        background: isExcluded ? 'var(--color-bg-base)' : 'var(--color-bg-elevated)',
                                        opacity: isExcluded ? 0.55 : 1,
                                        border: `1px solid var(--color-border)`,
                                        borderRadius: '10px',
                                        padding: '12px 14px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '10px',
                                        transition: 'all 0.15s ease'
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                            <div style={{
                                                padding: '3px 8px',
                                                borderRadius: '6px',
                                                background: s.score >= 90 ? 'rgba(74, 222, 128, 0.15)' : s.score >= 70 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                                                color: s.score >= 90 ? '#4ade80' : s.score >= 70 ? '#f59e0b' : '#ef4444',
                                                fontWeight: '800',
                                                fontSize: '12px',
                                                fontFamily: 'monospace'
                                            }}>
                                                {s.score}%
                                            </div>
                                            <div style={{ minWidth: 0 }}>
                                                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--color-text-base)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={s.name}>
                                                    {s.name}
                                                </div>
                                                <div style={{ fontSize: '10px', color: 'var(--color-text-muted)' }}>
                                                    {s.rules?.length || 0} rules · {s.totalChecked || 0} elements tested
                                                </div>
                                            </div>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                            <span style={{
                                                fontSize: '11px',
                                                fontWeight: '700',
                                                color: isExcluded ? 'var(--color-text-subdued)' : 'var(--color-primary)',
                                                background: 'var(--color-bg-base)',
                                                padding: '2px 8px',
                                                borderRadius: '6px',
                                                border: '1px solid var(--color-border)',
                                                fontFamily: 'monospace'
                                            }}>
                                                {isExcluded ? '0% (Excluded)' : `${contribPct}% of total`}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => handleWeightChange(s.id, isExcluded ? 1.0 : 0)}
                                                className="btn-xs cursor-pointer"
                                                style={{
                                                    background: isExcluded ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                                                    color: isExcluded ? '#ef4444' : '#10b981',
                                                    border: `1px solid ${isExcluded ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'}`,
                                                    fontSize: '10px',
                                                    fontWeight: '700',
                                                    padding: '3px 8px',
                                                    borderRadius: '6px'
                                                }}
                                            >
                                                {isExcluded ? 'Include' : 'Exclude'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Slider & Input Row */}
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <input
                                            type="range"
                                            min="0"
                                            max="10"
                                            step="0.5"
                                            value={w}
                                            onChange={(e) => handleWeightChange(s.id, e.target.value)}
                                            style={{ flex: 1, accentColor: 'var(--color-primary)', cursor: 'pointer' }}
                                        />
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                            <input
                                                type="number"
                                                min="0"
                                                max="10"
                                                step="0.5"
                                                value={w}
                                                onChange={(e) => handleWeightChange(s.id, e.target.value)}
                                                style={{
                                                    width: '54px',
                                                    padding: '3px 6px',
                                                    borderRadius: '6px',
                                                    background: 'var(--color-bg-base)',
                                                    border: '1px solid var(--color-border)',
                                                    fontSize: '11px',
                                                    fontWeight: '700',
                                                    fontFamily: 'monospace',
                                                    textAlign: 'center',
                                                    color: 'var(--color-text-base)',
                                                    outline: 'none'
                                                }}
                                            />
                                            <span style={{ fontSize: '11px', color: 'var(--color-text-muted)', fontWeight: '600' }}>x</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Footer */}
                <div style={{ padding: '14px 20px', borderTop: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                        type="button"
                        onClick={() => applyPreset('equal')}
                        className="btn btn-secondary btn-sm"
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' }}
                    >
                        <RotateCcw size={12} /> Reset to Equal (1x)
                    </button>

                    <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-secondary btn-sm"
                            style={{ fontSize: '11px' }}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleSave}
                            className="btn btn-primary btn-sm"
                            style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 'bold' }}
                        >
                            <Check size={14} /> Apply & Save Weights
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

const ModelChecker = ({ id, config, viewer, projectData, updateComponentConfig, onThematicColorChange }) => {
    const [auditResults, setAuditResults] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [expandedRule, setExpandedRule] = useState(null);
    const [selectedSetId, setSelectedSetId] = useState(null); // Drill-down state
    const [showWeightageModal, setShowWeightageModal] = useState(false);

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
                <span style={{ fontWeight: '700', color: 'var(--color-primary)', marginRight: '4px' }}>
                    {getOperatorMeta(result.operator)?.symbol || result.operator}
                </span>
                <span>{formatRuleValue(result)}</span>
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
                        <span>
                            <strong style={{ color: 'var(--color-primary)', marginRight: '3px' }}>
                                {getOperatorMeta(result.operator)?.symbol || result.operator}
                            </strong>
                            {formatRuleValue(result)}
                        </span>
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

    const handleSaveWeights = (newWeights) => {
        const updated = analyticsService.recalculateWeightedAudit(auditResults, newWeights);
        setAuditResults(updated);

        if (updateComponentConfig && id) {
            updateComponentConfig(id, {
                ...(config || {}),
                weights: newWeights
            });
        }

        if (projectData?.modelChecks) {
            const updatedChecks = projectData.modelChecks.map(mc => ({
                ...mc,
                weight: newWeights[mc.id] !== undefined ? newWeights[mc.id] : (mc.weight ?? 1.0)
            }));
            projectData.modelChecks = updatedChecks;
            if (projectData.projectId) {
                const cacheKey = `dih_project_data_${projectData.projectId}`;
                try {
                    const stored = JSON.parse(localStorage.getItem(cacheKey) || '{}');
                    stored.modelChecks = updatedChecks;
                    localStorage.setItem(cacheKey, JSON.stringify(stored));
                } catch (e) {
                    console.warn('[ModelChecker] Error persisting weights to localStorage:', e);
                }
            }
        }
    };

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
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', background: 'var(--color-bg-elevated)', borderRadius: '8px', overflow: 'hidden' }}>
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
                        <div style={{ fontSize: '11px', color: 'var(--color-text-subdued)', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                            {selectedSetId ? (
                                <span>{activeData.data.rules?.length || 0} Rules Checked</span>
                            ) : (
                                <>
                                    <span>{auditResults.sets.length} Rule Sets | Total Score: {Math.round(auditResults.overallScore || 0)}%</span>
                                    <button
                                        type="button"
                                        onClick={() => setShowWeightageModal(true)}
                                        className="text-[10px] font-bold text-[var(--color-primary)] hover:underline flex items-center gap-1 cursor-pointer bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)]/20 px-2 py-0.5 rounded-full border border-[var(--color-primary)]/20 ml-1 transition-colors"
                                        title="View mathematical formula and alter component weights"
                                    >
                                        <Sliders size={11} /> Weights & Math
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {/* Weights & Formula Trigger Button */}
                    <button
                        type="button"
                        onClick={() => setShowWeightageModal(true)}
                        className="btn btn-secondary btn-sm"
                        style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', padding: '4px 10px', height: '30px' }}
                        title="View mathematical formula and adjust component weights"
                    >
                        <Sliders size={13} style={{ color: 'var(--color-primary)' }} />
                        <span className="hidden sm:inline">Weights & Math</span>
                    </button>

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

            {/* Score Calculation & Weightage Modal */}
            <WeightageModal
                isOpen={showWeightageModal}
                onClose={() => setShowWeightageModal(false)}
                auditResults={auditResults}
                onSaveWeights={handleSaveWeights}
            />
        </div>
    );
};

export default ModelChecker;
