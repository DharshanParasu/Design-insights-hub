import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { Settings, LogOut } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useTheme } from '../../context/ThemeContext';

const Header = ({ user, isAuthenticated, onLogin, onLogout, onConfigure }) => {
    const location = useLocation();
    const { theme } = useTheme();
    const accentColor = theme === 'light' ? '#3F32F1' : '#a3e635';

    return (
        <header className="h-16 bg-[var(--color-bg-base)] px-8 flex items-center justify-between sticky top-0 z-[1020] border-b border-[var(--color-border)] transition-colors duration-200">
            <div className="flex items-center gap-4 ml-auto">
                {/* Only show these controls when authenticated */}
                {user && (
                    <>
                        <button
                            onClick={onConfigure}
                            className="p-2 rounded-full hover:bg-[var(--color-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] transition-colors"
                            title="Settings"
                        >
                            <Settings className="w-5 h-5" />
                        </button>
                        <ThemeToggle />
                    </>
                )}

                {/* User Identity / Login */}
                {user ? (
                    <div className="flex items-center gap-3 pl-4 border-l border-[var(--color-border)]">
                        <div className="text-right flex flex-col">
                            <span className="text-sm font-bold text-[var(--color-text-base)] leading-tight">{user.userName}</span>
                            <span className="text-[10px] text-[var(--color-text-muted)]">{user.emailId}</span>
                        </div>
                        <motion.div
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="w-9 h-9 rounded-full flex items-center justify-center overflow-hidden cursor-pointer border-2 border-[var(--color-border)] shadow-lg"
                            style={{ background: accentColor }}
                        >
                            {user.profileImages?.sizeX40 ? (
                                <img src={user.profileImages.sizeX40} alt="profile" className="w-full h-full object-cover" />
                            ) : (
                                <span className="font-bold" style={{ color: theme === 'light' ? '#ffffff' : '#000000' }}>{user.userName?.charAt(0)}</span>
                            )}
                        </motion.div>
                    </div>
                ) : isAuthenticated ? (
                    <div className="flex items-center gap-2 pl-4 border-l border-[var(--color-border)]">
                        <div className="w-3 h-3 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: accentColor, borderTopColor: 'transparent' }}></div>
                        <span className="text-xs text-[var(--color-text-muted)] animate-pulse">Loading Profile...</span>
                    </div>
                ) : (
                    <ThemeToggle />
                )}

                {/* Logout Button - Only show when user is authenticated */}
                {user && (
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
