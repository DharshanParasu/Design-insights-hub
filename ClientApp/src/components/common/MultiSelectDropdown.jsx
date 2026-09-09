import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, CheckSquare, Search, Plus } from 'lucide-react';

/**
 * MultiSelectDropdown - Reusable VoltFlow Multi-select with search, custom value addition, and checkboxes
 */
export const MultiSelectDropdown = ({
    values = [],
    selectedValues = [],
    onToggle,
    placeholder = 'Select values...',
    className = '',
    direction = 'auto', // 'auto' | 'up' | 'down'
    allowCustom = true,
    loading = false
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [dropUp, setDropUp] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const updatePlacement = () => {
        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;

            if (direction === 'up') {
                setDropUp(true);
            } else if (direction === 'down') {
                setDropUp(false);
            } else {
                setDropUp(spaceBelow < 260 && spaceAbove > spaceBelow);
            }
        }
    };

    useEffect(() => {
        if (isOpen) {
            updatePlacement();
            window.addEventListener('resize', updatePlacement);
            window.addEventListener('scroll', updatePlacement, true);
            return () => {
                window.removeEventListener('resize', updatePlacement);
                window.removeEventListener('scroll', updatePlacement, true);
            };
        }
    }, [isOpen, direction]);

    const safeSelected = Array.isArray(selectedValues) ? selectedValues : (selectedValues ? [selectedValues] : []);
    const allOptions = Array.from(new Set([...values, ...safeSelected])).filter(Boolean);
    const filtered = allOptions.filter(v => String(v).toLowerCase().includes(search.toLowerCase()));

    const isUp = direction === 'up' || (direction === 'auto' && dropUp);

    return (
        <div ref={containerRef} className={`relative w-full ${isOpen ? 'z-[60]' : 'z-10'} ${className}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-3 py-2 bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-[var(--color-primary)] rounded-xl text-xs text-[var(--color-text-base)] text-left flex justify-between items-center transition-colors min-h-[34px]"
            >
                <span className="truncate pr-2">
                    {safeSelected.length === 0 ? (
                        <span className="text-[var(--color-text-muted)]">{placeholder}</span>
                    ) : (
                        <span className="font-semibold text-[var(--color-primary)]">
                            {safeSelected.length} selected ({safeSelected.slice(0, 2).join(', ')}{safeSelected.length > 2 ? '...' : ''})
                        </span>
                    )}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: isUp ? 4 : -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: isUp ? 4 : -4 }}
                        className={`absolute left-0 right-0 ${
                            isUp ? 'bottom-full mb-1' : 'top-full mt-1'
                        } bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl shadow-2xl z-[100] max-h-60 flex flex-col overflow-hidden`}
                    >
                        <div className="p-2 border-b border-[var(--color-border)] bg-[var(--color-bg-base)] flex items-center gap-1.5">
                            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] flex-shrink-0" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && search.trim() && allowCustom) {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        if (!safeSelected.includes(search.trim())) {
                                            onToggle(search.trim());
                                        }
                                        setSearch('');
                                    }
                                }}
                                placeholder="Search values or type custom..."
                                className="w-full bg-transparent text-xs text-[var(--color-text-base)] outline-none"
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                            />
                        </div>

                        <div className="overflow-y-auto flex-1 p-1 max-h-40 divide-y divide-[var(--color-border)]/20 custom-scrollbar">
                            {/* Allow adding custom typed value */}
                            {allowCustom && search.trim() && !allOptions.some(o => String(o).toLowerCase() === search.trim().toLowerCase()) && (
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        if (!safeSelected.includes(search.trim())) {
                                            onToggle(search.trim());
                                        }
                                        setSearch('');
                                    }}
                                    className="px-2.5 py-1.5 text-xs rounded-lg cursor-pointer flex items-center gap-2 transition-colors bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-medium hover:bg-[var(--color-primary)]/20 mb-1"
                                >
                                    <Plus className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="truncate">Add custom: <strong className="underline">"{search.trim()}"</strong></span>
                                </div>
                            )}

                            {loading ? (
                                <div className="p-3 text-center text-xs text-[var(--color-text-muted)] italic">
                                    Loading values...
                                </div>
                            ) : filtered.length === 0 && (!allowCustom || !search.trim()) ? (
                                <div className="p-3 text-center text-xs text-[var(--color-text-muted)] italic">
                                    No matching values
                                </div>
                            ) : (
                                filtered.map(v => {
                                    const isSelected = safeSelected.includes(v);
                                    return (
                                        <div
                                            key={v}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onToggle(v);
                                            }}
                                            className={`px-2.5 py-1.5 text-xs rounded-lg cursor-pointer flex items-center gap-2 transition-colors ${
                                                isSelected ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)] font-semibold' : 'hover:bg-[var(--color-bg-surface)] text-[var(--color-text-base)]'
                                            }`}
                                        >
                                            {isSelected ? (
                                                <CheckSquare className="w-3.5 h-3.5 text-[var(--color-primary)] flex-shrink-0" />
                                            ) : (
                                                <div className="w-3.5 h-3.5 border border-[var(--color-border)] rounded-sm flex-shrink-0" />
                                            )}
                                            <span className="truncate">{v}</span>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="p-2 border-t border-[var(--color-border)] bg-[var(--color-bg-base)] flex justify-end">
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsOpen(false);
                                }}
                                className="btn btn-primary !py-1 !px-3 !text-[11px] !min-h-0 cursor-pointer shadow-sm"
                                style={{ color: 'var(--color-primary-fg)' }}
                            >
                                Done
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default MultiSelectDropdown;
