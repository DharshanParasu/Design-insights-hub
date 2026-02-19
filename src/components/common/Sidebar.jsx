import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import {
    ArrowLeft,
    Home,
    Plus,
    LayoutGrid,
    ChevronLeft,
    ChevronRight,
    Settings
} from 'lucide-react';

const Sidebar = ({ user, isCollapsed, toggleCollapse, onConfigure }) => {
    const location = useLocation();
    const { theme } = useTheme();
    const companyLogo = theme === 'dark'
        ? '/Company_primary_lock-up_light_grey_RGB.svg'
        : '/Company_primary_lock-up_black_CMYK.svg';

    const companyMonogram = theme === 'dark'
        ? '/Company_monogram_light_grey_RGB.svg'
        : '/Company_monogram_dark_grey_RGB.svg';

    const match = location.pathname.match(/^\/project\/([^/]+)/);
    const projectId = match ? match[1] : null;

    const menuItems = projectId ? [
        {
            icon: ArrowLeft,
            label: 'All Projects',
            path: '/projects'
        },
        {
            icon: Home,
            label: 'Project Overview',
            path: `/project/${projectId}`
        },
        {
            icon: Plus,
            label: 'Create Dashboard',
            path: `/project/${projectId}/dashboard/new`
        },
    ] : [
        {
            icon: LayoutGrid,
            label: 'Projects',
            path: '/projects'
        },
    ];

    return (
        <aside
            className={`fixed left-0 top-0 bottom-0 flex flex-col gap-4 z-[1030] border-r border-[var(--color-border)] bg-[var(--color-bg-base)] transition-all duration-300 ease-in-out ${isCollapsed ? 'w-16 p-4' : 'w-64 p-6'}`}
        >
            {/* Header / Toggle */}
            <div className={`flex items-center h-[60px] ${isCollapsed ? 'justify-center' : 'justify-between py-4'}`}>
                {!isCollapsed && (
                    <div className="overflow-hidden whitespace-nowrap">
                        <h1 className="text-xl font-black text-[var(--color-text-base)] m-0 tracking-tight">Design Insights <span style={{ color: theme === 'light' ? '#3F32F1' : '#a3e635' }}>Hub</span></h1>
                        <p className="text-[10px] text-[var(--color-text-muted)] uppercase tracking-widest m-0">Platform</p>
                    </div>
                )}

                <button
                    onClick={toggleCollapse}
                    className={`flex items-center justify-center min-w-[24px] p-1 rounded hover:bg-[var(--color-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] transition-colors ${isCollapsed ? '' : 'ml-auto'}`}
                >
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex flex-col gap-1">
                {menuItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    const Icon = item.icon;

                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            title={isCollapsed ? item.label : ''}
                            className="no-underline"
                        >
                            <motion.div
                                whileHover={{ backgroundColor: 'var(--color-hover)' }}
                                whileTap={{ scale: 0.98 }}
                                className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-200 cursor-pointer ${isCollapsed ? 'justify-center px-0' : ''} ${isActive ? 'bg-[var(--color-hover)] text-[var(--color-text-base)] font-bold' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] font-medium'}`}
                            >
                                <div className="min-w-[24px] flex items-center justify-center">
                                    <Icon className="w-5 h-5" style={{ color: isActive ? (theme === 'light' ? '#3F32F1' : '#a3e635') : 'var(--color-text-muted)' }} />
                                </div>
                                {!isCollapsed && <span className="whitespace-nowrap">{item.label}</span>}
                            </motion.div>
                        </Link>
                    );
                })}
            </nav>

            {/* Divider */}
            <div className="h-px bg-[var(--color-border)] my-4" />

            {/* Library Section */}
            {!isCollapsed && (
                <div className="px-4 py-2 text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-widest whitespace-nowrap">
                    Your Library
                </div>
            )}

            {/* User Session Info */}
            {user && (
                <div className={`rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex flex-col mx-2 mb-4 ${isCollapsed ? 'p-3 items-center' : 'p-4 items-start'}`}>
                    {!isCollapsed && <div className="text-xs text-[var(--color-text-muted)] mb-2 whitespace-nowrap">USER SESSION</div>}
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: theme === 'light' ? '#3F32F1' : '#84cc16', boxShadow: theme === 'light' ? '0 0 8px rgba(63,50,241,0.6)' : '0 0 8px rgba(132,204,22,0.6)' }}></div>
                        {!isCollapsed && <span className="text-sm font-medium text-[var(--color-text-base)]">Active</span>}
                    </div>
                </div>
            )}

            {/* Company Logo (bottom of sidebar) */}
            <div className={`mt-auto flex items-center justify-center mb-4 ${isCollapsed ? 'px-2' : 'px-4 py-3 mx-2'}`}>
                <img
                    src={isCollapsed ? companyMonogram : companyLogo}
                    alt="Company"
                    className={`object-contain ${isCollapsed ? 'w-8 h-8' : 'w-full max-w-[140px]'}`}
                />
            </div>
        </aside>
    );
};

export default Sidebar;
