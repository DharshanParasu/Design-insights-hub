import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, Search, Plus } from 'lucide-react';

/**
 * ThemedSelect - Reusable VoltFlow Custom Select Dropdown
 * Replaces raw OS-native HTML <select> elements across the entire app.
 */
export const ThemedSelect = ({
    value,
    onChange,
    options = [],
    placeholder = 'Select...',
    disabled = false,
    className = '',
    buttonClassName = '',
    minWidth = '0',
    searchable = false,
    direction = 'auto', // 'auto' | 'up' | 'down'
    creatable = false
}) => {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [dropUp, setDropUp] = useState(false);
    const [alignRight, setAlignRight] = useState(false);
    const ref = useRef(null);

    useEffect(() => {
        const handleClick = (e) => {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
                setSearch('');
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const updatePlacement = () => {
        if (ref.current) {
            const rect = ref.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const spaceRight = window.innerWidth - rect.right;

            if (direction === 'up') {
                setDropUp(true);
            } else if (direction === 'down') {
                setDropUp(false);
            } else {
                // Find nearest scrollable or overflow-clipped parent container
                let parent = ref.current.parentElement;
                let parentSpaceBelow = spaceBelow;
                let parentSpaceAbove = spaceAbove;

                while (parent && parent !== document.body) {
                    const style = window.getComputedStyle(parent);
                    const overflowStyle = style.overflow + style.overflowY + style.overflowX;
                    if (/(auto|scroll|hidden)/.test(overflowStyle)) {
                        const parentRect = parent.getBoundingClientRect();
                        parentSpaceBelow = Math.min(parentSpaceBelow, parentRect.bottom - rect.bottom);
                        parentSpaceAbove = Math.min(parentSpaceAbove, rect.top - parentRect.top);
                    }
                    parent = parent.parentElement;
                }

                // If less than 240px below in window OR parent, and there is more space above, open upwards
                const shouldDropUp = (spaceBelow < 250 || parentSpaceBelow < 230) && (spaceAbove > 150 || parentSpaceAbove > parentSpaceBelow);
                setDropUp(shouldDropUp);
            }

            // Align dropdown to right edge if close to right margin of window or container
            let parent = ref.current.parentElement;
            let parentSpaceRight = spaceRight;
            while (parent && parent !== document.body) {
                const style = window.getComputedStyle(parent);
                if (/(auto|scroll|hidden)/.test(style.overflow + style.overflowX)) {
                    const parentRect = parent.getBoundingClientRect();
                    parentSpaceRight = Math.min(parentSpaceRight, parentRect.right - rect.right);
                }
                parent = parent.parentElement;
            }
            setAlignRight(spaceRight < 180 || parentSpaceRight < 100);
        }
    };

    useEffect(() => {
        if (open) {
            updatePlacement();
            window.addEventListener('resize', updatePlacement);
            window.addEventListener('scroll', updatePlacement, true);
            return () => {
                window.removeEventListener('resize', updatePlacement);
                window.removeEventListener('scroll', updatePlacement, true);
            };
        }
    }, [open, direction]);

    // Format options if they are simple strings or objects
    const normalizedOptions = options.map(opt =>
        typeof opt === 'object' && opt !== null && 'value' in opt ? opt : { value: opt, label: String(opt) }
    );

    const isSearchActive = searchable || creatable;
    const filtered = isSearchActive && search
        ? normalizedOptions.filter(o => String(o.label).toLowerCase().includes(search.toLowerCase()))
        : normalizedOptions;

    const selected = normalizedOptions.find(o => String(o.value) === String(value));
    const hasExactMatch = normalizedOptions.some(o =>
        String(o.label).toLowerCase() === search.trim().toLowerCase() || String(o.value).toLowerCase() === search.trim().toLowerCase()
    );

    const isUp = direction === 'up' || (direction === 'auto' && dropUp);

    return (
        <div ref={ref} className={`relative ${open ? 'z-[60]' : 'z-10'} ${className}`} style={minWidth && minWidth !== '0' ? { minWidth } : undefined}>
            <button
                type="button"
                onClick={() => !disabled && setOpen(prev => !prev)}
                disabled={disabled}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-base)] text-xs font-medium transition-all hover:border-[var(--color-border-hover)] focus:outline-none focus:border-[var(--color-primary)] ${buttonClassName} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
                <span className={`truncate text-left ${selected || value ? 'text-[var(--color-text-base)]' : 'text-[var(--color-text-muted)]'}`}>
                    {selected ? (
                        selected.icon ? (
                            <span className="inline-flex items-center gap-1.5">{selected.icon}{selected.label}</span>
                        ) : selected.label
                    ) : (value || placeholder)}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-[var(--color-text-muted)] flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: isUp ? 4 : -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: isUp ? 4 : -4 }}
                        transition={{ duration: 0.15 }}
                        className={`absolute z-[100] ${alignRight ? 'right-0' : 'left-0'} w-full min-w-[170px] max-w-[340px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-2xl overflow-hidden py-1 text-xs ${
                            isUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                        }`}
                    >
                        {isSearchActive && (
                            <div className="p-2 border-b border-[var(--color-border)] bg-[var(--color-bg-base)] flex items-center gap-1.5">
                                <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] flex-shrink-0" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && creatable && search.trim()) {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            onChange(search.trim());
                                            setOpen(false);
                                            setSearch('');
                                        }
                                    }}
                                    placeholder={creatable ? 'Search or enter custom...' : 'Search...'}
                                    className="w-full bg-transparent text-xs text-[var(--color-text-base)] outline-none"
                                    onClick={(e) => e.stopPropagation()}
                                    autoFocus
                                />
                            </div>
                        )}

                        <div className="max-h-52 overflow-y-auto custom-scrollbar divide-y divide-[var(--color-border)]/20">
                            {/* Creatable custom value option */}
                            {creatable && search.trim() && !hasExactMatch && (
                                <div
                                    onClick={() => {
                                        onChange(search.trim());
                                        setOpen(false);
                                        setSearch('');
                                    }}
                                    className="px-3 py-2 cursor-pointer transition-colors bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-medium hover:bg-[var(--color-primary)]/20 flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="truncate">Use custom: <strong className="underline">"{search.trim()}"</strong></span>
                                </div>
                            )}

                            {filtered.length === 0 && (!creatable || !search.trim()) ? (
                                <div className="px-3 py-2 text-xs text-[var(--color-text-muted)] italic text-center">
                                    No options found
                                </div>
                            ) : (
                                filtered.map(opt => {
                                    const isSelected = String(opt.value) === String(value);
                                    return (
                                        <div
                                            key={opt.value}
                                            onClick={() => {
                                                onChange(opt.value);
                                                setOpen(false);
                                                setSearch('');
                                            }}
                                            className={`px-3 py-2 cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                                                isSelected
                                                    ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)] font-semibold'
                                                    : 'text-[var(--color-text-base)] hover:bg-[var(--color-hover)]'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 truncate">
                                                {opt.icon && <span className="flex-shrink-0">{opt.icon}</span>}
                                                <span className="truncate">{opt.label}</span>
                                            </div>
                                            {isSelected && <Check className="w-3.5 h-3.5 text-[var(--color-primary)] flex-shrink-0" />}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default ThemedSelect;
