import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Gauge, AlertTriangle, CheckCircle2, XCircle, Info, ExternalLink } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import governanceService from '../../services/governanceService';

const TargetGuardrailCard = ({ id, config, projectData, globalScope }) => {
    const { theme } = useTheme();
    const [guardrails, setGuardrails] = useState([]);
    const projectId = projectData?.projectId || 'default-project';

    useEffect(() => {
        const loadGuardrails = () => {
            const report = governanceService.getLatestAuditReport(projectId);
            if (report?.guardrailStatuses?.length > 0) {
                setGuardrails(report.guardrailStatuses);
            } else {
                setGuardrails([
                    {
                        id: 'gr-1',
                        name: 'Concrete Volume (Structure)',
                        currentValue: 11420,
                        target: { value: 10500, unit: 'm³', operator: '<=' },
                        percentage: 108,
                        status: 'breach',
                        deltaText: '🔴 +8.7% BREACH'
                    },
                    {
                        id: 'gr-2',
                        name: 'Structural Steel Tonnage',
                        currentValue: 610,
                        target: { value: 750, unit: 'tonnes', operator: '<=' },
                        percentage: 81,
                        status: 'safe',
                        deltaText: '🟢 SAFE (-19%)'
                    }
                ]);
            }
        };

        loadGuardrails();

        const handleAuditCompleted = (e) => {
            if (e.detail?.projectId === projectId && e.detail.report?.guardrailStatuses) {
                setGuardrails(e.detail.report.guardrailStatuses);
            }
        };

        window.addEventListener('dih_audit_completed', handleAuditCompleted);
        return () => window.removeEventListener('dih_audit_completed', handleAuditCompleted);
    }, [projectId]);

    const handleTrigger3DHeatmap = (guardrail) => {
        window.dispatchEvent(new CustomEvent('dih_highlight_target_3d', {
            detail: {
                guardrailId: guardrail.id,
                name: guardrail.name,
                property: guardrail.computation?.property || 'Volume',
                status: guardrail.status
            }
        }));
    };

    return (
        <div className="h-full flex flex-col justify-between p-4 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500">
                        <Gauge className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm tracking-tight">{config?.title || 'Quantity Target Guardrails'}</span>
                </div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 border border-amber-500/20">
                    Physical Limits
                </span>
            </div>

            {/* Guardrail Items List */}
            <div className="space-y-3 my-auto">
                {guardrails.map((gr, idx) => {
                    const isBreach = gr.status === 'breach';
                    const isWarning = gr.status === 'warning';
                    const barColor = isBreach ? '#ef4444' : (isWarning ? '#f59e0b' : '#10b981');
                    const badgeBg = isBreach ? '#ef444420' : (isWarning ? '#f59e0b20' : '#10b98120');

                    return (
                        <div
                            key={gr.id || idx}
                            onClick={() => handleTrigger3DHeatmap(gr)}
                            className="p-3 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] hover:border-[var(--color-border-hover)] cursor-pointer transition-all hover:-translate-y-0.5 group"
                            title="Click to highlight contributors in 3D scene"
                        >
                            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                                <span className="text-[var(--color-text-base)] group-hover:text-[var(--color-primary)] transition-colors">
                                    {gr.name}
                                </span>
                                <span
                                    className="text-[10px] font-extrabold px-2 py-0.5 rounded"
                                    style={{ background: badgeBg, color: barColor }}
                                >
                                    {gr.deltaText}
                                </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] mb-2 font-mono">
                                <span>{gr.currentValue?.toLocaleString()} {gr.target?.unit}</span>
                                <span>Target: {gr.target?.operator} {gr.target?.value?.toLocaleString()} {gr.target?.unit}</span>
                            </div>

                            {/* Progress Track */}
                            <div className="h-2 rounded-full bg-[var(--color-bg-elevated)] overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${Math.min(gr.percentage || 80, 100)}%` }}
                                    transition={{ duration: 0.8, ease: 'easeOut' }}
                                    className="h-full rounded-full"
                                    style={{ backgroundColor: barColor }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Footer */}
            <div className="pt-2.5 border-t border-[var(--color-border)] text-[10px] text-[var(--color-text-subdued)] text-center flex items-center justify-center gap-1.5">
                <Info className="w-3 h-3 text-[var(--color-primary)]" />
                <span>Independent from Health Score · Click card to isolate in 3D</span>
            </div>
        </div>
    );
};

export default TargetGuardrailCard;
