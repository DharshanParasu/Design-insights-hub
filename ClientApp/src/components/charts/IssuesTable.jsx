import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ListFilter, Search, Download, Crosshair, AlertCircle, AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useTheme } from '../../context/ThemeContext';
import governanceService from '../../services/governanceService';

const IssuesTable = ({ id, config, projectData, globalScope }) => {
    const { theme } = useTheme();
    const [issues, setIssues] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [severityFilter, setSeverityFilter] = useState('all'); // 'all' | 'Error' | 'Warning'
    const [disciplineFilter, setDisciplineFilter] = useState('all');

    const projectId = projectData?.projectId || 'default-project';

    useEffect(() => {
        const loadIssues = () => {
            const report = governanceService.getLatestAuditReport(projectId) || governanceService._generateSimulatedCloudAudit({
                projectId,
                disciplines: [{ name: 'Architecture' }, { name: 'Structure' }, { name: 'MEP Services' }]
            });
            setIssues(report?.issues || []);
        };

        loadIssues();

        const handleAuditCompleted = (e) => {
            if (e.detail?.projectId === projectId && e.detail.report?.issues) {
                setIssues(e.detail.report.issues);
            }
        };

        const handleDisciplineDrill = (e) => {
            if (e.detail?.discipline) {
                setDisciplineFilter(e.detail.discipline);
            }
        };

        window.addEventListener('dih_audit_completed', handleAuditCompleted);
        window.addEventListener('dih_filter_issues', handleDisciplineDrill);

        return () => {
            window.removeEventListener('dih_audit_completed', handleAuditCompleted);
            window.removeEventListener('dih_filter_issues', handleDisciplineDrill);
        };
    }, [projectId]);

    // Handle global scope changes
    useEffect(() => {
        if (!globalScope || globalScope === 'all') {
            setDisciplineFilter('all');
        } else if (globalScope === 'arch') {
            setDisciplineFilter('Architecture');
        } else if (globalScope === 'struct') {
            setDisciplineFilter('Structure');
        } else if (globalScope === 'mep') {
            setDisciplineFilter('MEP Services');
        }
    }, [globalScope]);

    const filteredIssues = useMemo(() => {
        return issues.filter(iss => {
            const matchesSearch = searchQuery === '' ||
                iss.elementName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                iss.ruleName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                String(iss.dbId).includes(searchQuery) ||
                iss.category?.toLowerCase().includes(searchQuery.toLowerCase());

            const matchesSeverity = severityFilter === 'all' || iss.severity === severityFilter;
            const matchesDiscipline = disciplineFilter === 'all' || iss.discipline?.toLowerCase() === disciplineFilter.toLowerCase();

            return matchesSearch && matchesSeverity && matchesDiscipline;
        });
    }, [issues, searchQuery, severityFilter, disciplineFilter]);

    const handleInspect3D = (issue) => {
        window.dispatchEvent(new CustomEvent('dih_inspect_element_3d', {
            detail: {
                dbId: issue.dbId,
                name: issue.elementName,
                ruleName: issue.ruleName,
                severity: issue.severity,
                property: issue.property,
                currentValue: issue.currentValue
            }
        }));
    };

    const handleExportExcel = () => {
        const rows = filteredIssues.map(i => ({
            'Element ID (dbId)': i.dbId,
            'Element Name': i.elementName,
            'Discipline': i.discipline,
            'Category': i.category,
            'Level': i.level,
            'Violated Rule': i.ruleName,
            'Severity': i.severity,
            'Property': i.property,
            'Value': i.currentValue
        }));

        const ws = XLSX.utils.json_to_sheet(rows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Non-Compliances');
        XLSX.writeFile(wb, `compliance_issues_${projectId}.xlsx`);
    };

    return (
        <div className="h-full flex flex-col p-4 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-2xl overflow-hidden">
            {/* Header Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400">
                        <ListFilter className="w-4 h-4" />
                    </div>
                    <div>
                        <span className="font-bold text-sm tracking-tight">{config?.title || 'Non-Compliances in Scope'}</span>
                        <span className="ml-2 text-xs font-mono text-[var(--color-text-muted)] font-semibold">
                            ({filteredIssues.length} issues)
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {/* Search Input */}
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Filter elements, rules..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-44 pl-7 pr-3 py-1 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-xs text-[var(--color-text-base)] placeholder-[var(--color-text-muted)] focus:outline-none"
                        />
                        <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2 top-1/2 -translate-y-1/2" />
                    </div>

                    {/* Export */}
                    <button
                        onClick={handleExportExcel}
                        className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-surface)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-xs font-bold flex items-center gap-1.5 transition-colors"
                        title="Export non-compliances to Excel"
                    >
                        <Download className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                        <span className="hidden sm:inline">Export</span>
                    </button>
                </div>
            </div>

            {/* Table Area */}
            <div className="flex-1 overflow-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]">
                <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-[var(--color-bg-elevated)] border-b border-[var(--color-border)] text-[10px] uppercase font-bold text-[var(--color-text-subdued)] tracking-wider">
                        <tr>
                            <th className="p-2.5 pl-3">ID</th>
                            <th className="p-2.5">Element Name</th>
                            <th className="p-2.5">Discipline</th>
                            <th className="p-2.5">Category</th>
                            <th className="p-2.5">Level</th>
                            <th className="p-2.5">Violated Standard</th>
                            <th className="p-2.5 text-right pr-3">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-text-muted)] font-medium">
                        {filteredIssues.length === 0 ? (
                            <tr>
                                <td colSpan="7" className="p-8 text-center text-xs text-[var(--color-text-muted)] italic">
                                    No non-compliances found matching the active scope & filters.
                                </td>
                            </tr>
                        ) : (
                            filteredIssues.map((iss, idx) => (
                                <tr key={iss.dbId ? `${iss.dbId}-${idx}` : idx} className="hover:bg-[var(--color-bg-card)] transition-colors group">
                                    <td className="p-2.5 pl-3 font-mono text-[11px] text-[var(--color-text-subdued)]">
                                        #{iss.dbId}
                                    </td>
                                    <td className="p-2.5 font-bold text-[var(--color-text-base)] truncate max-w-[180px]">
                                        {iss.elementName}
                                    </td>
                                    <td className="p-2.5">
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
                                            {iss.discipline}
                                        </span>
                                    </td>
                                    <td className="p-2.5 truncate max-w-[120px]">{iss.category}</td>
                                    <td className="p-2.5 truncate max-w-[100px]">{iss.level}</td>
                                    <td className="p-2.5 text-rose-400 font-semibold truncate max-w-[200px]" title={iss.ruleName}>
                                        {iss.ruleName}
                                    </td>
                                    <td className="p-2.5 text-right pr-3">
                                        <button
                                            onClick={() => handleInspect3D(iss)}
                                            className="px-2 py-1 rounded-md bg-[var(--color-primary)]/10 hover:bg-[var(--color-primary)] text-[var(--color-primary)] hover:text-[var(--color-primary-fg,#000)] border border-[var(--color-primary)]/30 text-[11px] font-bold inline-flex items-center gap-1 transition-all"
                                            title="Frame and isolate this element in the 3D Viewer"
                                        >
                                            <Crosshair className="w-3 h-3" />
                                            <span>Inspect 3D</span>
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default IssuesTable;
