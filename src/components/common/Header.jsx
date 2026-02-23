import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useTheme } from '../../context/ThemeContext';

const Header = ({ user, isAuthenticated, onLogin, onLogout }) => {
    const location = useLocation();
    const { theme } = useTheme();
    const accentColor = theme === 'light' ? '#3F32F1' : '#a3e635';

    return (
        <header className="h-16 bg-[var(--color-bg-base)] px-4 flex items-center justify-between sticky top-0 z-[1020] border-b border-[var(--color-border)] transition-colors duration-200">
            {/* React Portal mounting point for DashboardBuilder tools */}
            <div id="builder-header-portal" className="flex-1 flex items-center justify-between pr-4 min-w-0"></div>

            <div className="flex items-center gap-4 ml-auto flex-shrink-0">
                <ThemeToggle />

                {/* User Identity / Login */}
                {isAuthenticated && (
                    <div className="flex items-center gap-3 pl-4 border-l border-[var(--color-border)]">
                        <div className="text-right flex flex-col">
                            <span className="text-sm font-bold text-[var(--color-text-base)] leading-tight">{user?.userName || "Design Team"}</span>
                            <span className="text-[10px] text-[var(--color-text-muted)]">{user?.emailId || "Workspace Member"}</span>
                        </div>
                        <motion.div
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="w-9 h-9 rounded-full flex items-center justify-center overflow-hidden cursor-pointer border-2 border-[var(--color-border)] shadow-lg"
                            style={{ background: accentColor }}
                        >
                            {user?.profileImages?.sizeX40 ? (
                                <img src={user.profileImages.sizeX40} alt="profile" className="w-full h-full object-cover" />
                            ) : (
                                <span className="font-bold" style={{ color: theme === 'light' ? '#ffffff' : '#000000' }}>{user?.userName?.charAt(0) || "D"}</span>
                            )}
                        </motion.div>
                    </div>
                )}

                {/* Logout Button - Only show when user is authenticated */}
                {isAuthenticated && (
                    <button
                        onClick={onLogout}
                        className="p-2 rounded-full hover:bg-red-500/10 text-[var(--color-text-muted)] hover:text-red-400 transition-colors ml-2"
                        title="Logout"
                    >
                        <LogOut className="w-5 h-5" />
                    </button>
                )}
            </div>
        </header>
    );
};

export default Header;
