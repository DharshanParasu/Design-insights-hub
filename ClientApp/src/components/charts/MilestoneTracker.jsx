import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, CheckCircle2, AlertCircle, ChevronRight, TrendingUp } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import governanceService from '../../services/governanceService';

const MilestoneTracker = ({ id, config, projectData }) => {
    const { theme } = useTheme();
    const [stages, setStages] = useState([]);
    const projectId = projectData?.projectId || 'default-project';

    useEffect(() => {
        const loadStages = async () => {
            const govConfig = await governanceService.getProjectGovernance(projectId);
            if (govConfig?.stages?.length > 0) {
                setStages(govConfig.stages);
            } else {
                setStages([
                    {
                        id: 's-1',
                        name: 'Detailed Design (DD) Submission',
                        code: 'DD',
                        deadline: '2027-01-15',
                        targetCompliance: 90,
                        currentScore: 76,
                        isCompleted: false
                    }
                ]);
            }
        };

        loadStages();
    }, [projectId]);

    const calculateDaysLeft = (deadline) => {
        if (!deadline) return 0;
        const diff = new Date(deadline) - new Date();
        return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
    };

    return (
        <div className="h-full flex flex-col justify-between p-4 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                        <Calendar className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-sm tracking-tight">{config?.title || 'Submission Milestones & Burn-Down'}</span>
                </div>
                <div className="text-[11px] font-bold text-[var(--color-primary)] flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>-45 issues / wk</span>
                </div>
            </div>

            {/* Stages List */}
            <div className="space-y-3 my-auto">
                {stages.map((st, idx) => {
                    const daysLeft = calculateDaysLeft(st.deadline);
                    const currentScore = st.currentScore || 76;
                    const target = st.targetCompliance || 90;
                    const progress = Math.min(100, Math.round((currentScore / target) * 100));

                    return (
                        <div key={st.id || idx} className="p-3 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)]">
                            <div className="flex items-center justify-between text-xs font-bold mb-1">
                                <span className="text-[var(--color-text-base)]">{st.name}</span>
                                <span className="text-[11px] font-mono text-[var(--color-text-muted)] flex items-center gap-1">
                                    <Clock className="w-3 h-3 text-[var(--color-primary)]" />
                                    <span>{daysLeft} days left ({st.deadline})</span>
                                </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] mb-2 font-mono">
                                <span>Current: <strong className="text-[var(--color-text-base)]">{currentScore}%</strong></span>
                                <span>Goal: <strong>{target}%</strong></span>
                            </div>

                            {/* Progress bar */}
                            <div className="h-2 rounded-full bg-[var(--color-bg-elevated)] overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progress}%` }}
                                    transition={{ duration: 0.8 }}
                                    className="h-full rounded-full bg-[var(--color-primary)]"
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Footer */}
            <div className="pt-2.5 border-t border-[var(--color-border)] text-[11px] text-[var(--color-text-muted)] flex items-center justify-between">
                <span>Burn-down Velocity: <strong>On Track</strong></span>
                <span className="text-emerald-400 font-bold">Projected 4d Ahead</span>
            </div>
        </div>
    );
};

export default MilestoneTracker;
