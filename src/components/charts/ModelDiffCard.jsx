import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GitCompare, CheckCircle2, AlertTriangle, Layers, ArrowUpRight, SplitSquareVertical } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import governanceService from '../../services/governanceService';

const ModelDiffCard = ({ id, config, projectData }) => {
    const { theme } = useTheme();
    const [diffData, setDiffData] = useState({
        versionFrom: 'v3',
        versionTo: 'v4',
        resolved: 45,
        regressions: 8,
        persistent: 18,
        netScoreGain: 14
    });

    const projectId = projectData?.projectId || 'default-project';

    useEffect(() => {
        const report = governanceService.getLatestAuditReport(projectId);
        if (report?.diffSummary) {
            setDiffData(prev => ({
                ...prev,
                ...report.diffSummary
            }));
        }
    }, [projectId]);

    const handleTriggerDiff = (mode) => {
        window.dispatchEvent(new CustomEvent('dih_model_diff_3d', {
            detail: { mode, diffData }
        }));
    };

    return (
        <div className="h-full flex flex-col justify-between p-4 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400">
                        <GitCompare className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm tracking-tight">{config?.title || `Model Diff (${diffData.versionFrom} → ${diffData.versionTo})`}</span>
                </div>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
                    Resolved Delta
                </span>
            </div>

            {/* Resolved vs Regressions Stats */}
            <div className="grid grid-cols-2 gap-3 my-auto py-1">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex flex-col items-center justify-center text-center">
                    <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Fixed</span>
                    </div>
                    <div className="text-xl font-black text-emerald-400">
                        +{diffData.resolved}
                    </div>
                    <div className="text-[9px] uppercase font-bold tracking-wider text-emerald-500/70">
                        Issues Resolved
                    </div>
                </div>

                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 flex flex-col items-center justify-center text-center">
                    <div className="flex items-center gap-1.5 text-rose-400 text-xs font-bold mb-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Regressions</span>
                    </div>
                    <div className="text-xl font-black text-rose-400">
                        -{diffData.regressions}
                    </div>
                    <div className="text-[9px] uppercase font-bold tracking-wider text-rose-500/70">
                        New Violations
                    </div>
                </div>
            </div>

            {/* Footer 3D Action Controls */}
            <div className="pt-2.5 border-t border-[var(--color-border)] flex items-center justify-between text-xs">
                <div className="text-[11px] text-[var(--color-text-muted)]">
                    Net: <strong className="text-emerald-400 font-bold">+{diffData.netScoreGain}% Gain</strong>
                </div>
                <div className="flex items-center gap-1.5">
                    <button
                        onClick={() => handleTriggerDiff('ghost')}
                        className="px-2 py-1 rounded bg-[var(--color-bg-surface)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-[11px] font-bold text-[var(--color-text-base)] flex items-center gap-1"
                        title="Ghost older version & highlight changes"
                    >
                        <Layers className="w-3 h-3 text-sky-400" />
                        <span>Ghost Diff</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ModelDiffCard;
