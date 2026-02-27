import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { storageService } from '../../services/storageService';
import iTwinService from '../../services/iTwinService';
import { Plus, X, Trash2, ArrowRight, Box, Search, LayoutGrid, List, ChevronDown } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

// ── Custom themed dropdown (avoids native OS popup) ──────────────────
const CustomSelect = ({ value, onChange, options, placeholder, disabled }) => {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const handleClick = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const selected = options.find(o => o.value === value);

    return (
        <div ref={ref} className="relative w-full">
            <button
                type="button"
                onClick={() => !disabled && setOpen(o => !o)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-[var(--color-border)] text-[var(--color-text-base)] transition-colors"
                style={{
                    background: 'var(--color-bg-elevated)',
                    opacity: disabled ? 0.5 : 1,
                    cursor: disabled ? 'not-allowed' : 'pointer'
                }}
            >
                <span className={selected ? 'text-[var(--color-text-base)]' : 'text-[var(--color-text-muted)]'}>
                    {selected ? selected.label : placeholder}
                </span>
                <ChevronDown className={`w-4 h-4 text-[var(--color-text-muted)] transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.ul
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.15 }}
                        className="absolute z-50 mt-1 w-full rounded-xl border border-[var(--color-border)] shadow-2xl overflow-auto max-h-56 py-1"
                        style={{ background: 'var(--color-bg-elevated)', backdropFilter: 'none' }}
                    >
                        {options.map(opt => (
                            <motion.li
                                key={opt.value}
                                onClick={() => { onChange(opt.value); setOpen(false); }}
                                className="px-4 py-2.5 text-sm cursor-pointer transition-colors"
                                whileHover={{
                                    backgroundColor: 'var(--color-bg-highlight)',
                                    color: 'var(--color-hover-text)'
                                }}
                                style={{
                                    background: opt.value === value ? 'var(--color-bg-highlight)' : 'transparent',
                                    color: opt.value === value ? 'var(--color-hover-text)' : 'var(--color-text-base)'
                                }}
                            >
                                {opt.label}
                            </motion.li>
                        ))}
                    </motion.ul>
                )}
            </AnimatePresence>
        </div>
    );
};

const ProjectsPage = () => {
    const navigate = useNavigate();
    const { theme } = useTheme();
    const accent = theme === 'light' ? '#3F32F1' : '#ccf655';
    const accentRgba = theme === 'light' ? 'rgba(63,50,241,0.3)' : 'rgba(204,246,85,0.3)';

    const [projects, setProjects] = useState([]);
    const [isCreating, setIsCreating] = useState(false);
    const [isLoadingITwin, setIsLoadingITwin] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState('list'); // 'list' | 'tile'

    // Form State
    const [iTwins, setITwins] = useState([]);
    const [selectedITwinId, setSelectedITwinId] = useState('');
    const [projectName, setProjectName] = useState('');

    useEffect(() => {
        storageService.createSampleDashboards();
        loadProjects();
    }, []);

    const loadProjects = () => {
        const data = storageService.getProjects();
        setProjects(data);
    };

    const handleStartCreate = async () => {
        setIsCreating(true);
        setIsLoadingITwin(true);
        try {
            const data = await iTwinService.getITwins();
            setITwins(data);
        } catch (error) {
            console.error('Failed to fetch iTwins', error);
        } finally {
            setIsLoadingITwin(false);
        }
    };

    const handleCreateProject = async (e) => {
        e.preventDefault();
        if (!selectedITwinId) return;

        const iTwin = iTwins.find(t => t.id === selectedITwinId);
        const name = projectName.trim() || iTwin?.displayName || iTwin?.name || selectedITwinId;

        const newProject = {
            id: crypto.randomUUID(),
            name,
            iTwinId: selectedITwinId,
            hubName: 'Bentley iTwin',
            accProjectId: selectedITwinId, // reuse field for compatibility
        };

        storageService.saveProject(newProject);
        loadProjects();
        setIsCreating(false);
        resetForm();
    };

    const resetForm = () => {
        setSelectedITwinId('');
        setProjectName('');
        setITwins([]);
    };

    const handleDeleteProject = (e, id) => {
        e.stopPropagation();
        if (confirm('Are you sure? This will delete all dashboards in this project.')) {
            storageService.deleteProject(id);
            loadProjects();
        }
    };

    const filteredProjects = projects.filter(p =>
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.hubName?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-[1200px] mx-auto p-8"
        >
            {/* Header Row */}
            <div className="flex justify-between items-center mb-10">
                <div>
                    <h1 className="text-4xl font-black text-[var(--color-text-base)] tracking-tight mb-2">My Projects</h1>
                    <p className="text-[var(--color-text-muted)]">Manage your analytics projects</p>
                </div>

                {!isCreating && (
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleStartCreate}
                        className="btn btn-primary"
                        style={{ boxShadow: `0 0 25px ${accentRgba}` }}
                    >
                        <Plus className="w-5 h-5" />
                        New Project
                    </motion.button>
                )}
            </div>

            {/* Search + View Toggle Row */}
            <div className="flex items-center gap-3 mb-8">
                <div className="relative flex-1 group">
                    <input
                        type="text"
                        placeholder="Search for project..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-base)] placeholder-[var(--color-text-muted)] focus:outline-none transition-all"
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

            {/* Link New Project Form */}
            <AnimatePresence>
                {isCreating && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="mb-10 overflow-hidden"
                    >
                        <div className="rounded-2xl p-8 border shadow-lg"
                            style={{ background: 'var(--color-bg-elevated)', borderColor: accentRgba, boxShadow: `0 0 30px ${accentRgba}` }}>
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold text-[var(--color-text-base)]">Link New Project</h3>
                                <button onClick={() => setIsCreating(false)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]">
                                    <X className="w-6 h-6" />
                                </button>
                            </div>

                            <form onSubmit={handleCreateProject} className="max-w-xl">
                                <div className="space-y-8">
                                    <div className="flex flex-col gap-3">
                                        <label className="block text-sm font-medium text-[var(--color-text-muted)]">Select iTwin Project</label>
                                        <CustomSelect
                                            value={selectedITwinId}
                                            onChange={(val) => setSelectedITwinId(val)}
                                            options={iTwins.map(t => ({ value: t.id, label: t.displayName || t.name || t.id }))}
                                            placeholder={isLoadingITwin ? 'Loading iTwins…' : 'Select an iTwin…'}
                                            disabled={isLoadingITwin}
                                        />
                                    </div>

                                    <div className="flex flex-col gap-3">
                                        <label className="block text-sm font-medium text-[var(--color-text-muted)]">Custom Name (optional)</label>
                                        <input
                                            type="text"
                                            placeholder="Override project display name…"
                                            value={projectName}
                                            onChange={(e) => setProjectName(e.target.value)}
                                            className="w-full px-4 py-3 rounded-xl border border-[var(--color-border)] text-[var(--color-text-base)] bg-[var(--color-bg-elevated)] placeholder-[var(--color-text-muted)] focus:outline-none transition-all"
                                        />
                                    </div>

                                    <div className="pt-4 flex gap-4">
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            type="submit"
                                            disabled={!selectedITwinId}
                                            className="btn btn-primary"
                                            style={{ boxShadow: `0 0 25px ${accentRgba}` }}
                                        >
                                            Add Project
                                        </motion.button>
                                        <motion.button
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            type="button"
                                            onClick={() => setIsCreating(false)}
                                            className="btn btn-secondary"
                                        >
                                            Cancel
                                        </motion.button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Project List / Grid */}
            {filteredProjects.length > 0 ? (
                viewMode === 'tile' ? (
                    /* ── TILE VIEW ─────────────────────────────── */
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-6">
                        {filteredProjects.map((project, index) => (
                            <motion.div
                                key={project.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.05 }}
                                onClick={() => navigate(`/project/${project.id}`)}
                                className="bg-[var(--color-bg-elevated)] rounded-xl border border-[var(--color-border)] p-0 group cursor-pointer transition-all duration-300 hover:-translate-y-1 relative shadow-lg overflow-hidden"
                                onMouseEnter={e => e.currentTarget.style.borderColor = `${accent}80`}
                                onMouseLeave={e => e.currentTarget.style.borderColor = ''}
                            >
                                <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={(e) => handleDeleteProject(e, project.id)}
                                        className="p-2 rounded-lg bg-[#ef444420] text-red-400 hover:bg-[#ef4444] hover:text-white transition-colors border border-red-500/20"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>

                                <div className="h-40 bg-[var(--color-bg-highlight)] relative overflow-hidden flex items-center justify-center border-b border-[var(--color-border)]">
                                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                                    <Box className="w-16 h-16 group-hover:scale-110 transition-transform duration-500" style={{ color: accent }} />
                                </div>

                                <div className="p-6">
                                    <h3
                                        className="text-xl font-bold text-[var(--color-text-base)] mb-2 transition-colors"
                                        onMouseEnter={e => e.currentTarget.style.color = accent}
                                        onMouseLeave={e => e.currentTarget.style.color = ''}
                                    >
                                        {project.name}
                                    </h3>
                                    <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)] uppercase tracking-widest font-mono mb-4">
                                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: accent }}></span>
                                        {project.hubName}
                                    </div>
                                    <div className="flex items-center justify-between text-sm text-[var(--color-text-muted)] border-t border-[var(--color-border)] pt-4 mt-4">
                                        <span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span>
                                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                ) : (
                    /* ── LIST VIEW ─────────────────────────────── */
                    <div className="flex flex-col gap-2">
                        {filteredProjects.map((project, index) => (
                            <motion.div
                                key={project.id}
                                initial={{ opacity: 0, x: -16 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.04 }}
                                onClick={() => navigate(`/project/${project.id}`)}
                                className="group flex items-center gap-5 px-5 py-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] cursor-pointer transition-all duration-200 hover:shadow-md"
                                onMouseEnter={e => e.currentTarget.style.borderColor = `${accent}80`}
                                onMouseLeave={e => e.currentTarget.style.borderColor = ''}
                            >
                                {/* Icon */}
                                <div
                                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                                    style={{ background: `${accent}18` }}
                                >
                                    <Box className="w-5 h-5" style={{ color: accent }} />
                                </div>

                                {/* Name + Hub */}
                                <div className="flex-1 min-w-0">
                                    <h3
                                        className="text-base font-semibold text-[var(--color-text-base)] truncate transition-colors"
                                        onMouseEnter={e => e.currentTarget.style.color = accent}
                                        onMouseLeave={e => e.currentTarget.style.color = ''}
                                    >
                                        {project.name}
                                    </h3>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: accent }}></span>
                                        <span className="text-xs text-[var(--color-text-muted)] font-mono truncate">{project.hubName}</span>
                                    </div>
                                </div>

                                {/* Updated date */}
                                <span className="text-xs text-[var(--color-text-muted)] flex-shrink-0 hidden sm:block">
                                    Updated {new Date(project.updatedAt).toLocaleDateString()}
                                </span>

                                {/* Delete */}
                                <button
                                    onClick={(e) => handleDeleteProject(e, project.id)}
                                    className="opacity-0 group-hover:opacity-100 p-2 rounded-lg bg-[#ef444420] text-red-400 hover:bg-[#ef4444] hover:text-white transition-all flex-shrink-0"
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
                <div className="text-center py-20 opacity-50">
                    <div className="text-6xl mb-4 flex justify-center">
                        <Box className="w-20 h-20 text-[var(--color-text-muted)]" />
                    </div>
                    <h3 className="text-2xl font-bold text-[var(--color-text-base)] mb-2">
                        {searchQuery ? 'No matching projects' : 'No Projects Yet'}
                    </h3>
                    <p className="text-[var(--color-text-muted)]">
                        {searchQuery ? `No projects matching "${searchQuery}"` : 'Create a new project to get started'}
                    </p>
                </div>
            )}
        </motion.div>
    );
};

export default ProjectsPage;
