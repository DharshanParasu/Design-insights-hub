import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import DashboardCard from './DashboardCard';
import { storageService } from '../../services/storageService';
import { ArrowLeft, Plus, LayoutGrid, BarChart3, Clock, CloudUpload, CloudDownload, Loader2, X } from 'lucide-react';

const OverviewPage = () => {
    const navigate = useNavigate();
    const { projectId } = useParams();
    const [dashboards, setDashboards] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [project, setProject] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [isLoadingCloud, setIsLoadingCloud] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);

    useEffect(() => {
        if (!projectId) return;

        loadProjectDetails();
        loadDashboards();
    }, [projectId]);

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
            {/* Header Section */}
            <div className="flex justify-between items-end mb-8 border-b border-[var(--color-border)] pb-6">
                <div>
                    <div className="flex items-center gap-2 text-sm text-lime-400 font-mono uppercase tracking-widest mb-2 cursor-pointer hover:underline" onClick={() => navigate('/projects')}>
                        <ArrowLeft className="w-4 h-4" /> Back to Projects
                    </div>
                    <h1 className="text-4xl font-black text-[var(--color-text-base)] tracking-tight">
                        {project.name}
                    </h1>
                    <p className="text-[var(--color-text-muted)] mt-1 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-lime-400"></span>
                        {project.hubName} (ACC)
                    </p>
                </div>

                <div className="flex gap-4">
                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleLoadFromCloud}
                        disabled={isLoadingCloud}
                        className="btn bg-[var(--color-bg-elevated)] border border-[var(--color-border)] py-3 px-6 text-sm text-[var(--color-text-base)] flex items-center gap-2 hover:bg-[var(--color-hover)] transition-colors disabled:opacity-50"
                        title="Load shared dashboards from ACC"
                    >
                        {isLoadingCloud ? <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> : <CloudDownload className="w-4 h-4 text-cyan-400" />}
                        Load from Cloud
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleSyncToCloud}
                        disabled={isSyncing}
                        className="btn bg-[var(--color-bg-elevated)] border border-[var(--color-border)] py-3 px-6 text-sm text-[var(--color-text-base)] flex items-center gap-2 hover:bg-[var(--color-hover)] transition-colors disabled:opacity-50"
                        title="Sync local dashboards to ACC for others to see"
                    >
                        {isSyncing ? <Loader2 className="w-4 h-4 animate-spin text-lime-400" /> : <CloudUpload className="w-4 h-4 text-lime-400" />}
                        Sync to Cloud
                    </motion.button>

                    <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowCreateModal(true)}
                        className="btn btn-primary py-3 px-8 text-sm shadow-[0_0_15px_rgba(204,246,85,0.3)] hover:shadow-[0_0_25px_rgba(204,246,85,0.5)] transition-shadow flex items-center gap-2"
                    >
                        <span>
                            <Plus className="w-4 h-4" />
                        </span>
                        Create Dashboard
                    </motion.button>
                </div>
            </div>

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
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-3xl font-bold text-[var(--color-text-base)] tracking-tight">
                        Dashboards
                    </h2>
                </div>

                {filteredDashboards.length > 0 ? (
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-6">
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
                                    // Need to pass projectId to card if it constructs URL?
                                    // Card usually does navigate(`/dashboard/view/${dashboard.id}`)
                                    // We need to update Card too or pass a custom navigate handler.
                                    // Let's assume we update Card next or handle it here via context.
                                    // Actually, let's update DashboardCard or pass a base URL.
                                    basePath={`/project/${projectId}/dashboard`}
                                />
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="p-16 text-center bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-3xl backdrop-blur-md flex flex-col items-center justify-center max-w-2xl mx-auto shadow-lg"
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
                        )}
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

                    <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
                        {[
                            {
                                label: 'Total Dashboards',
                                value: dashboards.length,
                                Icon: BarChart3,
                                color: 'text-lime-400'
                            },
                            {
                                label: 'Updated This Week',
                                value: dashboards.filter(d => {
                                    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
                                    return new Date(d.updatedAt) > weekAgo;
                                }).length,
                                Icon: Clock,
                                color: 'text-cyan-400'
                            },
                        ].map((stat, index) => (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 + index * 0.1 }}
                                className="bg-[var(--color-bg-elevated)] rounded-xl border border-[var(--color-border)] p-6 flex items-center gap-6 hover:bg-[var(--color-hover)] transition-colors shadow-sm"
                            >
                                <div className={`text-4xl ${stat.color} opacity-80`}>
                                    <span>
                                        <stat.Icon className="w-10 h-10" />
                                    </span>
                                </div>
                                <div>
                                    <div className={`text-4xl font-black ${stat.color} leading-none mb-1`}>
                                        {stat.value}
                                    </div>
                                    <div className="text-sm text-[var(--color-text-muted)] font-medium uppercase tracking-wider">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-2xl p-8 w-full max-w-md shadow-2xl relative"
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
                            className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-[var(--color-text-base)] focus:outline-none focus:border-lime-400 transition-colors"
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
                            className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-lg px-4 py-3 text-[var(--color-text-base)] focus:outline-none focus:border-lime-400 transition-colors h-24 resize-none"
                            placeholder="Briefly describe the purpose of this dashboard..."
                        />
                    </div>

                    {error && (
                        <div className="text-rose-400 text-sm bg-rose-400/10 border border-rose-400/20 p-3 rounded-lg">
                            {error}
                        </div>
                    )}

                    <div className="flex justify-end gap-4 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary px-8 py-2 rounded-lg"
                            disabled={!name.trim()}
                        >
                            Create
                        </button>
                    </div>
                </form>
            </motion.div>
        </div>
    );
};

export default OverviewPage;
