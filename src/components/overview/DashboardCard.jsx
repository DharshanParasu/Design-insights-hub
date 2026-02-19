import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { storageService } from '../../services/storageService';
import { LayoutGrid, Edit2, Trash2 } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const DashboardCard = ({ dashboard, onDelete, basePath = '/dashboard' }) => {
    const { accent } = useTheme();
    const navigate = useNavigate();

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now - date);
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Today';
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        return `${Math.floor(diffDays / 30)} months ago`;
    };

    const handleDelete = (e) => {
        e.stopPropagation();
        if (window.confirm(`Delete "${dashboard.name}"?`)) {
            storageService.deleteDashboard(dashboard.id);
            onDelete();
        }
    };

    return (
        <motion.div
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate(`${basePath}/view/${dashboard.id}`)}
            className="group relative bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl overflow-hidden cursor-pointer transition-all duration-300 shadow-lg"
        >
            {/* Thumbnail / Header Area */}
            <div className="h-28 bg-[var(--color-bg-highlight)] flex items-center justify-center relative overflow-hidden border-b border-[var(--color-border)]">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 group-hover:opacity-20 transition-opacity"></div>
                <div className="text-3xl group-hover:scale-110 transition-transform duration-500" style={{ color: accent }}>
                    {dashboard.thumbnail || <LayoutGrid className="w-10 h-10" />}
                </div>

                {/* Edit/Delete Overlay */}
                <div className="absolute top-4 right-4 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            navigate(`${basePath}/edit/${dashboard.id}`);
                        }}
                        className="p-2 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] transition-colors"
                        title="Edit Dashboard"
                    >
                        <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                        onClick={handleDelete}
                        className="p-2 rounded-lg bg-[#ef444420] text-red-400 hover:bg-[#ef4444] hover:text-white transition-colors border border-red-500/20"
                        title="Delete Dashboard"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Content Area */}
            <div className="p-4">
                <h3 className="text-lg font-bold text-[var(--color-text-base)] mb-1 truncate group-hover:text-[var(--color-text-base)]">
                    {dashboard.name}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)] line-clamp-2 mb-3 h-8 overflow-hidden">
                    {dashboard.description || 'No description provided for this dashboard insights.'}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)]">
                    <div className="flex items-center gap-2 text-[10px] text-[var(--color-text-muted)] font-mono uppercase tracking-widest">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: accent }}></span>
                        {dashboard.components?.length || 0} Widgets
                    </div>
                    <span className="text-[10px] text-[var(--color-text-muted)] font-medium">
                        {formatDate(dashboard.updatedAt)}
                    </span>
                </div>
            </div>
        </motion.div>
    );
};

export default DashboardCard;
