import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, ChevronDown, CheckCircle2, AlertTriangle, ArrowRight, RefreshCw, Eye } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import governanceService from '../../services/governanceService';

const HealthScorecard = ({ id, config, projectData, globalScope, onFilterChange }) => {
    const { theme } = useTheme();
    const [auditReport, setAuditReport] = useState(null);
    const [selectedScope, setSelectedScope] = useState(config?.scope || 'global'); // 'global' | 'all' | 'arch' | 'struct' | 'mep' | 'model'
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [loading, setLoading] = useState(false);

    const projectId = projectData?.projectId || 'default-project';
    const effectiveScope = selectedScope === 'global' ? (globalScope || 'all') : selectedScope;

    useEffect(() => {
        const loadReport = () => {
            const report = governanceService.getLatestAuditReport(projectId) || governanceService._generateSimulatedCloudAudit({
                projectId,
                disciplines: [
                    { id: 'disc-arch', name: 'Architecture' },
                    { id: 'disc-struct', name: 'Structure' },
                    { id: 'disc-mep', name: 'MEP Services' }
                ],
                guardrails: [],
                ruleSets: []
            });
            setAuditReport(report);
        };

        loadReport();

        const handleAuditCompleted = (e) => {
            if (e.detail?.projectId === projectId) {
                setAuditReport(e.detail.report);
            }
        };

        window.addEventListener('dih_audit_completed', handleAuditCompleted);
        return () => window.removeEventListener('dih_audit_completed', handleAuditCompleted);
    }, [projectId]);

    // Calculate score based on effective scope
    let score = auditReport?.overallScore || 76;
    let passing = auditReport?.totalElements ? Math.round(auditReport.totalElements * (score / 100)) : 24180;
    let failing = auditReport?.totalIssues || 1181;
    let scopeLabel = 'Whole Project';

    if (effectiveScope === 'arch' || effectiveScope === 'Architecture') {
        score = auditReport?.disciplineScores?.['Architecture'] || 81;
        passing = 16700;
        failing = 234;
        scopeLabel = '🏛 Architecture';
    } else if (effectiveScope === 'struct' || effectiveScope === 'Structure') {
        score = auditReport?.disciplineScores?.['Structure'] || 94;
        passing = 7420;
        failing = 56;
        scopeLabel = '⚙️ Structure';
    } else if (effectiveScope === 'mep' || effectiveScope === 'MEP Services') {
        score = auditReport?.disciplineScores?.['MEP Services'] || 45;
        passing = 5300;
        failing = 891;
        scopeLabel = '🔧 MEP Services';
    }

    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (score / 100) * circumference;

    const scoreColor = score >= 90 ? 'var(--color-primary)' : (score >= 70 ? '#f59e0b' : '#ef4444');

    return (
        <div className="h-full flex flex-col justify-between p-4 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl relative overflow-visible">
            {/* Header & Inline Scope Selector */}
            <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                        <ShieldCheck className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm tracking-tight">{config?.title || 'Data Compliance Score'}</span>
                </div>

                {/* Scope Dropdown */}
                <div className="relative">
                    <button
                        onClick={() => setDropdownOpen(!dropdownOpen)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-surface)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-[11px] font-bold flex items-center gap-1.5 transition-colors"
                    >
                        <span className="truncate max-w-[120px]">
                            {selectedScope === 'global' ? `Global (${scopeLabel})` : scopeLabel}
                        </span>
                        <ChevronDown className="w-3 h-3 text-[var(--color-text-muted)]" />
                    </button>

                    {dropdownOpen && (
                        <div className="absolute right-0 top-full mt-1.5 w-44 bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl shadow-2xl py-1 z-50 text-xs">
                            <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)]">
                                Scope Level
                            </div>
                            <button
                                onClick={() => { setSelectedScope('global'); setDropdownOpen(false); }}
                                className={`w-full text-left px-3 py-1.5 hover:bg-[var(--color-bg-surface)] flex items-center justify-between ${selectedScope === 'global' ? 'text-[var(--color-primary)] font-bold' : ''}`}
                            >
                                <span>🌐 Follow Global Filter</span>
                            </button>
                            <button
                                onClick={() => { setSelectedScope('all'); setDropdownOpen(false); }}
                                className={`w-full text-left px-3 py-1.5 hover:bg-[var(--color-bg-surface)] flex items-center justify-between ${selectedScope === 'all' ? 'text-[var(--color-primary)] font-bold' : ''}`}
                            >
                                <span>🏢 Whole Project</span>
                            </button>
                            <div className="h-[1px] bg-[var(--color-border)] my-1" />
                            <button
                                onClick={() => { setSelectedScope('arch'); setDropdownOpen(false); }}
                                className="w-full text-left px-3 py-1.5 hover:bg-[var(--color-bg-surface)] flex items-center gap-2"
                            >
                                <span className="w-2 h-2 rounded-full bg-[#38bdf8]" />
                                <span>🏛 Architecture</span>
                            </button>
                            <button
                                onClick={() => { setSelectedScope('struct'); setDropdownOpen(false); }}
                                className="w-full text-left px-3 py-1.5 hover:bg-[var(--color-bg-surface)] flex items-center gap-2"
                            >
                                <span className="w-2 h-2 rounded-full bg-[#fb923c]" />
                                <span>⚙️ Structure</span>
                            </button>
                            <button
                                onClick={() => { setSelectedScope('mep'); setDropdownOpen(false); }}
                                className="w-full text-left px-3 py-1.5 hover:bg-[var(--color-bg-surface)] flex items-center gap-2"
                            >
                                <span className="w-2 h-2 rounded-full bg-[#84cc16]" />
                                <span>🔧 MEP Services</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Gauge & Metrics */}
            <div className="flex items-center justify-around my-auto py-2">
                <div className="relative flex items-center justify-center w-28 h-28">
                    <svg className="w-full h-full transform -rotate-90">
                        <circle
                            cx="56"
                            cy="56"
                            r={radius}
                            className="text-[var(--color-border)]"
                            strokeWidth="8"
                            stroke="currentColor"
                            fill="transparent"
                        />
                        <circle
                            cx="56"
                            cy="56"
                            r={radius}
                            style={{
                                stroke: scoreColor,
                                strokeDasharray: circumference,
                                strokeDashoffset,
                                transition: 'stroke-dashoffset 0.8s ease-in-out'
                            }}
                            strokeWidth="8"
                            strokeLinecap="round"
                            fill="transparent"
                        />
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-black tracking-tight" style={{ color: scoreColor }}>
                            {score}%
                        </span>
                        <span className="text-[9px] uppercase font-bold tracking-widest text-[var(--color-text-subdued)]">
                            Pass Rate
                        </span>
                    </div>
                </div>

                <div className="flex flex-col gap-2 text-xs">
                    <div className="flex items-center gap-2 font-medium">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        <span className="text-[var(--color-text-base)]">{passing.toLocaleString()} Passing</span>
                    </div>
                    <div className="flex items-center gap-2 font-medium">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        <span className="text-[var(--color-text-base)]">{failing.toLocaleString()} Failing</span>
                    </div>
                    <div className="text-[10px] text-[var(--color-text-muted)] font-mono">
                        Target Goal: &ge; 90%
                    </div>
                </div>
            </div>

            {/* Bottom Insight Footer */}
            <div className="pt-2.5 border-t border-[var(--color-border)] flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
                <span>Top Failure: <strong className="text-[var(--color-text-base)]">Missing 'Mark'</strong></span>
                <button
                    onClick={() => {
                        window.dispatchEvent(new CustomEvent('dih_filter_issues', {
                            detail: { discipline: scopeLabel.replace(/^[^\w]+/, '') }
                        }));
                    }}
                    className="text-[var(--color-primary)] font-bold hover:underline flex items-center gap-1"
                >
                    <span>Inspect</span>
                    <ArrowRight className="w-3 h-3" />
                </button>
            </div>
        </div>
    );
};

export default HealthScorecard;
