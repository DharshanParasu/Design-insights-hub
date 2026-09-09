import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import DashboardCard from './DashboardCard';
import { storageService } from '../../services/storageService';
import { ArrowLeft, Plus, LayoutGrid, BarChart3, Clock, CloudUpload, CloudDownload, Loader2, X, List, Search, Trash2, ArrowRight, Settings, ShieldCheck } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { createPortal } from 'react-dom';
import { useBuilder } from '../../context/BuilderContext';

const OverviewPage = () => {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const { setBuilderCallbacks } = useBuilder();
    const [dashboards, setDashboards] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('list'); // 'list' | 'tile'
    const [project, setProject] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isLoadingCloud, setIsLoadingCloud] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);

    const { theme } = useTheme();
    const accent = theme === 'light' ? '#3F32F1' : '#ccf655';
    const accentRgba = theme === 'light' ? 'rgba(63,50,241,0.3)' : 'rgba(204,246,85,0.3)';

    useEffect(() => {
        if (!projectId) return;

        loadProjectDetails();
        loadDashboards();
    }, [projectId]);

    useEffect(() => {
        // Register sidebar actions
        setBuilderCallbacks({
            onSyncToCloud: handleSyncToCloud,
            onLoadFromCloud: handleLoadFromCloud,
            onCreateDashboard: () => setShowCreateModal(true),
        });

        return () => {
            setBuilderCallbacks({});
        };
    }, [project, isSyncing, isLoadingCloud]);

    const loadProjectDetails = () => {
        const proj = storageService.getProject(projectId);
        if (proj) {
            setProject(proj);
        }
    };

    const loadDashboards = () => {
        const data = storageService.getDashboardsByProject(projectId);
        setDashboards(data);
    };

    const handleSyncToCloud = async () => {
        if (!project) return;
        setIsSyncing(true);
        try {
            await storageService.syncToCloud(project.id, project.accProjectId, project.hubId);
            alert('Dashboards synced to ACC successfully!');
        } catch (error) {
            alert('Failed to sync to ACC: ' + error.message);
        } finally {
            setIsSyncing(false);
        }
    };

    const handleLoadFromCloud = async () => {
        if (!project) return;
        setIsLoadingCloud(true);
        try {
            await storageService.loadFromCloud(project.id, project.accProjectId, project.hubId);
            loadDashboards();
            alert('Dashboards loaded from ACC!');
        } catch (error) {
            alert('Failed to load from ACC: ' + error.message);
        } finally {
            setIsLoadingCloud(false);
        }
    };

    const filteredDashboards = dashboards.filter(dashboard => {
        return dashboard.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            dashboard.description.toLowerCase().includes(searchQuery.toLowerCase());
    });

    if (!project) return <div className="p-8 text-white">Loading project...</div>;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-[1800px] mx-auto p-8"
        >
            {/* Header Mounted to Portal */}
            {document.getElementById('builder-header-portal') && createPortal(
                <div className="flex-1 flex items-center justify-between w-full">
                    {/* Project Info */}
                    <div className="flex items-center gap-2">
                        <div className="text-[var(--color-text-subdued)] text-xs font-semibold uppercase tracking-widest">Project</div>
                        <div className="text-[var(--color-text-subdued)] text-xs">/</div>
                        <div className="flex flex-col">
                            <h1 className="text-sm font-bold text-[var(--color-text-base)] m-0 tracking-tight">{project.name}</h1>
                            <div className="text-[10px] text-[var(--color-text-muted)] flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ background: accent }}></span>
                                {project.hubName} (ACC)
                            </div>
                        </div>
                    </div>
                </div>,
                document.getElementById('builder-header-portal')
            )}

            {/* Create Dashboard Modal */}
            {showCreateModal && (
                <CreateDashboardModal
                    projectId={projectId}
                    onClose={() => setShowCreateModal(false)}
                    onCreated={(dashboardId) => {
                        setShowCreateModal(false);
                        navigate(`/project/${projectId}/dashboard/edit/${dashboardId}`);
                    }}
                />
            )}

            {/* Section: Recent Dashboards */}
            <section className="mb-16">
                {/* Dashboard List Header */}
                <div className="flex justify-between items-center mb-8">
                    <h2 className="text-3xl font-black text-[var(--color-text-base)] tracking-tight">
                        Dashboards
                    </h2>

                    {/* Search & Toggle Actions */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate(`/project/${projectId}/model-review`)}
                            className="px-4 py-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs font-bold flex items-center gap-2 transition-all group"
                            title="Open Headless Model Health & Quality Matrix"
                        >
                            <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                            <span>Model Health & Quality</span>
                        </button>
                        <button
                            onClick={() => navigate(`/project/${projectId}/settings`)}
                            className="px-4 py-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs font-bold flex items-center gap-2 transition-all group"
                            title="Configure Project Scopes, Disciplines, Stages, Rules & Guardrails"
                        >
                            <Settings className="w-4 h-4 text-[var(--color-primary)] group-hover:rotate-45 transition-transform" />
                            <span>Project Settings</span>
                        </button>
                        <div className="relative group min-w-[300px]">
                            <input
                                type="text"
                                placeholder="Search dashboards..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-base)] placeholder-[var(--color-text-muted)] focus:outline-none transition-all"
                                style={{ borderColor: 'var(--color-border)' }}
                                onFocus={e => e.target.style.borderColor = accent}
                                onBlur={e => e.target.style.borderColor = ''}
                            />
                            <div className="absolute left-4 top-1/2 -translate-y-1/2">
                                <Search className="w-5 h-5" style={{ color: searchQuery ? accent : 'var(--color-text-muted)' }} />
                            </div>
                        </div>

                        {/* View Mode Toggle */}
                        <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
                            <button
                                onClick={() => setViewMode('list')}
                                title="List View"
                                className="p-2 rounded-lg transition-all duration-200"
                                style={{
                                    background: viewMode === 'list' ? accent : 'transparent',
                                    color: viewMode === 'list' ? (theme === 'light' ? '#fff' : '#000') : 'var(--color-text-muted)',
                                }}
                            >
                                <List className="w-4 h-4" />
                            </button>
                            <button
                                onClick={() => setViewMode('tile')}
                                title="Tile View"
                                className="p-2 rounded-lg transition-all duration-200"
                                style={{
                                    background: viewMode === 'tile' ? accent : 'transparent',
                                    color: viewMode === 'tile' ? (theme === 'light' ? '#fff' : '#000') : 'var(--color-text-muted)',
                                }}
                            >
                                <LayoutGrid className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>

                {filteredDashboards.length > 0 ? (
                    viewMode === 'tile' ? (
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6 mt-8">
                            {filteredDashboards.map((dashboard, index) => (
                                <motion.div
                                    key={dashboard.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                >
                                    <DashboardCard
                                        dashboard={dashboard}
                                        onDelete={loadDashboards}
                                        basePath={`/project/${projectId}/dashboard`}
                                    />
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        /* ── LIST VIEW ─────────────────────────────── */
                        <div className="space-y-3 mt-8">
                            {filteredDashboards.map((dashboard, index) => (
                                <motion.div
                                    key={dashboard.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: index * 0.03 }}
                                    onClick={() => navigate(`/project/${projectId}/dashboard/view/${dashboard.id}`)}
                                    className="p-4 bg-[var(--color-bg-elevated)] rounded-xl border border-[var(--color-border)] flex items-center gap-6 group cursor-pointer transition-all hover:border-[var(--color-border)] relative overflow-hidden"
                                    onMouseEnter={e => e.currentTarget.style.borderColor = accent}
                                    onMouseLeave={e => e.currentTarget.style.borderColor = ''}
                                >
                                    {/* Icon */}
                                    <div className="w-12 h-12 rounded-xl bg-[var(--color-bg-highlight)] flex items-center justify-center text-[var(--color-text-base)]">
                                        <BarChart3 className="w-6 h-6" style={{ color: accent }} />
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <h3 className="text-lg font-bold text-[var(--color-text-base)] truncate transition-colors group-hover:text-[var(--color-text-base)]">
                                            {dashboard.name}
                                        </h3>
                                        <div className="flex items-center gap-1.5 mt-0.5">
                                            <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: accent }}></span>
                                            <span className="text-xs text-[var(--color-text-muted)] font-mono truncate">{dashboard.components?.length || 0} Components</span>
                                        </div>
                                    </div>

                                    {/* Updated date */}
                                    <span className="text-xs text-[var(--color-text-muted)] flex-shrink-0 hidden sm:block">
                                        Updated {new Date(dashboard.updatedAt).toLocaleDateString()}
                                    </span>

                                    {/* Delete */}
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            if (window.confirm(`Delete "${dashboard.name}"?`)) {
                                                storageService.deleteDashboard(dashboard.id);
                                                loadDashboards();
                                            }
                                        }}
                                        className="opacity-0 group-hover:opacity-100 p-2 rounded-lg bg-[#ef444420] text-red-400 hover:bg-[#ef4444] hover:text-white transition-all flex-shrink-0 border border-red-500/20"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>

                                    {/* Arrow */}
                                    <ArrowRight className="w-4 h-4 text-[var(--color-text-muted)] group-hover:translate-x-1 transition-transform flex-shrink-0" />
                                </motion.div>
                            ))}
                        </div>
                    )
                ) : (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="p-16 text-center bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-2xl backdrop-blur-md flex flex-col items-center justify-center max-w-2xl mx-auto shadow-lg"
                    >
                        <div className="text-7xl mb-6 opacity-30">
                            <span>
                                <LayoutGrid className="w-16 h-16 animate-pulse text-[var(--color-text-muted)]" />
                            </span>
                        </div>
                        <h3 className="text-2xl font-bold mb-2 text-[var(--color-text-base)]">
                            {searchQuery ? 'No dashboards found' : 'Create your first dashboard'}
                        </h3>
                        <p className="text-[var(--color-text-muted)] mb-8 text-lg">
                            {searchQuery
                                ? 'Try adjusting your search query'
                                : 'Get started with analytics and 3D model insights'
                            }
                        </p>
                        {!searchQuery && (
                            <motion.button
                                whileHover={{ scale: 1.04 }}
                                whileTap={{ scale: 0.96 }}
                                onClick={() => setShowCreateModal(true)}
                                className="btn btn-primary flex items-center gap-2"
                            >
                                <span>
                                    <Plus className="w-4 h-4" />
                                </span>
                                Create Dashboard
                            </motion.button>
                        )}
                    </motion.div>
                )}
            </section>

            {/* Section: Quick Stats */}
            {dashboards.length > 0 && (
                <section className="mb-16">
                    <h2 className="text-2xl font-bold text-[var(--color-text-base)] mb-6 tracking-tight">
                        Project Overview
                    </h2>

                    <div className="flex flex-wrap gap-4">
                        {[
                            {
                                label: 'Total Dashboards',
                                value: dashboards.length,
                                Icon: BarChart3
                            },
                            {
                                label: 'Updated This Week',
                                value: dashboards.filter(d => {
                                    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                                    return new Date(d.updatedAt) > weekAgo;
                                }).length,
                                Icon: Clock
                            },
                        ].map((stat, index) => (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 + index * 0.1 }}
                                className="bg-[var(--color-bg-elevated)] rounded-xl border border-[var(--color-border)] p-5 flex items-center gap-5 hover:bg-[var(--color-hover)] transition-colors shadow-sm"
                                style={{ maxWidth: '300px', flex: '1 1 240px' }}
                            >
                                <div className="text-3xl opacity-80" style={{ color: accent }}>
                                    <span>
                                        <stat.Icon className="w-8 h-8" />
                                    </span>
                                </div>
                                <div>
                                    <div className="text-3xl font-black leading-none mb-1" style={{ color: accent }}>
                                        {stat.value}
                                    </div>
                                    <div className="text-[10px] text-[var(--color-text-muted)] font-bold uppercase tracking-wider">
                                        {stat.label}
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </section>
            )}
        </motion.div>
    );
};

