import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import {
    ArrowLeft,
    Home,
    Plus,
    LayoutGrid,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    Box,
    Sliders,
    Database,
    FileText,
    Eye,
    Save,
    Rocket,
    Pencil,
    Trash2,
    LogOut,
    ArrowDownUp,
    CloudDownload,
    CloudUpload,
    RefreshCw,
    Settings,
    ShieldCheck,
} from 'lucide-react';

const Sidebar = ({
    user,
    isCollapsed,
    toggleCollapse,
    // Builder-specific props
    builderPages = [],
    activePageId = null,
    onPageSelect,
    onAddPage,
    onDeletePage,
    onSave,
    onPreview,
    onPublish,
    // Add new builder props
    activeTab = 'components',
    onTabSelect,
    onAddComponent,
    onOpenSources,
    onOpenSettings,
    componentTypes = [],
    onExit,
    // Add new view props
    onRefresh,
    onEditDashboard,
    onExitView,
    onSyncToCloud,
    onLoadFromCloud,
    onCreateDashboard,
}) => {
    const [isComponentsExpanded, setIsComponentsExpanded] = useState(true);
    const location = useLocation();
    const navigate = useNavigate();
    const { theme } = useTheme();

    const accentColor = theme === 'light' ? '#6366f1' : '#a3e635';

    const companyLogo = theme === 'dark'
        ? '/Company_primary_lock-up_light_grey_RGB.svg'
        : '/Company_primary_lock-up_black_CMYK.svg';

    const companyMonogram = theme === 'dark'
        ? '/Company_monogram_light_grey_RGB.svg'
        : '/Company_monogram_dark_grey_RGB.svg';

    // Detect current page type
    const projectMatch = location.pathname.match(/^\/project\/([^/]+)/);
    const projectId = projectMatch ? projectMatch[1] : null;
    const isBuilderPage = location.pathname.includes('/dashboard/new') || location.pathname.includes('/edit');
    const isDashboardView = location.pathname.includes('/dashboard/view/');

    // Get dashboard ID for view/edit pages
    const dashboardMatch = location.pathname.match(/\/dashboard\/(?:edit|view)\/([^/]+)$/);
    const dashboardId = dashboardMatch ? dashboardMatch[1] : null;

    // Define menu items based on current page
    const getMenuItems = () => {
        // BUILDER PAGE
        if (isBuilderPage && projectId) {
            return {
                type: 'builder',
                backAction: {
                    icon: LogOut,
                    label: 'Exit Builder',
                    action: () => onExit ? onExit() : navigate(`/project/${projectId}`)
                },
                sections: [
                    {
                        title: 'BUILDER',
                        items: [
                            {
                                icon: Database,
                                label: 'Data Sources',
                                id: 'datasources',
                                action: () => {
                                    // Action to just open the modal directly, rather than changing sidebar tabs
                                    onOpenSources?.();
                                },
                                isActive: false // It's only a modal trigger now
                            },
                            {
                                icon: Sliders,
                                label: 'Property',
                                id: 'settings',
                                action: () => {
                                    onTabSelect?.('settings');
                                    onOpenSettings?.();
                                },
                                isActive: activeTab === 'settings'
                            },
                            {
                                icon: LayoutGrid,
                                label: 'Components',
                                id: 'components',
                                action: () => {
                                    if (activeTab === 'components') {
                                        setIsComponentsExpanded(!isComponentsExpanded);
                                    } else {
                                        onTabSelect?.('components');
                                        setIsComponentsExpanded(true);
                                    }
                                },
                                isActive: activeTab === 'components',
                                rightIcon: activeTab === 'components' ? (isComponentsExpanded ? ChevronDown : ChevronRight) : null
                            },
                        ]
                    }
                ]
            };
        }

        // DASHBOARD VIEW PAGE
        if (isDashboardView && projectId && dashboardId) {
            return {
                type: 'view',
                backAction: {
                    icon: ArrowLeft,
                    label: 'Exit View',
                    action: () => onExitView ? onExitView() : navigate(`/project/${projectId}`)
                },
                sections: [
                    {
                        title: 'ACTIONS',
                        items: [
                            {
                                icon: RefreshCw,
                                label: 'Refresh',
                                action: () => onRefresh && onRefresh()
                            },
                            {
                                icon: Pencil,
                                label: 'Edit Dashboard',
                                action: () => onEditDashboard ? onEditDashboard() : navigate(`/project/${projectId}/dashboard/edit/${dashboardId}`)
                            },
                        ]
                    }
                ]
            };
        }

        // PROJECT OVERVIEW PAGE
        if (projectId) {
            return {
                type: 'project',
                backAction: {
                    icon: ArrowLeft,
                    label: 'All Projects',
                    path: '/projects'
                },
                sections: [
                    {
                        title: 'PROJECT',
                        items: [
                            { icon: Home, label: 'Overview', path: `/project/${projectId}` },
                            { icon: ShieldCheck, label: 'Model Quality & Health', path: `/project/${projectId}/model-review` },
                            { icon: Settings, label: 'Project Settings', path: `/project/${projectId}/settings` },
                        ]
                    },
                    {
                        title: 'QUICK ACTIONS',
                        items: [
                            { icon: Plus, label: 'New Dashboard', action: () => onCreateDashboard?.(), highlight: true },
                        ]
                    },
                    {
                        title: 'CLOUD SYNC',
                        items: [
                            {
                                icon: CloudDownload,
                                label: 'Load from Cloud',
                                action: () => onLoadFromCloud && onLoadFromCloud()
                            },
                            {
                                icon: CloudUpload,
                                label: 'Sync to Cloud',
                                action: () => onSyncToCloud && onSyncToCloud()
                            },
                        ]
                    }
                ]
            };
        }

        // PROJECTS LIST PAGE (default)
        return {
            type: 'projects',
            sections: [
                {
                    title: 'NAVIGATION',
                    items: [
                        { icon: LayoutGrid, label: 'All Projects', path: '/projects' },
                    ]
                }
            ]
        };
    };

    const menuConfig = getMenuItems();

    const renderMenuItem = (item, index) => {
        const Icon = item.icon;
        const isActive = item.isActive || location.pathname === item.path;

        if (item.action) {
            return (
                <motion.div
                    key={index}
                    onClick={item.action}
                    whileHover={{ backgroundColor: 'var(--color-hover)' }}
                    whileTap={{ scale: 0.98 }}
                    title={isCollapsed ? item.label : ''}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 cursor-pointer ${isCollapsed ? 'justify-center' : ''} ${isActive ? `${item.rightIcon ? '' : 'bg-[var(--color-hover)]'} text-[var(--color-text-base)] font-semibold border-l-2 border-[var(--color-primary)]` : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]'}`}
                >
                    <div className="min-w-[20px] flex items-center justify-center">
                        <Icon className="w-4 h-4" style={{ color: isActive ? accentColor : undefined }} />
                    </div>
                    {!isCollapsed && <span className="text-sm whitespace-nowrap flex-1 text-left">{item.label}</span>}
                    {!isCollapsed && item.rightIcon && (
                        <div className="flex items-center justify-center opacity-70">
                            <item.rightIcon className="w-4 h-4" />
                        </div>
                    )}
                </motion.div>
            );
        }

        if (item.isInfo) {
            // Non-clickable info item
            return (
                <div
                    key={index}
                    title={isCollapsed ? item.label : ''}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[var(--color-text-muted)] ${isCollapsed ? 'justify-center' : ''}`}
                >
                    <div className="min-w-[20px] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                    </div>
                    {!isCollapsed && <span className="text-sm whitespace-nowrap">{item.label}</span>}
                </div>
            );
        }

        if (item.path) {
            return (
                <Link
                    key={index}
                    to={item.path}
                    title={isCollapsed ? item.label : ''}
                    className="no-underline"
                >
                    <motion.div
                        whileHover={{ backgroundColor: 'var(--color-hover)' }}
                        whileTap={{ scale: 0.98 }}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 cursor-pointer ${isCollapsed ? 'justify-center' : ''} ${isActive ? 'bg-[var(--color-hover)] text-[var(--color-text-base)] font-semibold' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]'} ${item.highlight ? 'border border-dashed border-[var(--color-border)]' : ''}`}
                    >
                        <div className="min-w-[20px] flex items-center justify-center">
                            <Icon className="w-4 h-4" style={{ color: isActive || item.highlight ? accentColor : undefined }} />
                        </div>
                        {!isCollapsed && <span className="text-sm whitespace-nowrap">{item.label}</span>}
                    </motion.div>
                </Link>
            );
        }

        return null;
    };

    return (
        <aside
            className={`fixed left-0 top-0 bottom-0 flex flex-col z-[1030] border-r border-[var(--color-border)] bg-[var(--color-bg-base)] transition-all duration-300 ease-in-out ${isCollapsed ? 'w-16 px-2 py-4' : 'w-60 px-4 py-5'}`}
        >
            {/* Header / Logo */}
            <div className={`flex items-center h-[50px] mb-4 ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
                {!isCollapsed && (
                    <div className="overflow-hidden whitespace-nowrap">
                        <h1 className="text-lg font-bold text-[var(--color-text-base)] m-0 tracking-tight">
                            Design Insights <span style={{ color: accentColor }}>Hub</span>
                        </h1>
                    </div>
                )}
                <button
                    onClick={toggleCollapse}
                    className={`flex items-center justify-center w-7 h-7 rounded-md hover:bg-[var(--color-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] transition-colors ${isCollapsed ? '' : 'ml-auto'}`}
                >
                    {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
            </div>

            {/* Back/Exit Action */}
            {menuConfig.backAction && (
                <>
                    {menuConfig.backAction.path ? (
                        <Link to={menuConfig.backAction.path} className="no-underline">
                            <motion.div
                                whileHover={{ backgroundColor: 'var(--color-hover)' }}
                                whileTap={{ scale: 0.98 }}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] cursor-pointer mb-4 ${isCollapsed ? 'justify-center' : ''}`}
                            >
                                <menuConfig.backAction.icon className="w-4 h-4" />
                                {!isCollapsed && <span className="text-sm">{menuConfig.backAction.label}</span>}
                            </motion.div>
                        </Link>
                    ) : (
                        <motion.div
                            onClick={menuConfig.backAction.action}
                            whileHover={{ backgroundColor: 'var(--color-hover)' }}
                            whileTap={{ scale: 0.98 }}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] cursor-pointer mb-4 ${isCollapsed ? 'justify-center' : ''}`}
                        >
                            <menuConfig.backAction.icon className="w-4 h-4" />
                            {!isCollapsed && <span className="text-sm">{menuConfig.backAction.label}</span>}
                        </motion.div>
                    )}
                    <div className="h-px bg-[var(--color-border)] mb-4" />
                </>
            )}

            {/* Menu Sections */}
            <nav className="flex flex-col gap-4 flex-1 overflow-y-auto">
                {menuConfig.sections?.map((section, sIdx) => (
                    <div key={sIdx}>
                        {!isCollapsed && section.title && (
                            <div className="px-3 py-1 text-[10px] text-[var(--color-text-muted)] font-semibold uppercase tracking-wider mb-2">
                                {section.title}
                            </div>
                        )}
                        <div className="flex flex-col gap-1">
                            {section.items.map((item, iIdx) => renderMenuItem(item, `${sIdx}-${iIdx}`))}
                        </div>
                    </div>
                ))}

                {/* Builder Components List Section */}
                {menuConfig.type === 'builder' && activeTab === 'components' && isComponentsExpanded && !isCollapsed && componentTypes.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="px-2 py-1 flex flex-col gap-1.5 ml-2 border-l border-[var(--color-border)]"
                    >
                        {componentTypes.map((compType) => {
                            const CompIcon = compType.icon;
                            return (
                                <motion.button
                                    key={compType.type}
                                    whileHover={{ x: 4, backgroundColor: 'var(--color-bg-elevated)' }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => onAddComponent?.(compType.type)}
                                    className="flex items-center gap-3 px-3 py-2 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] transition-all text-xs text-left"
                                >
                                    <CompIcon className="w-3.5 h-3.5" />
                                    <span>{compType.label}</span>
                                </motion.button>
                            );
                        })}
                    </motion.div>
                )}

                {/* Builder Pages Section */}
                {menuConfig.type === 'builder' && builderPages.length > 0 && (
                    <div>
                        {!isCollapsed && (
                            <div className="px-3 py-1 text-[10px] text-[var(--color-text-muted)] font-semibold uppercase tracking-wider mb-2">
                                PAGES
                            </div>
                        )}
                        <div className="flex flex-col gap-1">
                            {builderPages.map((page, idx) => (
                                <motion.div
                                    key={page.id}
                                    onClick={() => onPageSelect?.(page.id)}
                                    whileHover={{ backgroundColor: 'var(--color-hover)' }}
                                    whileTap={{ scale: 0.98 }}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer group ${isCollapsed ? 'justify-center' : ''} ${activePageId === page.id ? 'bg-[var(--color-hover)] text-[var(--color-text-base)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]'}`}
                                >
                                    <FileText className="w-4 h-4" style={{ color: activePageId === page.id ? accentColor : undefined }} />
                                    {!isCollapsed && (
                                        <>
                                            <span className="text-sm flex-1 truncate">{page.name || `Page ${idx + 1}`}</span>
                                            {builderPages.length > 1 && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); onDeletePage?.(page.id); }}
                                                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
                                                >
                                                    <Trash2 className="w-3 h-3" />
                                                </button>
                                            )}
                                        </>
                                    )}
                                </motion.div>
                            ))}
                            {/* Add Page Button */}
                            <motion.div
                                onClick={onAddPage}
                                whileHover={{ backgroundColor: 'var(--color-hover)' }}
                                whileTap={{ scale: 0.98 }}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] border border-dashed border-[var(--color-border)] ${isCollapsed ? 'justify-center' : ''}`}
                            >
                                <Plus className="w-4 h-4" />
                                {!isCollapsed && <span className="text-sm">Add Page</span>}
                            </motion.div>
                        </div>
                    </div>
                )}
            </nav>

            {/* Builder Actions */}
            {menuConfig.type === 'builder' && (
                <div className="pt-4 border-t border-[var(--color-border)] mt-4">
                    {!isCollapsed && (
                        <div className="px-3 py-1 text-[10px] text-[var(--color-text-muted)] font-semibold uppercase tracking-wider mb-2">
                            ACTIONS
                        </div>
                    )}
                    <div className="flex flex-col gap-2">
                        <motion.button
                            onClick={onPreview}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] border border-[var(--color-border)] cursor-pointer ${isCollapsed ? 'justify-center' : ''}`}
                        >
                            <Eye className="w-4 h-4" />
                            {!isCollapsed && <span className="text-sm">Preview</span>}
                        </motion.button>
                        <motion.button
                            onClick={onSave}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] border border-[var(--color-border)] cursor-pointer ${isCollapsed ? 'justify-center' : ''}`}
                        >
                            <Save className="w-4 h-4" />
                            {!isCollapsed && <span className="text-sm">Save</span>}
                        </motion.button>
                        <motion.button
                            onClick={onPublish}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            style={{ backgroundColor: accentColor }}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg ${theme === 'light' ? 'text-white' : 'text-black'} font-medium cursor-pointer ${isCollapsed ? 'justify-center' : ''}`}
                        >
                            <Rocket className="w-4 h-4" />
                            {!isCollapsed && <span className="text-sm">Publish</span>}
                        </motion.button>
                    </div>
                </div>
            )}

            {/* Session Status - Example of sticking to bottom */}
            {(menuConfig.type !== 'builder' && menuConfig.type !== 'view') && (
                <div className="border-t border-[var(--color-border)] p-4">
                    <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] ${isCollapsed ? 'justify-center' : ''}`}>
                        <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></div>
                        {!isCollapsed && <span className="text-sm text-[var(--color-text-muted)]">Session Active</span>}
                    </div>
                </div>
            )}

            {/* Company Logo */}
            <div className={`mt-4 flex items-center justify-center ${isCollapsed ? '' : 'px-2'}`}>
                <img
                    src={isCollapsed ? companyMonogram : companyLogo}
                    alt="Company"
                    className={`object-contain ${isCollapsed ? 'w-8 h-8' : 'w-full max-w-[120px]'}`}
                />
            </div>
        </aside>
    );
};

export default Sidebar;
