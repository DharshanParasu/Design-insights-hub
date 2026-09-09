import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check, X, Plus } from 'lucide-react';

/**
 * ThemedCombobox - Reusable VoltFlow Combobox / Editable Select
 * Allows BOTH free-text input and selecting from a model properties/values dropdown.
 */
export const ThemedCombobox = ({
    value = '',
    onChange,
    options = [],
    placeholder = 'Select or type value...',
    disabled = false,
    className = '',
    inputClassName = '',
    direction = 'auto', // 'auto' | 'up' | 'down'
    allowCustom = true,
    style = {}
}) => {
    const [open, setOpen] = useState(false);
    const [inputValue, setInputValue] = useState(String(value ?? ''));
    const [dropUp, setDropUp] = useState(false);
    const [alignRight, setAlignRight] = useState(false);
    const containerRef = useRef(null);
    const inputRef = useRef(null);

    // Keep internal input in sync with external value
    useEffect(() => {
        setInputValue(String(value ?? ''));
    }, [value]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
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
            const spaceRight = window.innerWidth - rect.right;

            if (direction === 'up') {
                setDropUp(true);
            } else if (direction === 'down') {
                setDropUp(false);
            } else {
                let parent = containerRef.current.parentElement;
                let parentSpaceBelow = spaceBelow;
                let parentSpaceAbove = spaceAbove;

                while (parent && parent !== document.body) {
                    const compStyle = window.getComputedStyle(parent);
                    const overflowStyle = compStyle.overflow + compStyle.overflowY + compStyle.overflowX;
                    if (/(auto|scroll|hidden)/.test(overflowStyle)) {
                        const parentRect = parent.getBoundingClientRect();
                        parentSpaceBelow = Math.min(parentSpaceBelow, parentRect.bottom - rect.bottom);
                        parentSpaceAbove = Math.min(parentSpaceAbove, rect.top - parentRect.top);
                    }
                    parent = parent.parentElement;
                }

                const shouldDropUp = (spaceBelow < 240 || parentSpaceBelow < 220) && (spaceAbove > 140 || parentSpaceAbove > parentSpaceBelow);
                setDropUp(shouldDropUp);
            }

            let parent = containerRef.current.parentElement;
            let parentSpaceRight = spaceRight;
            while (parent && parent !== document.body) {
                const compStyle = window.getComputedStyle(parent);
                if (/(auto|scroll|hidden)/.test(compStyle.overflow + compStyle.overflowX)) {
                    const parentRect = parent.getBoundingClientRect();
                    parentSpaceRight = Math.min(parentSpaceRight, parentRect.right - rect.right);
                }
                parent = parent.parentElement;
            }
            setAlignRight(spaceRight < 160 || parentSpaceRight < 90);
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
        typeof opt === 'object' && opt !== null && 'value' in opt ? opt : { value: String(opt), label: String(opt) }
    );

    const query = inputValue.trim().toLowerCase();
    const filtered = normalizedOptions.filter(o =>
        String(o.label).toLowerCase().includes(query)
    );

    const hasExactMatch = normalizedOptions.some(o =>
        String(o.label).toLowerCase() === query || String(o.value).toLowerCase() === query
    );

    const handleInputChange = (e) => {
        const nextVal = e.target.value;
        setInputValue(nextVal);
        onChange?.(nextVal);
        if (!open && normalizedOptions.length > 0) {
            setOpen(true);
        }
    };

    const handleSelectOption = (opt) => {
        const selectedVal = String(opt.value);
        setInputValue(selectedVal);
        onChange?.(selectedVal);
        setOpen(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            setOpen(false);
        } else if (e.key === 'Escape') {
            setOpen(false);
        } else if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
        }
    };

    const handleClear = (e) => {
        e.stopPropagation();
        setInputValue('');
        onChange?.('');
        inputRef.current?.focus();
    };

    const isUp = direction === 'up' || (direction === 'auto' && dropUp);

    return (
        <div
            ref={containerRef}
            className={`relative ${open ? 'z-[60]' : 'z-10'} ${className}`}
            style={{ minWidth: '120px', width: '100%', ...style }}
        >
            <div className="relative flex items-center w-full">
                <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={handleInputChange}
                    onFocus={() => {
                        if (normalizedOptions.length > 0) setOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    disabled={disabled}
                    placeholder={placeholder}
                    className={`w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl pl-3 pr-14 py-2 text-xs text-[var(--color-text-base)] outline-none transition-colors focus:border-[var(--color-primary)] ${
                        disabled ? 'opacity-50 cursor-not-allowed' : ''
                    } ${inputClassName}`}
                />

                {/* Clear and Dropdown Toggle Controls */}
                <div className="absolute right-1.5 flex items-center gap-1">
                    {inputValue && !disabled && (
                        <button
                            type="button"
                            onClick={handleClear}
                            className="p-1 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                            title="Clear value"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    )}
                    {normalizedOptions.length > 0 && (
                        <button
                            type="button"
                            onClick={() => !disabled && setOpen(prev => !prev)}
                            disabled={disabled}
                            tabIndex={-1}
                            className="p-1 rounded-md text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] hover:bg-[var(--color-hover)] transition-colors cursor-pointer"
                            title="Toggle model values dropdown"
                        >
                            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                        </button>
                    )}
                </div>
            </div>

            <AnimatePresence>
                {open && normalizedOptions.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: isUp ? 4 : -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: isUp ? 4 : -4 }}
                        transition={{ duration: 0.15 }}
                        className={`absolute z-[100] ${alignRight ? 'right-0' : 'left-0'} w-full min-w-[200px] max-w-[380px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-2xl overflow-hidden py-1 text-xs ${
                            isUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                        }`}
                    >
                        <div className="px-2.5 py-1 text-[10px] font-bold text-[var(--color-text-subdued)] uppercase tracking-wider border-b border-[var(--color-border)]/40 flex items-center justify-between">
                            <span>Model Values ({filtered.length})</span>
                            <span className="text-[9px] font-normal lowercase opacity-70">or type free text</span>
                        </div>

                        <div className="max-h-52 overflow-y-auto custom-scrollbar divide-y divide-[var(--color-border)]/20">
                            {/* Option to use the typed custom text if not already in options */}
                            {allowCustom && inputValue.trim() && !hasExactMatch && (
                                <div
                                    onClick={() => {
                                        onChange?.(inputValue.trim());
                                        setOpen(false);
                                    }}
                                    className="px-3 py-2 cursor-pointer transition-colors bg-[var(--color-primary)]/10 text-[var(--color-primary)] font-medium hover:bg-[var(--color-primary)]/20 flex items-center gap-1.5"
                                >
                                    <Plus className="w-3.5 h-3.5 flex-shrink-0" />
                                    <span className="truncate">Use custom: <strong className="underline">"{inputValue.trim()}"</strong></span>
                                </div>
                            )}

                            {filtered.length === 0 && (!allowCustom || !inputValue.trim()) ? (
                                <div className="px-3 py-3 text-xs text-[var(--color-text-muted)] italic text-center">
                                    No model values match "{inputValue}"
                                </div>
                            ) : (
                                filtered.map(opt => {
                                    const isSelected = String(opt.value).toLowerCase() === String(inputValue).toLowerCase();
                                    return (
                                        <div
                                            key={opt.value}
                                            onClick={() => handleSelectOption(opt)}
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

export default ThemedCombobox;