const CreateDashboardModal = ({ projectId, onClose, onCreated }) => {
    const { theme } = useTheme();
    const accentRgba = theme === 'light' ? 'rgba(63,50,241,0.3)' : 'rgba(204,246,85,0.3)';
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        try {
            const newDashboard = storageService.createDashboard(projectId, name, description);
            onCreated(newDashboard.id);
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl p-8 w-full max-w-md shadow-2xl relative"
            >
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] transition-colors"
                >
                    <X className="w-6 h-6" />
                </button>

                <h2 className="text-2xl font-bold text-[var(--color-text-base)] mb-6">Create New Dashboard</h2>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-2">
                            Dashboard Name <span className="text-rose-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-[var(--color-text-base)] focus:outline-none focus:border-indigo-500 transition-colors"
                            placeholder="e.g., Structural Analysis"
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-[var(--color-text-muted)] mb-2">
                            Description <span className="text-[var(--color-text-muted)] opacity-50">(Optional)</span>
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-[var(--color-text-base)] focus:outline-none focus:border-indigo-500 transition-colors h-24 resize-none"
                            placeholder="Briefly describe the purpose of this dashboard..."
                        />
                    </div>

                    {error && (
                        <div className="text-rose-400 text-sm bg-rose-400/10 border border-rose-400/20 p-3 rounded-lg">
                            {error}
                        </div>
                    )}

                    <div className="flex justify-end gap-4 pt-2">
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            type="button"
                            onClick={onClose}
                            className="btn btn-secondary"
                        >
                            Cancel
                        </motion.button>
                        <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            type="submit"
                            className="btn btn-primary"
                            disabled={!name.trim()}
                            style={{ boxShadow: `0 0 25px ${accentRgba}` }}
                        >
                            Create Dashboard
                        </motion.button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};

export default OverviewPage;
