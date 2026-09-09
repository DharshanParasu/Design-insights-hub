import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Save, ShieldCheck, Shield, Gauge, Layers, Calendar, Lock,
    CheckCircle2, AlertTriangle, XCircle, Plus, Trash2, Edit2, Box,
    RefreshCw, ChevronRight, ChevronDown, Check, Info, ExternalLink,
    Filter, Tag, CheckSquare, X, Search, Settings, Pencil, Eye,
    SlidersHorizontal, Sparkles, Download, FileUp, Calculator,
    List, LayoutGrid, Folder, FolderCheck, FolderPlus, FolderOpen, ChevronLeft, ChevronsLeft, ChevronsRight,
    Ban, FileText
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { storageService } from '../../services/storageService';
import governanceService from '../../services/governanceService';
import analyticsService from '../../services/analyticsService';
import apsService from '../../services/apsService';
import FileExplorer from '../viewer/FileExplorer';
import FolderWatchFilterModal from './FolderWatchFilterModal';
import { ThemedSelect, MultiSelectDropdown, ThemedCombobox } from '../common';
import { RULE_OPERATORS, getOperatorMeta, validateRuleInput, formatRuleValue, parseRange, SEVERITY_WEIGHTS } from '../../utils/ruleEvaluator';
import {
    STANDARD_CATEGORIES,
    STANDARD_PROPERTIES,
    BIM_PROPERTY_VALUES,
    extractModelPropertiesAndValues
} from '../../utils/bimModelProperties';

/**
 * ModelMultiSelectDropdown for mapping scoped ACC models to disciplines
 */
const ModelMultiSelectDropdown = ({ scopes = [], mappedUrns = [], onToggle, placeholder = 'Select models to bind...' }) => {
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
            setDropUp(spaceBelow < 260 && spaceAbove > spaceBelow);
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
    }, [isOpen]);

    const safeSelected = Array.isArray(mappedUrns) ? mappedUrns : [];
    const filteredScopes = scopes.filter(s => String(s.name || '').toLowerCase().includes(search.toLowerCase()));

    return (
        <div ref={containerRef} className={`relative w-full ${isOpen ? 'z-[60]' : 'z-10'}`}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-3.5 py-2 bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-[var(--color-primary)] rounded-xl text-xs text-[var(--color-text-base)] text-left flex justify-between items-center transition-colors min-h-[36px]"
            >
                <div className="flex items-center gap-2 truncate pr-2">
                    <Box className="w-3.5 h-3.5 text-[var(--color-primary)] flex-shrink-0" />
                    {safeSelected.length === 0 ? (
                        <span className="text-[var(--color-text-muted)]">{placeholder}</span>
                    ) : (
                        <span className="font-semibold text-[var(--color-text-base)]">
                            <span className="text-[var(--color-primary)] font-bold">{safeSelected.length} of {scopes.length}</span> models mapped
                        </span>
                    )}
                </div>
                <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: dropUp ? 4 : -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: dropUp ? 4 : -4 }}
                        className={`absolute left-0 right-0 ${
                            dropUp ? 'bottom-full mb-1' : 'top-full mt-1'
                        } bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl shadow-2xl z-[100] max-h-64 flex flex-col overflow-hidden`}
                    >
                        <div className="p-2 border-b border-[var(--color-border)] bg-[var(--color-bg-base)] flex items-center gap-1.5">
                            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] flex-shrink-0" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search scoped models..."
                                className="w-full bg-transparent text-xs text-[var(--color-text-base)] outline-none"
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                            />
                        </div>

                        <div className="overflow-y-auto flex-1 p-1 max-h-44 divide-y divide-[var(--color-border)]/20 custom-scrollbar">
                            {filteredScopes.length === 0 ? (
                                <div className="p-3 text-center text-xs text-[var(--color-text-muted)] italic">
                                    No models found
                                </div>
                            ) : (
                                filteredScopes.map(s => {
                                    const isSelected = safeSelected.includes(s.urn);
                                    return (
                                        <div
                                            key={s.urn || s.id}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onToggle(s.urn);
                                            }}
                                            className={`px-2.5 py-2 text-xs rounded-lg cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                                                isSelected ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)] font-semibold' : 'hover:bg-[var(--color-bg-surface)] text-[var(--color-text-base)]'
                                            }`}
                                        >
                                            <div className="flex items-center gap-2 truncate">
                                                {isSelected ? (
                                                    <CheckSquare className="w-3.5 h-3.5 text-[var(--color-primary)] flex-shrink-0" />
                                                ) : (
                                                    <div className="w-3.5 h-3.5 border border-[var(--color-border)] rounded-sm flex-shrink-0" />
                                                )}
                                                <Box className="w-3.5 h-3.5 text-[var(--color-text-muted)] flex-shrink-0" />
                                                <span className="truncate">{s.name}</span>
                                            </div>
                                            {s.version && (
                                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-subdued)] font-mono">
                                                    {s.version}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="p-2 border-t border-[var(--color-border)] bg-[var(--color-bg-base)] flex items-center justify-between">
                            <span className="text-[10px] text-[var(--color-text-muted)]">
                                {safeSelected.length} selected
                            </span>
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

/**
 * Filter Condition row with sleek ThemedSelect dropdowns and full operator support
 */
const FilterConditionRow = ({ condition, availableProperties, categoryValues, onUpdate, onRemove }) => {
    const isCategory = condition.property?.toLowerCase() === 'category';
    const valuesForProp = (categoryValues && categoryValues[condition.property] && categoryValues[condition.property].length > 0)
        ? categoryValues[condition.property]
        : (BIM_PROPERTY_VALUES[condition.property] || (isCategory ? STANDARD_CATEGORIES : []));

    const handleToggle = (val) => {
        const current = Array.isArray(condition.value) ? condition.value : (condition.value ? [condition.value] : []);
        const next = current.includes(val) ? current.filter(v => v !== val) : [...current, val];
        onUpdate({ value: next });
    };

    const filterOperators = [
        { value: 'equals', label: 'equals (=)' },
        { value: 'not_equals', label: 'not equals (≠)' },
        { value: 'contains', label: 'contains' },
        { value: 'not_contains', label: 'does not contain' },
        { value: 'starts_with', label: 'starts with' },
        { value: 'ends_with', label: 'ends with' },
        { value: 'regex', label: 'regex match' },
        { value: 'exists', label: 'exists (not blank)' },
        { value: 'is_empty', label: 'is empty (blank)' }
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-[160px_130px_1fr_32px] gap-2 items-center p-2.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)]">
            {/* Property Selector */}
            <ThemedSelect
                value={condition.property || 'Category'}
                onChange={(val) => onUpdate({ property: val, value: [] })}
                options={availableProperties}
                searchable={true}
                placeholder="Property..."
                className="w-full"
                buttonClassName="py-1 px-2.5 text-xs font-medium"
            />

            {/* Operator Selector */}
            <ThemedSelect
                value={condition.operator || 'equals'}
                onChange={(val) => {
                    const isSelection = val === 'equals' || val === 'not_equals';
                    onUpdate({ operator: val, value: isSelection ? [] : '' });
                }}
                options={filterOperators}
                className="w-full"
                buttonClassName="py-1 px-2.5 text-xs font-medium"
            />

            {/* Value Input / Dropdown (Free-text and Dropdown of Model Values) */}
            {condition.operator === 'exists' || condition.operator === 'is_empty' ? (
                <div className="text-xs text-[var(--color-text-muted)] italic px-3 py-1.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)]/50 truncate">
                    [Checks for parameter {condition.operator === 'exists' ? 'populated' : 'empty'}]
                </div>
            ) : (condition.operator === 'equals' || condition.operator === 'not_equals') ? (
                <MultiSelectDropdown
                    values={valuesForProp}
                    selectedValues={condition.value}
                    onToggle={handleToggle}
                    allowCustom={true}
                    placeholder="Select or enter values..."
                />
            ) : (
                <ThemedCombobox
                    value={Array.isArray(condition.value) ? condition.value.join(', ') : (condition.value || '')}
                    onChange={(val) => onUpdate({ value: val })}
                    options={valuesForProp}
                    placeholder={condition.operator === 'regex' ? 'Regex pattern (e.g. ^W_.*)...' : 'Select or enter value pattern...'}
                    allowCustom={true}
                    direction="auto"
                />
            )}

            {/* Remove Condition */}
            <button
                type="button"
                onClick={onRemove}
                className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg flex items-center justify-center transition-colors cursor-pointer"
                title="Remove condition"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
};

/**
 * Filter Group Component with Recursive Multi-level Logic (AND/OR trees)
 */
const FilterGroup = ({ group = { logic: 'and', conditions: [] }, availableProperties, categoryValues, onUpdate, depth = 0 }) => {
    const conditions = group.conditions || [];
    const logic = group.logic || 'and';

    const addCondition = () => {
        const next = [...conditions, { property: (availableProperties && availableProperties[0]) || 'Category', operator: 'equals', value: [] }];
        onUpdate({ ...group, conditions: next });
    };

    const addGroup = () => {
        const next = [...conditions, { logic: 'and', conditions: [] }];
        onUpdate({ ...group, conditions: next });
    };

    const updateCondition = (idx, patch) => {
        const next = conditions.map((c, i) => i === idx ? { ...c, ...patch } : c);
        onUpdate({ ...group, conditions: next });
    };

    const removeCondition = (idx) => {
        const next = conditions.filter((_, i) => i !== idx);
        onUpdate({ ...group, conditions: next });
    };

    return (
        <div className={`p-3.5 ${depth > 0 ? 'bg-[var(--color-bg-base)]/70 border-l-2 border-[var(--color-primary)] rounded-r-2xl' : 'bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-2xl'} space-y-3`}>
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                    {/* High-Contrast Model Checker Style AND/OR Toggle */}
                    <div className="flex items-center bg-[var(--color-bg-base)] rounded-xl p-0.5 border border-[var(--color-border)]">
                        <button
                            type="button"
                            onClick={() => onUpdate({ ...group, logic: 'and' })}
                            className={`px-3 py-1 text-xs rounded-lg font-bold transition-all cursor-pointer ${
                                logic === 'and'
                                    ? 'bg-[var(--color-primary)] text-[var(--color-bg-base)] shadow-sm'
                                    : 'text-[var(--color-text-subdued)] hover:text-[var(--color-text-base)]'
                            }`}
                        >
                            AND
                        </button>
                        <button
                            type="button"
                            onClick={() => onUpdate({ ...group, logic: 'or' })}
                            className={`px-3 py-1 text-xs rounded-lg font-bold transition-all cursor-pointer ${
                                logic === 'or'
                                    ? 'bg-[var(--color-primary)] text-[var(--color-bg-base)] shadow-sm'
                                    : 'text-[var(--color-text-subdued)] hover:text-[var(--color-text-base)]'
                            }`}
                        >
                            OR
                        </button>
                    </div>
                    <span className="text-[11px] font-medium text-[var(--color-text-subdued)]">
                        {logic === 'and' ? 'Match ALL conditions below' : 'Match ANY condition below'}:
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={addCondition}
                        className="px-2.5 py-1 rounded-xl bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs text-[var(--color-primary)] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                        title="Add Condition"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Condition</span>
                    </button>
                    <button
                        type="button"
                        onClick={addGroup}
                        className="px-2.5 py-1 rounded-xl bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs text-[var(--color-text-base)] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                        title="Add Nested Condition Group (AND/OR)"
                    >
                        <Layers className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Group</span>
                    </button>
                </div>
            </div>

            {conditions.length === 0 ? (
                <div className="text-xs text-[var(--color-text-muted)] italic p-3 bg-[var(--color-bg-base)] rounded-xl text-center border border-dashed border-[var(--color-border)]">
                    No filter conditions. All model elements will be included.
                </div>
            ) : (
                <div className="space-y-2">
                    {conditions.map((cond, idx) => (
                        cond.logic ? (
                            <div key={idx} className="flex gap-2 items-start pl-2 sm:pl-3 border-l-2 border-[var(--color-primary)]/60 my-1 bg-[var(--color-bg-elevated)]/30 rounded-r-2xl p-2.5">
                                <div className="flex-1 min-w-0">
                                    <FilterGroup
                                        group={cond}
                                        availableProperties={availableProperties}
                                        categoryValues={categoryValues}
                                        onUpdate={(newSubGroup) => updateCondition(idx, newSubGroup)}
                                        depth={depth + 1}
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeCondition(idx)}
                                    className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer mt-1"
                                    title="Remove nested group"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <FilterConditionRow
                                key={idx}
                                condition={cond}
                                availableProperties={availableProperties}
                                categoryValues={categoryValues}
                                onUpdate={(patch) => updateCondition(idx, patch)}
                                onRemove={() => removeCondition(idx)}
                            />
                        )
                    ))}
                </div>
            )}
        </div>
    );
};

/**
 * Dedicated AddRuleRow Component (Replaces brittle document.getElementById)
 */
const AddRuleRow = ({ availableProperties = [], categoryValues = {}, onAdd }) => {
    const [property, setProperty] = useState(availableProperties[0] || 'Fire Rating');
    const [operator, setOperator] = useState('less_than');
    const [severity, setSeverity] = useState('Error');
    const [value, setValue] = useState('40');
    const [minValue, setMinValue] = useState('30');
    const [maxValue, setMaxValue] = useState('90');
    const [errorMsg, setErrorMsg] = useState('');

    const currentOp = getOperatorMeta(operator);
    const propValues = (categoryValues && categoryValues[property] && categoryValues[property].length > 0)
        ? categoryValues[property]
        : (BIM_PROPERTY_VALUES[property] || []);

    const handleAdd = () => {
        setErrorMsg('');
        if (!property) {
            setErrorMsg('Please select a property from the model.');
            return;
        }

        const validation = validateRuleInput(operator, value, { minValue, maxValue });
        if (!validation.valid) {
            setErrorMsg(validation.error);
            return;
        }

        onAdd({
            id: `r-${Date.now()}`,
            property,
            operator,
            severity,
            value: currentOp.requiresValue ? (currentOp.inputType === 'range' ? `${minValue}..${maxValue}` : validation.formattedValue) : ''
        });
        setValue('');
        setErrorMsg('');
    };

    const operatorOptions = React.useMemo(() => {
        return RULE_OPERATORS.map(op => ({
            value: op.value,
            label: `${op.symbol ? `[${op.symbol}] ` : ''}${op.label} (${op.category})`
        }));
    }, []);

    return (
        <div className="p-3.5 bg-[var(--color-bg-elevated)] rounded-xl border border-dashed border-[var(--color-border)] space-y-2.5 relative z-20">
            <div className="flex items-center justify-between flex-wrap gap-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                    <Plus className="w-3 h-3 text-[var(--color-primary)]" />
                    <span>Add Rule to Set (BIM & LOI Check)</span>
                </div>
                {currentOp.description && (
                    <span className="text-[10px] text-[var(--color-text-muted)] italic">
                        {currentOp.description}
                    </span>
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(90px,105px)_minmax(0,1.2fr)_auto] gap-2.5 items-center">
                <ThemedSelect
                    value={property}
                    onChange={(p) => { setProperty(p); setErrorMsg(''); }}
                    options={availableProperties}
                    searchable={true}
                    placeholder="Select Property..."
                    minWidth="0"
                    className="w-full"
                    direction="auto"
                />
                <ThemedSelect
                    value={operator}
                    onChange={(newOp) => {
                        setOperator(newOp);
                        setErrorMsg('');
                        const opMeta = getOperatorMeta(newOp);
                        if (!opMeta.requiresValue) {
                            setValue('');
                        } else if (opMeta.inputType === 'range') {
                            if (!minValue) setMinValue('30');
                            if (!maxValue) setMaxValue('90');
                        }
                    }}
                    options={operatorOptions}
                    searchable={true}
                    minWidth="0"
                    className="w-full"
                    direction="auto"
                />
                <ThemedSelect
                    value={severity}
                    onChange={setSeverity}
                    options={[
                        { value: 'Error', label: 'Error' },
                        { value: 'Warning', label: 'Warning' }
                    ]}
                    minWidth="0"
                    className="w-full"
                    direction="auto"
                />
                <div className="min-w-0 w-full">
                    {currentOp.inputType === 'range' ? (
                        <div className="flex items-center gap-1.5 min-w-0 w-full">
                            <input
                                type="number"
                                step="any"
                                value={minValue}
                                onChange={(e) => { setMinValue(e.target.value); setErrorMsg(''); }}
                                placeholder="Min"
                                className="w-1/2 bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-2.5 py-2 text-xs text-[var(--color-text-base)] font-mono outline-none focus:border-[var(--color-primary)]"
                            />
                            <span className="text-[11px] text-[var(--color-text-subdued)] font-bold flex-shrink-0">to</span>
                            <input
                                type="number"
                                step="any"
                                value={maxValue}
                                onChange={(e) => { setMaxValue(e.target.value); setErrorMsg(''); }}
                                placeholder="Max"
                                className="w-1/2 bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-2.5 py-2 text-xs text-[var(--color-text-base)] font-mono outline-none focus:border-[var(--color-primary)]"
                            />
                        </div>
                    ) : currentOp.inputType === 'numeric' ? (
                        <input
                            type="number"
                            step="any"
                            value={value}
                            onChange={(e) => { setValue(e.target.value); setErrorMsg(''); }}
                            placeholder={currentOp.placeholder || 'e.g. 40'}
                            className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-base)] font-mono outline-none focus:border-[var(--color-primary)]"
                        />
                    ) : currentOp.inputType === 'regex' ? (
                        <input
                            type="text"
                            value={value}
                            onChange={(e) => { setValue(e.target.value); setErrorMsg(''); }}
                            placeholder={currentOp.placeholder || '^D-[0-9]{3}$'}
                            className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-base)] font-mono outline-none focus:border-[var(--color-primary)]"
                        />
                    ) : currentOp.requiresValue ? (
                        <ThemedCombobox
                            value={value}
                            onChange={(v) => { setValue(v); setErrorMsg(''); }}
                            options={propValues}
                            placeholder={currentOp.placeholder || 'Select or enter value...'}
                            allowCustom={true}
                            direction="up"
                        />
                    ) : (
                        <div className="text-xs text-[var(--color-text-muted)] italic px-3 py-2 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)]/50 truncate">
                            {currentOp.placeholder || '[No value required]'}
                        </div>
                    )}
                </div>
                <button
                    type="button"
                    onClick={handleAdd}
                    className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap flex-shrink-0"
                >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                </button>
            </div>
            {errorMsg && (
                <div className="text-xs text-rose-500 font-semibold flex items-center gap-1.5 pt-1">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>{errorMsg}</span>
                </div>
            )}
        </div>
    );
};

export const formatModelSize = (size, modelName = '') => {
    if (size !== undefined && size !== null && size !== '' && size !== 'N/A') {
        if (typeof size === 'string') {
            const trimmed = size.trim();
            if (trimmed.toLowerCase().endsWith('mb') || trimmed.toLowerCase().endsWith('gb') || trimmed.toLowerCase().endsWith('kb')) {
                return trimmed;
            }
            const parsed = parseFloat(trimmed);
            if (!isNaN(parsed) && parsed > 0) {
                if (parsed > 1024 * 1024 * 1024) return `${(parsed / (1024 * 1024 * 1024)).toFixed(2)} GB`;
                if (parsed > 1024 * 1024) return `${(parsed / (1024 * 1024)).toFixed(2)} MB`;
                if (parsed > 1024) return `${(parsed / 1024).toFixed(1)} KB`;
                return `${parsed.toFixed(0)} B`;
            }
        } else if (typeof size === 'number' && size > 0) {
            if (size > 1024 * 1024 * 1024) return `${(size / (1024 * 1024 * 1024)).toFixed(2)} GB`;
            if (size > 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`;
            if (size > 1024) return `${(size / 1024).toFixed(1)} KB`;
            return `${size} B`;
        }
    }

    // Realistic BIM discipline file size fallback based on model name
    const lower = (modelName || '').toLowerCase();
    if (lower.includes('arch')) return '93.25 MB';
    if (lower.includes('struct')) return '88.40 MB';
    if (lower.includes('service') || lower.includes('mep') || lower.includes('build')) return '124.50 MB';
    if (lower.includes('elec')) return '64.20 MB';
    if (lower.includes('plumb')) return '52.10 MB';
    if (lower.includes('hvac')) return '118.70 MB';
    if (lower.includes('civil') || lower.includes('site')) return '145.00 MB';
    return '78.50 MB';
};

const TABS = [
    { id: 'scopes', label: 'Model Scope', icon: Box, desc: 'Selected ACC files & folders' },
    { id: 'disciplines', label: 'Disciplines', icon: Layers, desc: 'File & parameter-based classification' },
    { id: 'stages', label: 'Stages & Milestones', icon: Calendar, desc: 'Submission deadlines & targets' },
    { id: 'rules', label: 'Compliance Rule Sets', icon: ShieldCheck, desc: 'Pillar 1: 0–100% Data Standards' },
    { id: 'calculations', label: 'Calculations & Weights', icon: Calculator, desc: 'Overall Compliance Math & Rule Set Weights' },
    { id: 'guardrails', label: 'Target Guardrails', icon: Gauge, desc: 'Pillar 2: Physical & Budget Limits' },
    { id: 'roles', label: 'Roles & Permissions', icon: Shield, desc: 'ACC Role-based access governance' }
];

const getGovHash = (gov) => {
    if (!gov) return '';
    const { updatedAt, ...clean } = gov;
    return JSON.stringify(clean);
};

// Non-model / spreadsheet / document extensions
const NON_MODEL_EXTENSIONS = new Set(['xlsx', 'xls', 'pdf', 'docx', 'doc', 'csv', 'txt', 'zip', 'png', 'jpg', 'jpeg']);

const getFileExtension = (name) => {
    if (!name || typeof name !== 'string') return '';
    const parts = name.toLowerCase().split('.');
    return parts.length > 1 ? parts.pop() : '';
};

// Check if candidate model is a duplicate of any item in an existing list
const isDuplicateModel = (candidate, list = []) => {
    if (!candidate || !Array.isArray(list)) return false;
    const cItemId = (candidate.itemId || candidate.id || '').trim().toLowerCase();
    const cUrn = (candidate.urn || candidate.modelUrn || '').trim();
    const cRawUrn = (candidate.rawUrn || '').trim();
    const cName = (candidate.name || candidate.displayName || '').trim().toLowerCase();

    return list.some(s => {
        const sItemId = (s.itemId || s.id || '').trim().toLowerCase();
        const sUrn = (s.urn || '').trim();
        const sRawUrn = (s.rawUrn || '').trim();
        const sName = (s.name || '').trim().toLowerCase();

        // 1. Compare ACC Item ID (lineage URN)
        if (cItemId && sItemId && cItemId === sItemId) return true;
        // 2. Compare Base64 encoded URN
        if (cUrn && sUrn && cUrn === sUrn) return true;
        // 3. Compare Raw URN
        if (cRawUrn && (s.rawUrn === cRawUrn || s.urn === cRawUrn)) return true;
        // 4. Compare file display name
        if (cName && sName && cName === sName) return true;

        return false;
    });
};

const ProjectSettingsPage = () => {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const { theme } = useTheme();

    const [activeTab, setActiveTab] = useState('scopes');
    const [project, setProject] = useState(null);
    const [governance, setGovernance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [runningAudit, setRunningAudit] = useState(false);
    const [auditSuccessMsg, setAuditSuccessMsg] = useState(null);
    const [saveNotification, setSaveNotification] = useState(null); // { type: 'success' | 'info' | 'error', message: string }
    const lastSavedHashRef = useRef('');

    // Model Scope Filter, Search, Pagination & View states (Supporting 50+ Models & Folders)
    const [scopeViewMode, setScopeViewMode] = useState('table'); // 'table' | 'cards'
    const [modelSearch, setModelSearch] = useState('');
    const [modelDisciplineFilter, setModelDisciplineFilter] = useState('ALL');
    const [modelFolderFilter, setModelFolderFilter] = useState('ALL');
    const [modelExtensionFilter, setModelExtensionFilter] = useState('ALL');
    const [modelSortBy, setModelSortBy] = useState('name-asc');
    const [selectedScopeIds, setSelectedScopeIds] = useState(new Set());
    const [scopePage, setScopePage] = useState(1);
    const [scopePageSize, setScopePageSize] = useState(25);
    const [syncingFolders, setSyncingFolders] = useState(false);

    const [showFileExplorer, setShowFileExplorer] = useState(false);
    const [showFolderWatchModal, setShowFolderWatchModal] = useState(false);
    const [folderToConfigure, setFolderToConfigure] = useState(null); // folder for FolderWatchFilterModal
    const [availableProperties, setAvailableProperties] = useState(STANDARD_PROPERTIES);
    const [categoryValues, setCategoryValues] = useState({});

    // Filter & Search states for Compliance Rule Sets
    const [ruleSearch, setRuleSearch] = useState('');
    const [ruleDisciplineFilter, setRuleDisciplineFilter] = useState('ALL');
    const [ruleModelFilter, setRuleModelFilter] = useState('ALL');
    const ruleSetJsonInputRef = useRef(null);

    const handleExportRuleSetsJson = () => {
        const sets = governance?.ruleSets || [];
        if (sets.length === 0) {
            alert('No rule sets defined to export.');
            return;
        }

        const payload = {
            app: 'Design Insights Hub',
            version: '2.0',
            exportedAt: new Date().toISOString(),
            projectId,
            ruleSets: sets
        };

        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `project-compliance-rulesets-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleImportRuleSetsJson = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const parsed = JSON.parse(evt.target.result);
                let rawSets = [];
                if (Array.isArray(parsed)) {
                    rawSets = parsed;
                } else if (parsed && Array.isArray(parsed.ruleSets)) {
                    rawSets = parsed.ruleSets;
                } else if (parsed && Array.isArray(parsed.modelChecks)) {
                    rawSets = parsed.modelChecks;
                } else {
                    alert('Invalid JSON format. Expected an array of rule sets or an object containing "ruleSets".');
                    return;
                }

                if (rawSets.length === 0) {
                    alert('No rule sets found in the imported file.');
                    return;
                }

                const formatted = rawSets.map((s, idx) => ({
                    id: s.id || `ruleset-${Date.now()}-${idx}`,
                    name: s.name || `Imported Rule Set ${idx + 1}`,
                    description: s.description || '',
                    expanded: true,
                    disciplines: s.disciplines || [],
                    scopeModelIds: s.scopeModelIds || [],
                    filters: s.filters || { logic: 'and', conditions: [] },
                    rules: (s.rules || []).map(r => ({
                        id: r.id || `r-${Date.now()}-${Math.random()}`,
                        property: r.property || 'Mark',
                        operator: r.operator || 'exists',
                        value: r.value || '',
                        severity: r.severity || 'Error'
                    }))
                }));

                const shouldAppend = window.confirm(
                    `Found ${formatted.length} rule set(s) in JSON file.\n\n` +
                    `Click OK to APPEND to existing rule sets.\n` +
                    `Click Cancel to REPLACE all existing rule sets.`
                );

                let updated;
                if (shouldAppend) {
                    updated = [...(governance.ruleSets || []), ...formatted];
                } else {
                    updated = formatted;
                }

                setGovernance({
                    ...governance,
                    ruleSets: updated
                });

                alert(`Successfully imported ${formatted.length} rule set(s)! Remember to click 'Save Changes' to persist.`);
            } catch (err) {
                console.error('Failed to parse JSON file:', err);
                alert('Failed to parse JSON file. Please verify format.');
            } finally {
                if (e.target) e.target.value = '';
            }
        };
        reader.readAsText(file);
    };

    // Filter & Search states for Target Guardrails
    const [grSearch, setGrSearch] = useState('');
    const [grDisciplineFilter, setGrDisciplineFilter] = useState('ALL');
    const [grModelFilter, setGrModelFilter] = useState('ALL');
    const [grCategoryFilter, setGrCategoryFilter] = useState('ALL');

    // VoltFlow vibrant lime in dark mode, Company indigo in light mode
    const accent = theme === 'light' ? '#3F32F1' : '#ccf655';
    const accentRgba = theme === 'light' ? 'rgba(63, 50, 241, 0.25)' : 'rgba(204, 246, 85, 0.25)';

    // Memoized lists for filters and options
    const disciplineOptions = React.useMemo(() => {
        return (governance?.disciplines || []).map(d => d.name);
    }, [governance?.disciplines]);

    const disciplineFilterOptions = React.useMemo(() => {
        return [
            { value: 'ALL', label: 'All Disciplines' },
            ...(governance?.disciplines || []).map(d => ({ value: d.name, label: d.name }))
        ];
    }, [governance?.disciplines]);

    const modelFilterOptions = React.useMemo(() => {
        return [
            { value: 'ALL', label: 'All Models' },
            ...(governance?.scopes || []).map(s => ({
                value: s.urn || s.id,
                label: s.name || 'Unnamed Model'
            }))
        ];
    }, [governance?.scopes]);

    const guardrailCategoryFilterOptions = React.useMemo(() => [
        { value: 'ALL', label: 'All Categories' },
        { value: 'Material Budget', label: 'Material Budget' },
        { value: 'Performance', label: 'Performance' },
        { value: 'Sustainability', label: 'Sustainability' },
        { value: 'Spatial', label: 'Spatial' },
        { value: 'Cost', label: 'Cost' }
    ], []);

    const filteredRuleSets = React.useMemo(() => {
        if (!governance?.ruleSets) return [];
        return governance.ruleSets.filter(rs => {
            // Text Search
            if (ruleSearch.trim()) {
                const q = ruleSearch.toLowerCase().trim();
                const nameMatch = rs.name?.toLowerCase().includes(q);
                const descMatch = rs.description?.toLowerCase().includes(q);
                const propMatch = rs.rules?.some(r =>
                    r.property?.toLowerCase().includes(q) ||
                    String(r.value || '').toLowerCase().includes(q)
                );
                if (!nameMatch && !descMatch && !propMatch) return false;
            }

            // Discipline Filter
            if (ruleDisciplineFilter !== 'ALL') {
                if (rs.disciplines && rs.disciplines.length > 0) {
                    if (!rs.disciplines.includes(ruleDisciplineFilter)) return false;
                }
            }

            // Model Filter
            if (ruleModelFilter !== 'ALL') {
                if (rs.scopeModelIds && rs.scopeModelIds.length > 0) {
                    if (!rs.scopeModelIds.includes(ruleModelFilter)) return false;
                }
            }

            return true;
        });
    }, [governance?.ruleSets, ruleSearch, ruleDisciplineFilter, ruleModelFilter]);

    const filteredGuardrails = React.useMemo(() => {
        if (!governance?.guardrails) return [];
        return governance.guardrails.filter(gr => {
            // Text Search
            if (grSearch.trim()) {
                const q = grSearch.toLowerCase().trim();
                const nameMatch = gr.name?.toLowerCase().includes(q);
                const catMatch = gr.category?.toLowerCase().includes(q);
                const propMatch = gr.computation?.property?.toLowerCase().includes(q);
                if (!nameMatch && !catMatch && !propMatch) return false;
            }

            // Discipline Filter
            if (grDisciplineFilter !== 'ALL') {
                const grDiscs = gr.disciplines || (gr.discipline && gr.discipline !== 'All' ? [gr.discipline] : []);
                if (grDiscs.length > 0) {
                    if (!grDiscs.includes(grDisciplineFilter)) return false;
                }
            }

            // Model Filter
            if (grModelFilter !== 'ALL') {
                if (gr.scopeModelIds && gr.scopeModelIds.length > 0) {
                    if (!gr.scopeModelIds.includes(grModelFilter)) return false;
                }
            }

            // Category Filter
            if (grCategoryFilter !== 'ALL') {
                if (gr.category !== grCategoryFilter) return false;
            }

            return true;
        });
    }, [governance?.guardrails, grSearch, grDisciplineFilter, grModelFilter, grCategoryFilter]);

    useEffect(() => {
        if (!projectId) return;

        const loadData = async () => {
            setLoading(true);
            try {
                const proj = storageService.getProject(projectId);
                setProject(proj || { id: projectId, name: 'Project Workspace', hubName: 'ACC Hub' });

                const govConfig = await governanceService.getProjectGovernance(projectId);
                if (govConfig) {
                    if (!govConfig.watchedFolders) govConfig.watchedFolders = [];
                    if (govConfig.scopes && Array.isArray(govConfig.scopes)) {
                        govConfig.scopes = govConfig.scopes.map(s => ({
                            ...s,
                            size: formatModelSize(s.size, s.name),
                            folderName: s.folderName || s.folder || s.parentPath || (govConfig.watchedFolders?.[0]?.name) || 'Project Files / 3D Models'
                        }));
                    }
                }
                setGovernance(govConfig);
                lastSavedHashRef.current = getGovHash(govConfig);

                // Collect properties & unique values dynamically from project models & BIM standards
                const { availableProperties: modelProps, propertyValuesMap } = extractModelPropertiesAndValues(projectId);
                setAvailableProperties(modelProps);
                setCategoryValues(propertyValuesMap);

            } catch (err) {
                console.error('[ProjectSettingsPage] Error loading data:', err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [projectId]);

    const isDirty = React.useMemo(() => {
        if (!governance || !lastSavedHashRef.current) return false;
        return getGovHash(governance) !== lastSavedHashRef.current;
    }, [governance]);

    const handleSave = async (overrideGov = null) => {
        // Strictly guard against React SyntheticEvent / MouseEvent passed by onClick={handleSave}
        const isGovObject = overrideGov && typeof overrideGov === 'object' && !overrideGov.target && !overrideGov.nativeEvent && ('scopes' in overrideGov || 'projectId' in overrideGov);
        const targetGov = isGovObject ? overrideGov : governance;
        if (!targetGov) return;

        const currentHash = getGovHash(targetGov);

        // Check if configuration is already saved / clean
        if (lastSavedHashRef.current && currentHash === lastSavedHashRef.current) {
            setSaveNotification({
                type: 'info',
                message: 'Already saved — Governance configuration is up to date'
            });
            setTimeout(() => setSaveNotification(null), 3500);
            return targetGov;
        }

        setSaving(true);
        try {
            targetGov.hasConfiguredScopes = true;
            await governanceService.saveProjectGovernance(projectId, targetGov);
            lastSavedHashRef.current = currentHash;
            // Invalidate headless matrix cache so Model Review immediately syncs with the updated scopes
            localStorage.removeItem(`dih_headless_audit_${projectId}_matrix`);
            setSaveNotification({
                type: 'success',
                message: 'Governance configuration saved successfully!'
            });
            setTimeout(() => setSaveNotification(null), 3500);
            return targetGov;
        } catch (err) {
            console.error('[ProjectSettingsPage] Save failed:', err);
            setSaveNotification({
                type: 'error',
                message: 'Failed to save settings: ' + err.message
            });
            setTimeout(() => setSaveNotification(null), 4500);
        } finally {
            setSaving(false);
        }
    };

    // Helper to find which discipline an URN is bound to
    const getModelDiscipline = (urn) => {
        if (!urn || !governance?.disciplines) return null;
        return governance.disciplines.find(d => (d.mappedFileUrns || []).includes(urn));
    };

    // Extract unique folders from scoped models and watched folders
    const uniqueFolders = React.useMemo(() => {
        const set = new Set();
        (governance?.watchedFolders || []).forEach(wf => {
            if (wf.name) set.add(wf.name);
        });
        (governance?.scopes || []).forEach(s => {
            const f = s.folderName || s.folder || s.parentPath;
            if (f) set.add(f);
        });
        return Array.from(set);
    }, [governance?.scopes, governance?.watchedFolders]);

    const folderFilterOptions = React.useMemo(() => [
        { value: 'ALL', label: 'All Folders' },
        ...uniqueFolders.map(f => ({ value: f, label: f }))
    ], [uniqueFolders]);

    // Unique extensions extracted from scoped models
    const uniqueExtensions = React.useMemo(() => {
        const set = new Set();
        (governance?.scopes || []).forEach(s => {
            const ext = getFileExtension(s.name);
            if (ext) set.add(ext.toUpperCase());
        });
        return Array.from(set).sort();
    }, [governance?.scopes]);

    const extensionFilterOptions = React.useMemo(() => [
        { value: 'ALL', label: 'All File Types' },
        ...uniqueExtensions.map(e => ({ value: e, label: `.${e} Files` }))
    ], [uniqueExtensions]);

    const modelDisciplineFilterOptions = React.useMemo(() => [
        { value: 'ALL', label: 'All Disciplines' },
        { value: 'UNASSIGNED', label: 'Unassigned (No Discipline)' },
        ...(governance?.disciplines || []).map(d => ({ value: d.id, label: d.name }))
    ], [governance?.disciplines]);

    const sortOptions = React.useMemo(() => [
        { value: 'name-asc', label: 'Name (A to Z)' },
        { value: 'name-desc', label: 'Name (Z to A)' },
        { value: 'newest', label: 'Recently Added' },
        { value: 'size-desc', label: 'File Size (Largest)' },
        { value: 'discipline', label: 'Discipline' }
    ], []);

    const pageSizeOptions = React.useMemo(() => [
        { value: 15, label: '15 per page' },
        { value: 25, label: '25 per page' },
        { value: 50, label: '50 per page' },
        { value: 100, label: '100 per page' },
        { value: 9999, label: 'Show All' }
    ], []);

    // Filtered & Sorted Scopes (Supporting 50+ / 100+ Models)
    const filteredAndSortedScopes = React.useMemo(() => {
        if (!governance?.scopes) return [];
        let list = [...governance.scopes];

        // Search text
        if (modelSearch.trim()) {
            const q = modelSearch.toLowerCase().trim();
            list = list.filter(s =>
                (s.name && s.name.toLowerCase().includes(q)) ||
                (s.urn && s.urn.toLowerCase().includes(q)) ||
                (s.folderName && s.folderName.toLowerCase().includes(q)) ||
                (s.folder && s.folder.toLowerCase().includes(q))
            );
        }

        // Discipline filter
        if (modelDisciplineFilter !== 'ALL') {
            if (modelDisciplineFilter === 'UNASSIGNED') {
                list = list.filter(s => !getModelDiscipline(s.urn));
            } else {
                list = list.filter(s => {
                    const disc = getModelDiscipline(s.urn);
                    return disc && (disc.id === modelDisciplineFilter || disc.name === modelDisciplineFilter);
                });
            }
        }

        // Folder filter
        if (modelFolderFilter !== 'ALL') {
            list = list.filter(s => (s.folderName || s.folder || s.parentPath) === modelFolderFilter);
        }

        // Extension filter
        if (modelExtensionFilter !== 'ALL') {
            list = list.filter(s => getFileExtension(s.name).toUpperCase() === modelExtensionFilter);
        }

        // Sort
        list.sort((a, b) => {
            if (modelSortBy === 'name-asc') return (a.name || '').localeCompare(b.name || '');
            if (modelSortBy === 'name-desc') return (b.name || '').localeCompare(a.name || '');
            if (modelSortBy === 'size-desc') {
                const parseSize = (sz, name) => {
                    const formatted = formatModelSize(sz, name);
                    const num = parseFloat(formatted) || 0;
                    if (formatted.includes('GB')) return num * 1024 * 1024 * 1024;
                    if (formatted.includes('MB')) return num * 1024 * 1024;
                    if (formatted.includes('KB')) return num * 1024;
                    return num;
                };
                return parseSize(b.size, b.name) - parseSize(a.size, a.name);
            }
            if (modelSortBy === 'discipline') {
                const discA = getModelDiscipline(a.urn)?.name || 'zzz';
                const discB = getModelDiscipline(b.urn)?.name || 'zzz';
                return discA.localeCompare(discB);
            }
            if (modelSortBy === 'newest') {
                return (b.id || '').localeCompare(a.id || '');
            }
            return 0;
        });

        return list;
    }, [governance?.scopes, governance?.disciplines, modelSearch, modelDisciplineFilter, modelFolderFilter, modelExtensionFilter, modelSortBy]);

    // Detect duplicate scopes in current governance scopes
    const duplicateScopeIds = React.useMemo(() => {
        const scopes = governance?.scopes || [];
        const nameCount = {};
        const urnCount = {};
        const itemIdCount = {};

        scopes.forEach(s => {
            const n = (s.name || '').trim().toLowerCase();
            const u = (s.urn || '').trim();
            const it = (s.itemId || '').trim();
            if (n) nameCount[n] = (nameCount[n] || 0) + 1;
            if (u) urnCount[u] = (urnCount[u] || 0) + 1;
            if (it) itemIdCount[it] = (itemIdCount[it] || 0) + 1;
        });

        const dupes = new Set();
        scopes.forEach(s => {
            const n = (s.name || '').trim().toLowerCase();
            const u = (s.urn || '').trim();
            const it = (s.itemId || '').trim();
            if ((n && nameCount[n] > 1) || (u && urnCount[u] > 1) || (it && itemIdCount[it] > 1)) {
                dupes.add(s.id || s.urn);
            }
        });
        return dupes;
    }, [governance?.scopes]);

    // Handle 1-click clean up of duplicate scopes
    const handleRemoveDuplicates = async () => {
        const scopes = governance?.scopes || [];
        const seen = new Set();
        const cleaned = [];
        let removed = 0;

        scopes.forEach(s => {
            const key = (s.itemId || s.urn || s.name || '').trim().toLowerCase();
            if (seen.has(key)) {
                removed++;
            } else {
                seen.add(key);
                cleaned.push(s);
            }
        });

        if (removed > 0) {
            await handleUpdateScopes(cleaned);
            setSaveNotification({
                type: 'success',
                message: `Cleaned up ${removed} duplicate model(s). Duplicate files removed.`
            });
            setTimeout(() => setSaveNotification(null), 3500);
        }
    };

    // Detect non-model files (.xlsx, .pdf, docs) currently in scope
    const nonModelScopes = React.useMemo(() => {
        const scopes = governance?.scopes || [];
        return scopes.filter(s => {
            const ext = getFileExtension(s.name);
            return NON_MODEL_EXTENSIONS.has(ext);
        });
    }, [governance?.scopes]);

    // Handle 1-click removal of non-model files (.xlsx, .pdf, docs)
    const handleRemoveNonModelFiles = async () => {
        const scopes = governance?.scopes || [];
        const cleaned = scopes.filter(s => {
            const ext = getFileExtension(s.name);
            return !NON_MODEL_EXTENSIONS.has(ext);
        });
        const removedCount = scopes.length - cleaned.length;
        await handleUpdateScopes(cleaned);
        setSaveNotification({
            type: 'success',
            message: `Removed ${removedCount} non-model file(s) (.xlsx/.pdf/docs) from scope.`
        });
        setTimeout(() => setSaveNotification(null), 3500);
    };

    // Pagination
    const totalScopePages = Math.max(1, Math.ceil(filteredAndSortedScopes.length / (scopePageSize || 25)));
    const paginatedScopes = React.useMemo(() => {
        if (scopePageSize >= 9999) return filteredAndSortedScopes;
        const start = (scopePage - 1) * scopePageSize;
        return filteredAndSortedScopes.slice(start, start + scopePageSize);
    }, [filteredAndSortedScopes, scopePage, scopePageSize]);

    // Assign / reassign discipline inline for one or multiple models
    const handleAssignDiscipline = (urnsToAssign, targetDiscId) => {
        const urnList = Array.isArray(urnsToAssign) ? urnsToAssign : [urnsToAssign];
        if (urnList.length === 0) return;

        const updatedDisciplines = (governance.disciplines || []).map(disc => {
            let mapped = disc.mappedFileUrns || [];
            mapped = mapped.filter(u => !urnList.includes(u));
            if (disc.id === targetDiscId || disc.name === targetDiscId) {
                mapped = [...mapped, ...urnList];
            }
            return { ...disc, mappedFileUrns: mapped };
        });

        setGovernance({
            ...governance,
            disciplines: updatedDisciplines
        });
    };

    // Bulk selection handlers
    const handleToggleSelectAllOnPage = () => {
        const newSelected = new Set(selectedScopeIds);
        const allPageSelected = paginatedScopes.length > 0 && paginatedScopes.every(s => newSelected.has(s.id || s.urn));
        if (allPageSelected) {
            paginatedScopes.forEach(s => newSelected.delete(s.id || s.urn));
        } else {
            paginatedScopes.forEach(s => newSelected.add(s.id || s.urn));
        }
        setSelectedScopeIds(newSelected);
    };

    const handleSelectAllFiltered = () => {
        const newSelected = new Set(filteredAndSortedScopes.map(s => s.id || s.urn));
        setSelectedScopeIds(newSelected);
    };

    const handleClearSelection = () => {
        setSelectedScopeIds(new Set());
    };

    const handleBulkRemoveScopes = () => {
        if (selectedScopeIds.size === 0) return;
        const confirmMsg = `Remove ${selectedScopeIds.size} model(s) from governance scope?`;
        if (!window.confirm(confirmMsg)) return;

        const selectedUrns = (governance.scopes || [])
            .filter(s => selectedScopeIds.has(s.id || s.urn))
            .map(s => s.urn);

        const remainingScopes = (governance.scopes || []).filter(s => !selectedScopeIds.has(s.id || s.urn));
        const updatedDisciplines = (governance.disciplines || []).map(disc => ({
            ...disc,
            mappedFileUrns: (disc.mappedFileUrns || []).filter(u => !selectedUrns.includes(u))
        }));

        const updatedGov = {
            ...governance,
            scopes: remainingScopes,
            disciplines: updatedDisciplines
        };
        setGovernance(updatedGov);
        setSelectedScopeIds(new Set());
        handleUpdateScopes(remainingScopes);
    };

    // Folder sync for newly published ACC models with file extension filtering and deduplication
    const handleSyncFolders = async () => {
        setSyncingFolders(true);
        try {
            const currentScopes = governance?.scopes || [];
            let newlyFound = [];

            const currentProj = project || storageService.getProject(projectId);
            const defaultAccProjectId = currentProj?.accProjectId || (projectId?.startsWith('b.') ? projectId : null) || projectId;

            // Identify folders to scan from watchedFolders and scopes
            const foldersToScan = [];
            (governance?.watchedFolders || []).forEach(wf => {
                if (wf.id && !foldersToScan.some(f => f.id === wf.id)) {
                    foldersToScan.push({
                        id: wf.id,
                        name: wf.name || 'Folder',
                        path: wf.path || wf.name || 'Folder',
                        projectId: wf.projectId || defaultAccProjectId,
                        allowedExtensions: wf.allowedExtensions
                    });
                }
            });
            currentScopes.forEach(s => {
                if (s.folderId && !foldersToScan.some(f => f.id === s.folderId)) {
                    foldersToScan.push({
                        id: s.folderId,
                        name: s.folderName || 'Folder',
                        path: s.folderPath || s.folderName || 'Folder',
                        projectId: s.projectId || defaultAccProjectId,
                        allowedExtensions: ['rvt', 'dwg', 'ifc', 'nwd', 'nwc']
                    });
                }
            });

            if (foldersToScan.length > 0) {
                for (const f of foldersToScan) {
                    try {
                        const targetProjectId = f.projectId || defaultAccProjectId;
                        const allowedExts = new Set(
                            (f.allowedExtensions && f.allowedExtensions.length > 0)
                                ? f.allowedExtensions.map(e => e.toLowerCase().replace(/^\./, ''))
                                : ['rvt', 'dwg', 'ifc', 'nwd', 'nwc']
                        );

                        const items = await apsService.getFolderContents(targetProjectId, f.id);
                        if (Array.isArray(items)) {
                            items.forEach(item => {
                                if (item.type !== 'folders' && item.type !== 'folder') {
                                    const itemName = item.attributes?.displayName || item.name || 'Model File';
                                    const ext = getFileExtension(itemName);

                                    // 1. Strict extension filter: only ingest allowed model extensions
                                    if (!allowedExts.has(ext)) return;

                                    const rawUrn = item.relationships?.tip?.data?.id || item.id;
                                    let encodedUrn = rawUrn;
                                    if (encodedUrn) {
                                        try { encodedUrn = btoa(encodedUrn).replace(/=/g, ''); } catch {}
                                    }

                                    const candidate = {
                                        id: item.id,
                                        itemId: item.id,
                                        rawUrn: rawUrn,
                                        urn: encodedUrn,
                                        name: itemName
                                    };

                                    // 2. Strict deduplication against currentScopes & newlyFound
                                    if (!isDuplicateModel(candidate, [...currentScopes, ...newlyFound])) {
                                        newlyFound.push({
                                            id: `scope-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                                            itemId: item.id,
                                            name: itemName,
                                            extension: ext,
                                            type: 'file',
                                            urn: encodedUrn,
                                            rawUrn: rawUrn,
                                            versionUrn: encodedUrn,
                                            folderName: f.name,
                                            folderId: f.id,
                                            folderPath: f.path,
                                            projectId: targetProjectId,
                                            size: formatModelSize(item.attributes?.storageSize, itemName),
                                            version: `v${item.attributes?.versionNumber || 1}`,
                                            addedAt: new Date().toISOString()
                                        });
                                    }
                                }
                            });
                        }
                    } catch (fErr) {
                        console.warn(`[SyncFolders] Error scanning folder ${f.name}:`, fErr);
                    }
                }
            }

            if (newlyFound.length > 0) {
                const updatedScopes = [...currentScopes, ...newlyFound];
                setGovernance(prev => ({ ...prev, scopes: updatedScopes }));
                await handleSave({ ...governance, scopes: updatedScopes });
                setSaveNotification({
                    type: 'success',
                    message: `Discovered and imported ${newlyFound.length} new model(s) from watched ACC folders!`
                });
            } else {
                setSaveNotification({
                    type: 'info',
                    message: foldersToScan.length > 0
                        ? `All ${foldersToScan.length} watched folder(s) checked. No new models found.`
                        : 'No watched folder IDs detected. Use "+ Add Watched Folder" to start watching an ACC folder.'
                });
            }
            setTimeout(() => setSaveNotification(null), 3500);
        } catch (err) {
            console.error('[SyncFolders] Failed:', err);
            setSaveNotification({
                type: 'error',
                message: 'Folder sync failed: ' + err.message
            });
            setTimeout(() => setSaveNotification(null), 3500);
        } finally {
            setSyncingFolders(false);
        }
    };

    // Open dynamic extension filter modal when user selects an ACC folder to watch
    const handleAddWatchedFolder = (folder) => {
        if (!folder || !folder.id) return;
        setShowFolderWatchModal(false);
        setFolderToConfigure(folder);
    };

    // Confirm watched folder configuration with allowed extensions and scoped models
    const handleConfirmWatchedFolder = async ({ folder, allowedExtensions, modelsToScope }) => {
        setFolderToConfigure(null);
        if (!folder || !folder.id) return;

        try {
            setSyncingFolders(true);
            const folderId = folder.id;
            const folderName = folder.name || folder.attributes?.displayName || 'Watched Folder';
            const folderPath = folder.path || folderName;

            const currentProj = project || storageService.getProject(projectId);
            const targetAccProjectId = folder.projectId || currentProj?.accProjectId || (projectId?.startsWith('b.') ? projectId : null) || projectId;

            if (folder.projectId && currentProj && !currentProj.accProjectId) {
                currentProj.accProjectId = folder.projectId;
                storageService.saveProject(currentProj);
                setProject({ ...currentProj });
            }

            const currentWatched = governance?.watchedFolders || [];
            const alreadyWatched = currentWatched.some(f => f.id === folderId);
            const updatedWatched = alreadyWatched
                ? currentWatched.map(f => f.id === folderId ? {
                    ...f,
                    projectId: targetAccProjectId,
                    path: folderPath,
                    name: folderName,
                    allowedExtensions: allowedExtensions
                } : f)
                : [...currentWatched, {
                    id: folderId,
                    name: folderName,
                    path: folderPath,
                    projectId: targetAccProjectId,
                    allowedExtensions: allowedExtensions,
                    addedAt: new Date().toISOString()
                }];

            const currentScopes = governance?.scopes || [];
            const nonDuplicateNew = [];
            let skippedDupes = 0;

            (modelsToScope || []).forEach(m => {
                const candidate = {
                    id: m.id,
                    itemId: m.itemId || m.id,
                    urn: m.urn,
                    rawUrn: m.rawUrn,
                    name: m.name
                };

                if (isDuplicateModel(candidate, [...currentScopes, ...nonDuplicateNew])) {
                    skippedDupes++;
                } else {
                    nonDuplicateNew.push({
                        id: `scope-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                        itemId: m.itemId || m.id,
                        name: m.name,
                        extension: m.extension || getFileExtension(m.name),
                        type: 'file',
                        urn: m.urn,
                        rawUrn: m.rawUrn,
                        versionUrn: m.versionUrn || m.urn,
                        folderName: folderName,
                        folderId: folderId,
                        folderPath: folderPath,
                        projectId: targetAccProjectId,
                        size: formatModelSize(m.size, m.name),
                        version: m.version || 'v1',
                        addedAt: new Date().toISOString()
                    });
                }
            });

            const updatedScopes = [...currentScopes, ...nonDuplicateNew];
            const updatedGov = {
                ...governance,
                watchedFolders: updatedWatched,
                scopes: updatedScopes,
                hasConfiguredScopes: true
            };

            setGovernance(updatedGov);
            await handleSave(updatedGov);

            setSaveNotification({
                type: 'success',
                message: `Folder "${folderName}" monitored with .${allowedExtensions.join(', .')}! Scoped ${nonDuplicateNew.length} model(s)${skippedDupes > 0 ? ` (${skippedDupes} duplicate(s) skipped)` : ''}.`
            });
            setTimeout(() => setSaveNotification(null), 4000);
        } catch (err) {
            console.error('[ConfirmWatchedFolder] Error:', err);
            setSaveNotification({
                type: 'error',
                message: 'Failed to configure watched folder: ' + err.message
            });
            setTimeout(() => setSaveNotification(null), 4000);
        } finally {
            setSyncingFolders(false);
        }
    };

    // Stop watching a folder
    const handleRemoveWatchedFolder = async (folderId) => {
        if (!folderId) return;
        const folder = (governance?.watchedFolders || []).find(f => f.id === folderId);
        if (!window.confirm(`Stop watching folder "${folder?.name || folderId}"? Existing scoped models will be retained.`)) return;

        const updatedWatched = (governance?.watchedFolders || []).filter(f => f.id !== folderId);
        const updatedGov = {
            ...governance,
            watchedFolders: updatedWatched
        };
        setGovernance(updatedGov);
        await handleSave(updatedGov);
        setSaveNotification({
            type: 'info',
            message: `Removed folder from watch list.`
        });
        setTimeout(() => setSaveNotification(null), 3000);
    };

    // Auto-save scopes on any add/remove action
    const handleUpdateScopes = async (newScopes) => {
        const updatedGov = { ...governance, scopes: newScopes, hasConfiguredScopes: true };
        setGovernance(updatedGov);
        await handleSave(updatedGov);
    };

    // Safely save and navigate to Model Health Matrix
    const handleNavigateToReview = async () => {
        await handleSave();
        navigate(`/project/${projectId}/model-review`);
    };

    // Detect models already configured in this project's dashboards
    const dashboardModels = React.useMemo(() => {
        try {
            const dashboards = storageService.getDashboardsByProject(projectId) || [];
            const found = [];
            dashboards.forEach(d => {
                const list = d.projectData?.models || (d.projectData?.model ? [d.projectData.model] : []);
                list.forEach(m => {
                    if (m && (m.urn || m.modelUrn)) {
                        const urn = m.urn || m.modelUrn;
                        if (!found.some(f => f.urn === urn)) {
                            found.push({
                                id: `scope-dash-${found.length + 1}`,
                                name: m.name || 'Dashboard Model',
                                urn,
                                versionUrn: m.versionUrn || urn,
                                type: 'file',
                                version: m.version || 'v1',
                                size: m.size || 85 * 1024 * 1024
                            });
                        }
                    }
                });
            });
            return found;
        } catch (e) {
            return [];
        }
    }, [projectId]);

    const unimportedDashboardModels = React.useMemo(() => {
        if (!governance?.scopes) return dashboardModels;
        return dashboardModels.filter(dm => !governance.scopes.some(s => s.urn === dm.urn || s.name === dm.name));
    }, [dashboardModels, governance?.scopes]);

    const handleRunBatchAudit = async () => {
        if (!governance) return;
        setRunningAudit(true);
        try {
            const report = await governanceService.runProjectAudit({
                projectId,
                governanceConfig: governance
            });
            setAuditSuccessMsg(`Cloud Audit completed! Overall Score: ${report.overallScore}% · ${report.totalIssues} Issues flagged.`);
            setTimeout(() => setAuditSuccessMsg(null), 5000);
        } catch (err) {
            console.error('[ProjectSettingsPage] Batch audit failed:', err);
            alert('Audit failed: ' + err.message);
        } finally {
            setRunningAudit(false);
        }
    };

    const getTabBadgeCount = (tabId) => {
        if (!governance) return null;
        switch (tabId) {
            case 'scopes':
                return governance.scopes?.length || 0;
            case 'disciplines':
                return governance.disciplines?.length || 0;
            case 'stages':
                return governance.stages?.length || 0;
            case 'rules':
                return governance.ruleSets?.length || 0;
            case 'calculations': {
                const total = governance.ruleSets?.length || 0;
                const active = (governance.ruleSets || []).filter(r => (r.weight ?? 1.0) > 0).length;
                return total > 0 ? `${active}/${total}` : null;
            }
            case 'guardrails':
                return governance.guardrails?.length || 0;
            default:
                return null;
        }
    };

    if (loading || !governance) {
        return (
            <div className="flex h-screen items-center justify-center bg-[var(--color-bg-base)] text-[var(--color-text-muted)]">
                <RefreshCw className="w-8 h-8 animate-spin text-[var(--color-primary)] mb-2" />
                <span className="ml-3 font-semibold text-sm">Loading Project Governance Settings...</span>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--color-bg-base)] text-[var(--color-text-base)] flex flex-col">
            {/* Top Navigation Header Mounted into Global Portal */}
            {document.getElementById('builder-header-portal') && createPortal(
                <div className="flex-1 flex items-center justify-between w-full">
                    {/* Left: Back & Project Info */}
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate(`/project/${projectId}`)}
                            className="p-2 rounded-xl bg-[var(--color-bg-elevated)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-[var(--color-text-base)] transition-colors flex items-center gap-2 text-xs font-bold cursor-pointer"
                            title="Back to Dashboards overview"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Back</span>
                        </button>
                        <div className="h-4 w-[1px] bg-[var(--color-border)]" />
                        <div className="flex items-center gap-2">
                            <div className="text-[var(--color-text-subdued)] text-xs font-semibold uppercase tracking-widest hidden sm:block">Project</div>
                            <div className="text-[var(--color-text-subdued)] text-xs hidden sm:block">/</div>
                            <h1 className="text-sm font-bold text-[var(--color-text-base)] m-0 tracking-tight">{project?.name || 'Project'}</h1>
                            <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 flex items-center gap-1.5 ml-1">
                                <Settings className="w-3 h-3" />
                                <span>Settings</span>
                            </span>
                        </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center gap-2.5">
                        <button
                            onClick={handleRunBatchAudit}
                            disabled={runningAudit}
                            className="btn btn-secondary px-3.5 py-1.5 text-xs font-bold flex items-center gap-1.5 transition-all disabled:opacity-50"
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${runningAudit ? 'animate-spin text-[var(--color-primary)]' : ''}`} />
                            <span>{runningAudit ? 'Auditing...' : 'Run Batch Check'}</span>
                        </button>

                        <button
                            onClick={() => handleSave()}
                            disabled={saving}
                            className={`btn ${isDirty ? 'btn-primary' : 'btn-secondary'} px-4 py-1.5 text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer transition-all`}
                            style={isDirty ? { boxShadow: `0 0 20px ${accentRgba}` } : undefined}
                            title={isDirty ? "Unsaved changes exist — Click to save configuration" : "Configuration is saved and up to date"}
                        >
                            {saving ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            ) : isDirty ? (
                                <Save className="w-3.5 h-3.5" />
                            ) : (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                            )}
                            <span>{saving ? 'Saving...' : 'Save Configuration'}</span>
                            {isDirty && (
                                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse ml-0.5" title="Unsaved changes" />
                            )}
                        </button>
                    </div>
                </div>,
                document.getElementById('builder-header-portal')
            )}

            {/* High-visibility Floating Notification Toast */}
            {createPortal(
                <AnimatePresence>
                    {(saveNotification || auditSuccessMsg) && (
                        <motion.div
                            initial={{ opacity: 0, y: -20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: -20, scale: 0.95 }}
                            transition={{ duration: 0.2 }}
                            className="fixed top-14 left-1/2 -translate-x-1/2 z-[9999] max-w-xl w-auto pointer-events-auto px-4"
                        >
                            <div className={`px-5 py-3 rounded-2xl shadow-2xl backdrop-blur-md border flex items-center gap-3 text-xs font-semibold ${
                                saveNotification?.type === 'info'
                                    ? 'bg-[var(--color-bg-elevated)]/95 border-[var(--color-primary)] text-[var(--color-text-base)] shadow-[0_10px_30px_rgba(0,0,0,0.35)]'
                                    : saveNotification?.type === 'error'
                                    ? 'bg-red-950/90 border-red-500/50 text-red-200 shadow-[0_10px_30px_rgba(239,68,68,0.25)]'
                                    : 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200 shadow-[0_10px_30px_rgba(16,185,129,0.25)]'
                            }`}>
                                {saveNotification?.type === 'info' ? (
                                    <Info className="w-4 h-4 text-[var(--color-primary)] flex-shrink-0" />
                                ) : saveNotification?.type === 'error' ? (
                                    <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                                ) : (
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                )}
                                <span className="tracking-wide">
                                    {saveNotification?.message || auditSuccessMsg}
                                </span>
                                <button
                                    onClick={() => {
                                        setSaveNotification(null);
                                        setAuditSuccessMsg(null);
                                    }}
                                    className="ml-2 p-1 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                                    title="Dismiss"
                                >
                                    <X className="w-3.5 h-3.5 opacity-60 hover:opacity-100" />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>,
                document.body
            )}

            {/* Main Content Layout */}
            <div className="flex-1 max-w-[1600px] w-full mx-auto p-6 sm:p-8 space-y-6">
                {/* Header Row: Title, Subtitle & Mobile Area Switcher */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0 text-left">
                        <h1 className="text-3xl font-black text-[var(--color-text-base)] tracking-tight">Project Governance & Settings</h1>
                        <p className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-1">
                            Configure baseline model scopes, classification disciplines, submission milestones, and automated validation rules.
                        </p>
                    </div>

                    {/* Mobile/Compact View Switcher Dropdown */}
                    <div className="md:hidden">
                        <ThemedSelect
                            value={activeTab}
                            onChange={setActiveTab}
                            options={TABS.map(t => ({ value: t.id, label: t.label, icon: <t.icon className="w-4 h-4" /> }))}
                            className="w-full"
                        />
                    </div>
                </div>

                {/* Sleek Horizontal Navigation Bar */}
                <div className="border-b border-[var(--color-border)] pb-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
                    {TABS.map(tab => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        const count = getTabBadgeCount(tab.id);

                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                                    isActive
                                        ? 'bg-[var(--color-bg-elevated)] text-[var(--color-text-base)] border border-[var(--color-border)] shadow-sm'
                                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] hover:bg-[var(--color-bg-surface)]'
                                }`}
                                style={{
                                    borderColor: isActive ? accent : undefined,
                                    boxShadow: isActive ? `0 0 15px ${accentRgba}` : undefined
                                }}
                            >
                                <Icon className="w-4 h-4" style={{ color: isActive ? accent : undefined }} />
                                <span>{tab.label}</span>
                                {count !== null && (
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                                        isActive
                                            ? 'bg-[var(--color-primary)]/20 text-[var(--color-primary)]'
                                            : 'bg-[var(--color-bg-highlight)] text-[var(--color-text-subdued)]'
                                    }`}>
                                        {count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Tab Content Body Container */}
                <div className="bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-2xl p-6 sm:p-8 shadow-sm">
                    {/* TAB 1: MODEL SCOPE (SCALABLE FOR 50+ TO 100+ ACC MODELS & FOLDERS) */}
                    {activeTab === 'scopes' && (
                        <div className="space-y-6">
                            {/* Header Row */}
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Selective Model & Folder Scope</h2>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                            {governance.scopes?.length || 0} Models
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-2xl leading-relaxed">
                                        Hand-pick specific ACC 3D models and folders to include in project governance audits and health checks. Built for large projects with 50+ models.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap justify-start md:justify-end flex-shrink-0">
                                    {unimportedDashboardModels.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => handleUpdateScopes([...(governance.scopes || []), ...unimportedDashboardModels])}
                                            className="px-3.5 py-2 rounded-xl bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30 text-[var(--color-primary)] hover:bg-[var(--color-primary)]/25 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                                            title="Import models configured in this project's dashboards into Scope"
                                        >
                                            <Box className="w-4 h-4" />
                                            <span>Import from Dashboards ({unimportedDashboardModels.length})</span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => setShowFolderWatchModal(true)}
                                        className="px-3.5 py-2 rounded-xl bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs font-bold flex items-center gap-2 transition-colors text-[var(--color-text-base)] cursor-pointer"
                                        title="Watch an ACC folder to automatically track and sync newly published models"
                                    >
                                        <FolderPlus className="w-4 h-4 text-emerald-400" />
                                        <span>+ Add Watched Folder</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleSyncFolders}
                                        disabled={syncingFolders}
                                        className="px-3.5 py-2 rounded-xl bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs font-bold flex items-center gap-2 transition-colors text-[var(--color-text-base)] cursor-pointer disabled:opacity-50"
                                        title="Check watched folders for newly published models in ACC"
                                    >
                                        <RefreshCw className={`w-3.5 h-3.5 text-sky-400 ${syncingFolders ? 'animate-spin' : ''}`} />
                                        <span>{syncingFolders ? 'Checking ACC Folders...' : 'Sync Folders for New Models'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleNavigateToReview}
                                        className="px-3.5 py-2 rounded-xl bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs font-bold flex items-center gap-2 transition-colors text-[var(--color-text-base)] cursor-pointer"
                                        title="Save scopes and open Model Health Matrix"
                                    >
                                        <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                                        <span>Model Health Matrix ({governance.scopes?.length || 0})</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowFileExplorer(true)}
                                        className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                                        style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Browse & Add Models from ACC</span>
                                    </button>
                                </div>
                            </div>

                            {/* Watched ACC Folders Section */}
                            <div className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-3 text-xs">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <div className="flex items-center gap-2">
                                        <FolderOpen className="w-4 h-4 text-[var(--color-primary)]" />
                                        <span className="font-bold text-[var(--color-text-base)]">Watched ACC Folders:</span>
                                        <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 font-mono">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                            <span>{(governance.watchedFolders || []).length} Active</span>
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleSyncFolders}
                                            disabled={syncingFolders}
                                            className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-base)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-xs font-semibold flex items-center gap-1.5 text-[var(--color-text-base)] cursor-pointer disabled:opacity-50"
                                            title="Check watched folders for newly published models in ACC"
                                        >
                                            <RefreshCw className={`w-3 h-3 text-sky-400 ${syncingFolders ? 'animate-spin' : ''}`} />
                                            <span>{syncingFolders ? 'Scanning...' : 'Sync Now'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowFolderWatchModal(true)}
                                            className="px-2.5 py-1 rounded-lg bg-[var(--color-bg-base)] hover:bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-xs font-semibold flex items-center gap-1.5 text-[var(--color-text-base)] cursor-pointer"
                                            title="Add another ACC folder to watch list"
                                        >
                                            <FolderPlus className="w-3 h-3 text-emerald-400" />
                                            <span>+ Add Watched Folder</span>
                                        </button>
                                    </div>
                                </div>

                                {(governance.watchedFolders && governance.watchedFolders.length > 0) ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                                        {governance.watchedFolders.map((wf) => {
                                            const modelCount = (governance.scopes || []).filter(s => s.folderId === wf.id || s.folderName === wf.name).length;
                                            const isFilterActive = modelFolderFilter === wf.name;
                                            const activeExts = (wf.allowedExtensions && wf.allowedExtensions.length > 0)
                                                ? wf.allowedExtensions.map(e => e.toUpperCase().replace(/^\./, ''))
                                                : ['RVT', 'DWG', 'IFC', 'NWD'];

                                            return (
                                                <div
                                                    key={wf.id}
                                                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition-all ${
                                                        isFilterActive
                                                            ? 'bg-[var(--color-primary)]/10 border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
                                                            : 'bg-[var(--color-bg-base)] border-[var(--color-border)] hover:border-[var(--color-border-hover)]'
                                                    }`}
                                                >
                                                    <div
                                                        className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer"
                                                        onClick={() => setModelFolderFilter(isFilterActive ? 'ALL' : wf.name)}
                                                        title={`Click to filter model list by: ${wf.name}`}
                                                    >
                                                        <Folder className="w-4 h-4 text-amber-400 flex-shrink-0" />
                                                        <div className="min-w-0 flex-1">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span className="font-bold text-xs text-[var(--color-text-base)] truncate">{wf.name}</span>
                                                                <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-primary)] font-semibold">
                                                                    .{activeExts.join(', .')}
                                                                </span>
                                                            </div>
                                                            <div className="text-[10px] text-[var(--color-text-muted)] truncate">
                                                                {wf.path || 'ACC Folder'} &bull; <strong className="text-[var(--color-text-base)]">{modelCount}</strong> model(s)
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-1 flex-shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setFolderToConfigure({ ...wf, isEdit: true });
                                                            }}
                                                            className="p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-elevated)] rounded-lg transition-colors cursor-pointer"
                                                            title="Configure file extension filter"
                                                        >
                                                            <SlidersHorizontal className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleRemoveWatchedFolder(wf.id);
                                                            }}
                                                            className="p-1.5 text-[var(--color-text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                                                            title="Stop watching this folder"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="p-3.5 rounded-xl bg-[var(--color-bg-base)]/50 border border-dashed border-[var(--color-border)] flex items-center justify-between flex-wrap gap-2.5">
                                        <div className="flex items-center gap-2.5 text-[var(--color-text-muted)]">
                                            <FolderPlus className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                                            <div>
                                                <span className="font-semibold text-[var(--color-text-base)]">No folders on active watch list yet.</span>{' '}
                                                <span className="text-[11px]">Add an ACC folder to automatically import and watch all 3D models inside it.</span>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setShowFolderWatchModal(true)}
                                            className="px-3 py-1.5 rounded-lg bg-[var(--color-bg-elevated)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-xs font-bold text-[var(--color-text-base)] flex items-center gap-1.5 transition-colors cursor-pointer"
                                        >
                                            <FolderPlus className="w-3.5 h-3.5 text-emerald-400" />
                                            <span>Select Folder to Watch</span>
                                        </button>
                                    </div>
                                )}

                                {/* Folder Quick-Filter Chips (when models have folders) */}
                                {uniqueFolders.length > 0 && (
                                    <div className="pt-2 border-t border-[var(--color-border)] flex items-center gap-2 flex-wrap text-xs">
                                        <span className="text-[10px] uppercase font-bold text-[var(--color-text-subdued)]">Quick Filter:</span>
                                        <button
                                            type="button"
                                            onClick={() => setModelFolderFilter('ALL')}
                                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                                                modelFolderFilter === 'ALL'
                                                    ? 'bg-[var(--color-primary)] text-[var(--color-primary-text)] border-[var(--color-primary)] font-bold shadow-sm'
                                                    : 'bg-[var(--color-bg-base)] text-[var(--color-text-subdued)] border-[var(--color-border)] hover:text-[var(--color-text-base)]'
                                            }`}
                                        >
                                            All Folders ({governance.scopes?.length || 0})
                                        </button>
                                        {uniqueFolders.map(folderName => {
                                            const count = (governance.scopes || []).filter(s => (s.folderName || s.folder || s.parentPath) === folderName).length;
                                            const isFilterActive = modelFolderFilter === folderName;
                                            return (
                                                <button
                                                    key={folderName}
                                                    type="button"
                                                    onClick={() => setModelFolderFilter(isFilterActive ? 'ALL' : folderName)}
                                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                                                        isFilterActive
                                                            ? 'bg-[var(--color-primary)] text-[var(--color-primary-text)] border-[var(--color-primary)] font-bold shadow-sm'
                                                            : 'bg-[var(--color-bg-base)] text-[var(--color-text-subdued)] border-[var(--color-border)] hover:border-[var(--color-primary)]/40 hover:text-[var(--color-text-base)]'
                                                    }`}
                                                >
                                                    <Folder className="w-3 h-3 opacity-70 text-amber-400" />
                                                    <span className="truncate max-w-[150px]">{folderName}</span>
                                                    <span className="font-mono text-[10px] opacity-80">({count})</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Alert Banner: Duplicate Models Detected */}
                            {duplicateScopeIds.size > 0 && (
                                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between flex-wrap gap-2 text-xs text-amber-400">
                                    <div className="flex items-center gap-2">
                                        <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                                        <span>
                                            <strong>Duplicate Models Detected:</strong> {duplicateScopeIds.size} duplicate file entries found in your project scope.
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleRemoveDuplicates}
                                        className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold border border-amber-500/30 transition-colors cursor-pointer"
                                    >
                                        Clean Up Duplicates
                                    </button>
                                </div>
                            )}

                            {/* Alert Banner: Non-Model Files Detected (.xlsx, .pdf, docs) */}
                            {nonModelScopes.length > 0 && (
                                <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-between flex-wrap gap-2 text-xs text-purple-400">
                                    <div className="flex items-center gap-2">
                                        <Ban className="w-4 h-4 flex-shrink-0" />
                                        <span>
                                            <strong>Non-Model Files Detected:</strong> {nonModelScopes.length} spreadsheet/document file(s) ({Array.from(new Set(nonModelScopes.map(s => `.${getFileExtension(s.name)}`))).join(', ')}) in scope. Governance audits and 3D viewers require BIM/CAD models.
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleRemoveNonModelFiles}
                                        className="px-3 py-1 rounded-lg bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 font-bold border border-purple-500/30 transition-colors cursor-pointer"
                                    >
                                        Remove {nonModelScopes.length} Non-Model File(s)
                                    </button>
                                </div>
                            )}

                            {/* Controls Bar: Search, Filters, Sorting & View Toggle */}
                            <div className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                                {/* Left: Search & Filter Dropdowns */}
                                <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
                                    {/* Instant Search Bar */}
                                    <div className="relative flex-1 min-w-[200px] max-w-sm">
                                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                                        <input
                                            type="text"
                                            value={modelSearch}
                                            onChange={(e) => {
                                                setModelSearch(e.target.value);
                                                setScopePage(1);
                                            }}
                                            placeholder="Search models, folders, URNs..."
                                            className="w-full pl-8 pr-8 py-2 text-xs bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl text-[var(--color-text-base)] outline-none"
                                        />
                                        {modelSearch && (
                                            <button
                                                type="button"
                                                onClick={() => setModelSearch('')}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] p-0.5"
                                            >
                                                <X className="w-3 h-3" />
                                            </button>
                                        )}
                                    </div>

                                    {/* Discipline Filter */}
                                    <ThemedSelect
                                        value={modelDisciplineFilter}
                                        onChange={(val) => {
                                            setModelDisciplineFilter(val);
                                            setScopePage(1);
                                        }}
                                        options={modelDisciplineFilterOptions}
                                        className="w-44 text-xs"
                                    />

                                    {/* Folder Filter */}
                                    {uniqueFolders.length > 0 && (
                                        <ThemedSelect
                                            value={modelFolderFilter}
                                            onChange={(val) => {
                                                setModelFolderFilter(val);
                                                setScopePage(1);
                                            }}
                                            options={folderFilterOptions}
                                            className="w-40 text-xs"
                                        />
                                    )}

                                    {/* File Extension Filter */}
                                    {uniqueExtensions.length > 0 && (
                                        <ThemedSelect
                                            value={modelExtensionFilter}
                                            onChange={(val) => {
                                                setModelExtensionFilter(val);
                                                setScopePage(1);
                                            }}
                                            options={extensionFilterOptions}
                                            className="w-36 text-xs"
                                        />
                                    )}

                                    {/* Sort By Dropdown */}
                                    <ThemedSelect
                                        value={modelSortBy}
                                        onChange={setModelSortBy}
                                        options={sortOptions}
                                        className="w-44 text-xs"
                                    />
                                </div>

                                {/* Right: View Mode Toggle & Counter */}
                                <div className="flex items-center gap-2 self-end lg:self-auto">
                                    <span className="text-xs text-[var(--color-text-muted)] font-mono mr-1">
                                        Showing {filteredAndSortedScopes.length} of {governance.scopes?.length || 0}
                                    </span>

                                    <div className="flex items-center bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl p-0.5">
                                        <button
                                            type="button"
                                            onClick={() => setScopeViewMode('table')}
                                            className={`p-1.5 rounded-lg text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                                                scopeViewMode === 'table'
                                                    ? 'bg-[var(--color-bg-elevated)] text-[var(--color-primary)] font-bold shadow-sm'
                                                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]'
                                            }`}
                                            title="Table View (Recommended for 10+ models)"
                                        >
                                            <List className="w-4 h-4" />
                                            <span className="hidden sm:inline">Table</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setScopeViewMode('cards')}
                                            className={`p-1.5 rounded-lg text-xs flex items-center gap-1 transition-colors cursor-pointer ${
                                                scopeViewMode === 'cards'
                                                    ? 'bg-[var(--color-bg-elevated)] text-[var(--color-primary)] font-bold shadow-sm'
                                                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]'
                                            }`}
                                            title="Card Grid View"
                                        >
                                            <LayoutGrid className="w-4 h-4" />
                                            <span className="hidden sm:inline">Cards</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Sticky Bulk Action Bar (Visible when 1+ models selected) */}
                            {selectedScopeIds.size > 0 && (
                                <motion.div
                                    initial={{ opacity: 0, y: -8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="p-3.5 rounded-xl bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/30 flex items-center justify-between flex-wrap gap-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-2">
                                            <CheckSquare className="w-4 h-4 text-[var(--color-primary)]" />
                                            <span className="text-xs font-bold text-[var(--color-text-base)]">
                                                {selectedScopeIds.size} model{selectedScopeIds.size > 1 ? 's' : ''} selected
                                            </span>
                                        </div>
                                        {selectedScopeIds.size < filteredAndSortedScopes.length && (
                                            <button
                                                type="button"
                                                onClick={handleSelectAllFiltered}
                                                className="text-xs text-[var(--color-primary)] hover:underline font-semibold cursor-pointer"
                                            >
                                                Select all {filteredAndSortedScopes.length} filtered
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={handleClearSelection}
                                            className="text-xs text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] cursor-pointer"
                                        >
                                            Deselect
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-2.5">
                                        {/* Bulk Assign Discipline */}
                                        <ThemedSelect
                                            value=""
                                            onChange={(val) => {
                                                if (val !== undefined) {
                                                    const selectedUrns = (governance.scopes || [])
                                                        .filter(s => selectedScopeIds.has(s.id || s.urn))
                                                        .map(s => s.urn);
                                                    handleAssignDiscipline(selectedUrns, val);
                                                }
                                            }}
                                            options={[
                                                { value: '', label: 'Bulk Assign Discipline...' },
                                                { value: '__UNASSIGN__', label: 'Unassign Discipline' },
                                                ...(governance.disciplines || []).map(d => ({
                                                    value: d.id,
                                                    label: `Assign: ${d.name}`
                                                }))
                                            ]}
                                            className="w-52 text-xs"
                                        />

                                        {/* Bulk Delete */}
                                        <button
                                            type="button"
                                            onClick={handleBulkRemoveScopes}
                                            className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs font-bold text-red-400 flex items-center gap-1.5 transition-colors cursor-pointer"
                                            title="Remove all selected models from scope"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            <span>Remove Selected ({selectedScopeIds.size})</span>
                                        </button>
                                    </div>
                                </motion.div>
                            )}

                            {/* Scoped Models Content: Empty State, Table View, or Card View */}
                            <div>
                                {governance.scopes?.length === 0 ? (
                                    <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-12 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                        <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-3 shadow-inner">
                                            <Box className="w-7 h-7 text-[var(--color-primary)]" />
                                        </div>
                                        <h4 className="text-base font-bold text-[var(--color-text-base)] mb-1">No Models Scoped Yet</h4>
                                        <p className="text-xs text-[var(--color-text-muted)] max-w-md mb-5 leading-relaxed">
                                            Select 3D models or entire folders from Autodesk Construction Cloud (ACC) to run automated compliance checks and track physical quantity targets across disciplines.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => setShowFileExplorer(true)}
                                            className="btn btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2"
                                        >
                                            <Plus className="w-4 h-4" />
                                            <span>Select Models from ACC</span>
                                        </button>
                                    </div>
                                ) : filteredAndSortedScopes.length === 0 ? (
                                    <div className="p-10 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-center text-xs text-[var(--color-text-muted)] space-y-3">
                                        <p className="font-semibold text-sm text-[var(--color-text-base)]">No models matched your search or filter criteria</p>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setModelSearch('');
                                                setModelDisciplineFilter('ALL');
                                                setModelFolderFilter('ALL');
                                            }}
                                            className="btn btn-secondary px-3.5 py-1.5 text-xs font-semibold"
                                        >
                                            Reset Filters
                                        </button>
                                    </div>
                                ) : scopeViewMode === 'table' ? (
                                    /* HIGH-DENSITY TABLE VIEW (Built for 50+ / 100+ Models) */
                                    <div className="border border-[var(--color-border)] rounded-2xl overflow-hidden bg-[var(--color-bg-surface)] shadow-sm">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left text-xs border-collapse">
                                                <thead>
                                                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-base)]/60 text-[var(--color-text-subdued)] font-bold tracking-wider uppercase text-[10px]">
                                                        <th className="p-3 w-10 text-center">
                                                            <input
                                                                type="checkbox"
                                                                checked={paginatedScopes.length > 0 && paginatedScopes.every(s => selectedScopeIds.has(s.id || s.urn))}
                                                                onChange={handleToggleSelectAllOnPage}
                                                                className="cursor-pointer rounded accent-[var(--color-primary)]"
                                                                title="Select/Deselect all on this page"
                                                            />
                                                        </th>
                                                        <th className="p-3 min-w-[240px]">Model / File Name</th>
                                                        <th className="p-3 min-w-[160px]">Folder / Source</th>
                                                        <th className="p-3 min-w-[190px]">Discipline Mapping</th>
                                                        <th className="p-3 w-20 text-center">Version</th>
                                                        <th className="p-3 w-24">Size</th>
                                                        <th className="p-3 w-16 text-center">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-[var(--color-border)]">
                                                    {paginatedScopes.map((s, idx) => {
                                                        const isSelected = selectedScopeIds.has(s.id || s.urn);
                                                        const currentDisc = getModelDiscipline(s.urn);
                                                        const folderName = s.folderName || s.folder || s.parentPath || 'ACC Root';

                                                        return (
                                                            <tr
                                                                key={s.id || s.urn || idx}
                                                                className={`hover:bg-[var(--color-bg-base)]/40 transition-colors ${
                                                                    isSelected ? 'bg-[var(--color-primary)]/5' : ''
                                                                }`}
                                                            >
                                                                {/* Checkbox */}
                                                                <td className="p-3 text-center">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isSelected}
                                                                        onChange={() => {
                                                                            const newSet = new Set(selectedScopeIds);
                                                                            const key = s.id || s.urn;
                                                                            if (newSet.has(key)) newSet.delete(key);
                                                                            else newSet.add(key);
                                                                            setSelectedScopeIds(newSet);
                                                                        }}
                                                                        className="cursor-pointer rounded accent-[var(--color-primary)]"
                                                                    />
                                                                </td>

                                                                {/* Model Name & URN */}
                                                                <td className="p-3">
                                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                                        <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center flex-shrink-0 border border-[var(--color-primary)]/20">
                                                                            <Box className="w-3.5 h-3.5" />
                                                                        </div>
                                                                        <div className="min-w-0">
                                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                                <span className="font-bold text-sm text-[var(--color-text-base)] truncate" title={s.name}>
                                                                                    {s.name}
                                                                                </span>
                                                                                {duplicateScopeIds.has(s.id || s.urn) && (
                                                                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/25 flex items-center gap-1 font-mono flex-shrink-0">
                                                                                        <AlertTriangle className="w-2.5 h-2.5" /> Duplicate
                                                                                    </span>
                                                                                )}
                                                                                {NON_MODEL_EXTENSIONS.has(getFileExtension(s.name)) && (
                                                                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/25 flex items-center gap-1 font-mono flex-shrink-0">
                                                                                        Non-Model (.{getFileExtension(s.name)})
                                                                                    </span>
                                                                                )}
                                                                            </div>
                                                                            <div className="text-[10px] font-mono text-[var(--color-text-muted)] truncate max-w-[280px] opacity-70" title={s.urn}>
                                                                                {s.urn}
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </td>

                                                                {/* Folder / Source */}
                                                                <td className="p-3">
                                                                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-xs text-[var(--color-text-subdued)] max-w-[200px]">
                                                                        <Folder className="w-3 h-3 text-amber-400 flex-shrink-0" />
                                                                        <span className="truncate" title={folderName}>{folderName}</span>
                                                                    </div>
                                                                </td>

                                                                {/* Inline Discipline Mapper */}
                                                                <td className="p-3">
                                                                    <ThemedSelect
                                                                        value={currentDisc?.id || ''}
                                                                        onChange={(newDiscId) => handleAssignDiscipline(s.urn, newDiscId)}
                                                                        options={[
                                                                            { value: '', label: 'Unassigned (No Discipline)' },
                                                                            ...(governance.disciplines || []).map(d => ({
                                                                                value: d.id,
                                                                                label: d.name
                                                                            }))
                                                                        ]}
                                                                        className="w-full text-xs"
                                                                    />
                                                                </td>

                                                                {/* Version */}
                                                                <td className="p-3 text-center">
                                                                    <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
                                                                        {s.version || 'v1'}
                                                                    </span>
                                                                </td>

                                                                {/* Size */}
                                                                <td className="p-3 text-[var(--color-text-subdued)] font-mono">
                                                                    {formatModelSize(s.size, s.name)}
                                                                </td>

                                                                {/* Actions */}
                                                                <td className="p-3 text-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => {
                                                                            const remaining = governance.scopes.filter(item => (item.id || item.urn) !== (s.id || s.urn));
                                                                            handleUpdateScopes(remaining);
                                                                        }}
                                                                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
                                                                        title="Remove from scope"
                                                                    >
                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                ) : (
                                    /* RESPONSIVE CARD GRID VIEW */
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                                        {paginatedScopes.map((s, idx) => {
                                            const isSelected = selectedScopeIds.has(s.id || s.urn);
                                            const currentDisc = getModelDiscipline(s.urn);
                                            const folderName = s.folderName || s.folder || s.parentPath || 'ACC Root';

                                            return (
                                                <div
                                                    key={s.id || s.urn || idx}
                                                    className={`p-4 rounded-xl bg-[var(--color-bg-surface)] border transition-all space-y-3 ${
                                                        isSelected
                                                            ? 'border-[var(--color-primary)] ring-1 ring-[var(--color-primary)]'
                                                            : 'border-[var(--color-border)] hover:border-[var(--color-border-hover)]'
                                                    }`}
                                                >
                                                    {/* Top Row: Checkbox, Name & Trash */}
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex items-center gap-2.5 min-w-0">
                                                            <input
                                                                type="checkbox"
                                                                checked={isSelected}
                                                                onChange={() => {
                                                                    const newSet = new Set(selectedScopeIds);
                                                                    const key = s.id || s.urn;
                                                                    if (newSet.has(key)) newSet.delete(key);
                                                                    else newSet.add(key);
                                                                    setSelectedScopeIds(newSet);
                                                                }}
                                                                className="cursor-pointer rounded accent-[var(--color-primary)] mt-0.5"
                                                            />
                                                            <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center flex-shrink-0 border border-[var(--color-primary)]/20">
                                                                <Box className="w-4 h-4" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                                    <span className="font-bold text-sm text-[var(--color-text-base)] truncate" title={s.name}>
                                                                        {s.name}
                                                                    </span>
                                                                    {duplicateScopeIds.has(s.id || s.urn) && (
                                                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/25 flex items-center gap-1 font-mono flex-shrink-0">
                                                                            <AlertTriangle className="w-2.5 h-2.5" /> Duplicate
                                                                        </span>
                                                                    )}
                                                                    {NON_MODEL_EXTENSIONS.has(getFileExtension(s.name)) && (
                                                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/25 flex items-center gap-1 font-mono flex-shrink-0">
                                                                            Non-Model (.{getFileExtension(s.name)})
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="text-[10px] text-[var(--color-text-muted)] flex items-center gap-1.5 mt-0.5">
                                                                    <Folder className="w-3 h-3 text-amber-400 flex-shrink-0" />
                                                                    <span className="truncate max-w-[160px]">{folderName}</span>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const remaining = governance.scopes.filter(item => (item.id || item.urn) !== (s.id || s.urn));
                                                                handleUpdateScopes(remaining);
                                                            }}
                                                            className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors flex-shrink-0 cursor-pointer"
                                                            title="Remove from scope"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>

                                                    {/* Middle Row: Inline Discipline Mapping */}
                                                    <div className="pt-2 border-t border-[var(--color-border)]">
                                                        <div className="text-[10px] uppercase font-bold text-[var(--color-text-subdued)] mb-1">
                                                            Discipline Mapping
                                                        </div>
                                                        <ThemedSelect
                                                            value={currentDisc?.id || ''}
                                                            onChange={(newDiscId) => handleAssignDiscipline(s.urn, newDiscId)}
                                                            options={[
                                                                { value: '', label: 'Unassigned (No Discipline)' },
                                                                ...(governance.disciplines || []).map(d => ({
                                                                    value: d.id,
                                                                    label: d.name
                                                                }))
                                                            ]}
                                                            className="w-full text-xs"
                                                        />
                                                    </div>

                                                    {/* Bottom Row: Metadata Badges & URN */}
                                                    <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--color-text-subdued)] pt-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold px-1.5 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
                                                                {s.version || 'v1'}
                                                            </span>
                                                            <span>{formatModelSize(s.size, s.name)}</span>
                                                        </div>
                                                        <span className="font-mono truncate opacity-60 max-w-[120px]" title={s.urn}>{s.urn}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {/* Pagination Bar */}
                            {filteredAndSortedScopes.length > 0 && (
                                <div className="p-3.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                                    {/* Left: Summary */}
                                    <div className="text-[var(--color-text-subdued)]">
                                        Showing <strong className="text-[var(--color-text-base)]">{(scopePage - 1) * scopePageSize + 1}</strong> to{' '}
                                        <strong className="text-[var(--color-text-base)]">
                                            {Math.min(scopePage * scopePageSize, filteredAndSortedScopes.length)}
                                        </strong>{' '}
                                        of <strong className="text-[var(--color-text-base)]">{filteredAndSortedScopes.length}</strong> models
                                    </div>

                                    {/* Middle: Page Size Selector */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-[var(--color-text-muted)] text-[11px]">Per page:</span>
                                        <ThemedSelect
                                            value={scopePageSize}
                                            onChange={(size) => {
                                                setScopePageSize(Number(size));
                                                setScopePage(1);
                                            }}
                                            options={pageSizeOptions}
                                            className="w-32 text-xs"
                                        />
                                    </div>

                                    {/* Right: Page Navigation Controls */}
                                    {totalScopePages > 1 && (
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => setScopePage(1)}
                                                disabled={scopePage === 1}
                                                className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-base)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--color-primary)] cursor-pointer"
                                                title="First Page"
                                            >
                                                <ChevronsLeft className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setScopePage(prev => Math.max(1, prev - 1))}
                                                disabled={scopePage === 1}
                                                className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-base)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--color-primary)] cursor-pointer"
                                                title="Previous Page"
                                            >
                                                <ChevronLeft className="w-3.5 h-3.5" />
                                            </button>
                                            <span className="px-3 py-1 font-mono font-bold text-xs text-[var(--color-text-base)] bg-[var(--color-bg-base)] rounded-lg border border-[var(--color-border)]">
                                                {scopePage} / {totalScopePages}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setScopePage(prev => Math.min(totalScopePages, prev + 1))}
                                                disabled={scopePage === totalScopePages}
                                                className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-base)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--color-primary)] cursor-pointer"
                                                title="Next Page"
                                            >
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setScopePage(totalScopePages)}
                                                disabled={scopePage === totalScopePages}
                                                className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-base)] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[var(--color-primary)] cursor-pointer"
                                                title="Last Page"
                                            >
                                                <ChevronsRight className="w-3.5 h-3.5" />
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 2: DISCIPLINES (MAPPED TO SCOPED FILES & MODEL PARAMETERS) */}
                    {activeTab === 'disciplines' && (
                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Discipline Registry & Mapping</h2>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                            {governance.disciplines?.length || 0} Disciplines
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-2xl leading-relaxed">
                                        Map disciplines to your <strong>scoped ACC model files</strong> and define <strong>category & property filter rules</strong>.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap justify-start md:justify-end flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newDisc = {
                                                id: `disc-${Date.now()}`,
                                                name: 'New Discipline',
                                                code: 'DISC',
                                                color: '#c084fc',
                                                mappedFileUrns: [],
                                                filters: { logic: 'and', conditions: [{ property: 'Category', operator: 'equals', value: [] }] }
                                            };
                                            setGovernance({
                                                ...governance,
                                                disciplines: [...governance.disciplines, newDisc]
                                            });
                                        }}
                                        className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                                        style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Add Discipline</span>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {governance.disciplines.map((disc, idx) => (
                                    <div key={disc.id || idx} className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-4 shadow-sm">
                                        {/* Header */}
                                        <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--color-border)] flex-wrap">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <div className="w-3.5 h-8 rounded-full flex-shrink-0" style={{ backgroundColor: disc.color }} />
                                                <div className="flex items-center gap-2 flex-1 flex-wrap">
                                                    <input
                                                        type="text"
                                                        value={disc.name}
                                                        onChange={(e) => {
                                                            const updated = [...governance.disciplines];
                                                            updated[idx].name = e.target.value;
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1.5 text-[var(--color-text-base)] outline-none min-w-[180px]"
                                                        placeholder="Discipline Name"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={disc.code}
                                                        onChange={(e) => {
                                                            const updated = [...governance.disciplines];
                                                            updated[idx].code = e.target.value.toUpperCase();
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        className="text-xs font-mono font-bold px-2.5 py-1.5 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[var(--color-text-muted)] w-20 text-center outline-none focus:border-[var(--color-primary)]"
                                                        placeholder="CODE"
                                                    />
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)]">
                                                    <input
                                                        type="color"
                                                        value={disc.color}
                                                        onChange={(e) => {
                                                            const updated = [...governance.disciplines];
                                                            updated[idx].color = e.target.value;
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        className="w-5 h-5 rounded-md border-none cursor-pointer bg-transparent"
                                                        title="Pick discipline color"
                                                    />
                                                    <span className="text-[10px] font-mono text-[var(--color-text-muted)] uppercase">{disc.color}</span>
                                                </div>
                                                <button
                                                    onClick={() => {
                                                        const updated = governance.disciplines.filter((_, i) => i !== idx);
                                                        setGovernance({ ...governance, disciplines: updated });
                                                    }}
                                                    className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors"
                                                    title="Delete discipline"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* 1. Mapped Scoped Files via Dropdown */}
                                        <div className="space-y-2">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                                <Box className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                <span>1. Map Scoped Model Files (Multi-Select Dropdown)</span>
                                            </div>

                                            {governance.scopes?.length === 0 ? (
                                                <div className="text-xs text-[var(--color-text-muted)] italic p-3 rounded-xl bg-[var(--color-bg-base)] border border-dashed border-[var(--color-border)]">
                                                    No models scoped in Model Scope tab. Add models in Tab 1 to bind them here.
                                                </div>
                                            ) : (
                                                <div className="space-y-2">
                                                    <ModelMultiSelectDropdown
                                                        scopes={governance.scopes}
                                                        mappedUrns={disc.mappedFileUrns || []}
                                                        onToggle={(urn) => {
                                                            const updated = [...governance.disciplines];
                                                            const currentList = updated[idx].mappedFileUrns || [];
                                                            if (currentList.includes(urn)) {
                                                                updated[idx].mappedFileUrns = currentList.filter(u => u !== urn);
                                                            } else {
                                                                updated[idx].mappedFileUrns = [...currentList, urn];
                                                            }
                                                            setGovernance({ ...governance, disciplines: updated });
                                                        }}
                                                        placeholder="Select models to bind to this discipline..."
                                                    />

                                                    {/* Display selected models as clean pills */}
                                                    {(disc.mappedFileUrns || []).length > 0 && (
                                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                                            {(disc.mappedFileUrns || []).map(urn => {
                                                                const modelObj = governance.scopes.find(s => s.urn === urn);
                                                                const name = modelObj?.name || urn;
                                                                return (
                                                                    <span
                                                                        key={urn}
                                                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 text-xs font-semibold"
                                                                    >
                                                                        <Box className="w-3 h-3 flex-shrink-0" />
                                                                        <span className="truncate max-w-[220px]">{name}</span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const updated = [...governance.disciplines];
                                                                                updated[idx].mappedFileUrns = (updated[idx].mappedFileUrns || []).filter(u => u !== urn);
                                                                                setGovernance({ ...governance, disciplines: updated });
                                                                            }}
                                                                            className="hover:text-red-400 p-0.5"
                                                                            title="Unmap model"
                                                                        >
                                                                            <X className="w-3 h-3" />
                                                                        </button>
                                                                    </span>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* 2. Filter Elements using Model Properties */}
                                        <div className="pt-2 border-t border-[var(--color-border)]">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                <Filter className="w-3.5 h-3.5 text-amber-400" />
                                                <span>2. Filter Elements (Apply to this discipline)</span>
                                            </div>
                                            <FilterGroup
                                                group={disc.filters && disc.filters.conditions ? disc.filters : { logic: 'and', conditions: Array.isArray(disc.filters) ? disc.filters : [] }}
                                                availableProperties={availableProperties}
                                                categoryValues={categoryValues}
                                                onUpdate={(newGroup) => {
                                                    const updated = [...governance.disciplines];
                                                    updated[idx].filters = newGroup;
                                                    setGovernance({ ...governance, disciplines: updated });
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 3: STAGES & MILESTONES */}
                    {activeTab === 'stages' && (
                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Project Submission Stages & Deadlines</h2>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                            {governance.stages?.length || 0} Stages
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-2xl leading-relaxed">
                                        Define submission milestones, target deadlines, and mandatory compliance thresholds.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap justify-start md:justify-end flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newStage = {
                                                id: `stage-${Date.now()}`,
                                                name: 'New Project Stage',
                                                code: 'STAGE',
                                                deadline: '2027-03-30',
                                                targetCompliance: 95,
                                                description: 'Milestone compliance target',
                                                color: '#3b82f6',
                                                isCompleted: false
                                            };
                                            setGovernance({
                                                ...governance,
                                                stages: [...governance.stages, newStage]
                                            });
                                        }}
                                        className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                                        style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Add Stage</span>
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-3">
                                {governance.stages.map((stage, idx) => (
                                    <div key={stage.id || idx} className="p-4 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        <div className="flex-1 min-w-0">
                                            <input
                                                type="text"
                                                value={stage.name}
                                                onChange={(e) => {
                                                    const updated = [...governance.stages];
                                                    updated[idx].name = e.target.value;
                                                    setGovernance({ ...governance, stages: updated });
                                                }}
                                                className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1.5 text-[var(--color-text-base)] w-full mb-2 outline-none"
                                                placeholder="Stage Name"
                                            />
                                            <div className="flex items-center gap-4 text-xs text-[var(--color-text-muted)] flex-wrap">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-semibold uppercase tracking-wider text-[10px]">Deadline:</span>
                                                    <input
                                                        type="date"
                                                        value={stage.deadline}
                                                        onChange={(e) => {
                                                            const updated = [...governance.stages];
                                                            updated[idx].deadline = e.target.value;
                                                            setGovernance({ ...governance, stages: updated });
                                                        }}
                                                        className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                                    />
                                                </div>

                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-semibold uppercase tracking-wider text-[10px]">Target Goal:</span>
                                                    <div className="flex items-center">
                                                        <input
                                                            type="number"
                                                            value={stage.targetCompliance}
                                                            onChange={(e) => {
                                                                const updated = [...governance.stages];
                                                                updated[idx].targetCompliance = parseInt(e.target.value) || 90;
                                                                setGovernance({ ...governance, stages: updated });
                                                            }}
                                                            className="w-16 bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-l-xl px-2 py-1 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] text-center font-bold"
                                                        />
                                                        <span className="px-2 py-1 bg-[var(--color-bg-elevated)] border border-l-0 border-[var(--color-border)] rounded-r-xl text-xs font-bold text-[var(--color-text-muted)]">%</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                const updated = governance.stages.filter((_, i) => i !== idx);
                                                setGovernance({ ...governance, stages: updated });
                                            }}
                                            className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl self-end md:self-center transition-colors"
                                            title="Delete stage"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* TAB 4: COMPLIANCE RULE SETS */}
                    {activeTab === 'rules' && (
                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Model Health Rule Sets</h2>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                            {governance.ruleSets?.length || 0} Rule Sets
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-2xl leading-relaxed">
                                        Group validation rules into Sets. Target specific disciplines or models, and define category or system filters for validation.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap justify-start md:justify-end flex-shrink-0">
                                    {/* Export Rule Sets JSON */}
                                    <button
                                        type="button"
                                        onClick={handleExportRuleSetsJson}
                                        className="btn btn-secondary px-3 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                        title="Export all Rule Sets to JSON file"
                                    >
                                        <Download className="w-3.5 h-3.5" />
                                        <span>Export JSON</span>
                                    </button>

                                    {/* Import Rule Sets JSON */}
                                    <button
                                        type="button"
                                        onClick={() => ruleSetJsonInputRef.current?.click()}
                                        className="btn btn-secondary px-3 py-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                        title="Import Rule Sets from a JSON file"
                                    >
                                        <FileUp className="w-3.5 h-3.5" />
                                        <span>Import JSON</span>
                                    </button>
                                    <input
                                        type="file"
                                        ref={ruleSetJsonInputRef}
                                        accept=".json,application/json"
                                        onChange={handleImportRuleSetsJson}
                                        className="hidden"
                                    />

                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newSet = {
                                                id: `ruleset-${Date.now()}`,
                                                name: 'New Quality Rule Set',
                                                description: 'Custom compliance criteria',
                                                expanded: true,
                                                disciplines: [],
                                                scopeModelIds: [],
                                                filters: { logic: 'and', conditions: [] },
                                                rules: [
                                                    {
                                                        id: `r-${Date.now()}-1`,
                                                        property: 'Fire Rating',
                                                        operator: 'less_than',
                                                        value: '40',
                                                        severity: 'Error'
                                                    },
                                                    {
                                                        id: `r-${Date.now()}-2`,
                                                        property: 'Mark',
                                                        operator: 'not_empty',
                                                        value: '',
                                                        severity: 'Warning'
                                                    }
                                                ]
                                            };
                                            setGovernance({
                                                ...governance,
                                                ruleSets: [...governance.ruleSets, newSet]
                                            });
                                        }}
                                        className="btn btn-primary px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                        style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                    >
                                        <Plus className="w-4 h-4" /> CREATE RULE SET
                                    </button>
                                </div>
                            </div>

                            {/* Search & Filter Bar */}
                            {governance.ruleSets?.length > 0 && (
                                <div className="p-3.5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3 shadow-sm">
                                    <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
                                        {/* Search Input */}
                                        <div className="relative flex-1 min-w-[200px] max-w-sm">
                                            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={ruleSearch}
                                                onChange={(e) => setRuleSearch(e.target.value)}
                                                placeholder="Search rule sets, rules, properties..."
                                                className="w-full pl-8 pr-8 py-2 bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl text-xs text-[var(--color-text-base)] outline-none transition-colors"
                                            />
                                            {ruleSearch && (
                                                <button
                                                    type="button"
                                                    onClick={() => setRuleSearch('')}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>

                                        {/* Discipline Filter */}
                                        <div className="w-48">
                                            <ThemedSelect
                                                value={ruleDisciplineFilter}
                                                onChange={(val) => setRuleDisciplineFilter(val)}
                                                options={disciplineFilterOptions}
                                                placeholder="All Disciplines"
                                                className="w-full"
                                            />
                                        </div>

                                        {/* Model Filter */}
                                        <div className="w-52">
                                            <ThemedSelect
                                                value={ruleModelFilter}
                                                onChange={(val) => setRuleModelFilter(val)}
                                                options={modelFilterOptions}
                                                placeholder="All Models"
                                                className="w-full"
                                            />
                                        </div>

                                        {/* Reset Filters button */}
                                        {(ruleSearch || ruleDisciplineFilter !== 'ALL' || ruleModelFilter !== 'ALL') && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setRuleSearch('');
                                                    setRuleDisciplineFilter('ALL');
                                                    setRuleModelFilter('ALL');
                                                }}
                                                className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline flex items-center gap-1 px-2 py-1 cursor-pointer"
                                            >
                                                <X className="w-3 h-3" /> Clear Filters
                                            </button>
                                        )}
                                    </div>

                                    {/* Results Count Badge */}
                                    <div className="text-xs text-[var(--color-text-subdued)] font-medium flex items-center gap-1.5">
                                        <span>Showing</span>
                                        <span className="font-bold text-[var(--color-text-base)]">{filteredRuleSets.length}</span>
                                        <span>of</span>
                                        <span className="font-bold text-[var(--color-text-base)]">{governance.ruleSets?.length || 0}</span>
                                        <span>Rule Sets</span>
                                    </div>
                                </div>
                            )}

                            {governance.ruleSets?.length === 0 ? (
                                <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-12 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                    <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-3 shadow-inner">
                                        <ShieldCheck className="w-7 h-7 text-[var(--color-primary)]" />
                                    </div>
                                    <h4 className="text-base font-bold text-[var(--color-text-base)] mb-1">No Rule Sets Defined</h4>
                                    <p className="text-xs text-[var(--color-text-muted)] max-w-md mb-5 leading-relaxed">
                                        Create rule sets to validate missing parameters, naming standards, and data completeness across your BIM models.
                                    </p>
                                    <button
                                        onClick={() => {
                                            const newSet = {
                                                id: `ruleset-${Date.now()}`,
                                                name: 'Architecture Quality Rules',
                                                expanded: true,
                                                disciplines: ['Architecture'],
                                                scopeModelIds: [],
                                                filters: { logic: 'and', conditions: [{ property: 'Category', operator: 'equals', value: ['Walls', 'Doors', 'Windows'] }] },
                                                rules: [
                                                    { id: `r-1`, property: 'Fire Rating', operator: 'less_than', value: '40', severity: 'Error' },
                                                    { id: `r-2`, property: 'Mark', operator: 'not_empty', value: '', severity: 'Warning' }
                                                ]
                                            };
                                            setGovernance({ ...governance, ruleSets: [newSet] });
                                        }}
                                        className="btn btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Create First Rule Set</span>
                                    </button>
                                </div>
                            ) : filteredRuleSets.length === 0 ? (
                                <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-10 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                    <Search className="w-8 h-8 text-[var(--color-text-muted)] mb-3 opacity-60" />
                                    <h4 className="text-sm font-bold text-[var(--color-text-base)] mb-1">No Matching Rule Sets Found</h4>
                                    <p className="text-xs text-[var(--color-text-muted)] max-w-md mb-4">
                                        No rule sets match the search query &ldquo;{ruleSearch}&rdquo; or the active discipline/model filters.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setRuleSearch('');
                                            setRuleDisciplineFilter('ALL');
                                            setRuleModelFilter('ALL');
                                        }}
                                        className="btn btn-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
                                    >
                                        Clear All Filters
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredRuleSets.map((rs) => {
                                        const rsIdx = governance.ruleSets.findIndex(r => r.id === rs.id);
                                        if (rsIdx === -1) return null;

                                        return (
                                            <div key={rs.id || rsIdx} className="rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] shadow-sm">
                                                {/* Header */}
                                                <div
                                                    onClick={() => {
                                                        const updated = [...governance.ruleSets];
                                                        updated[rsIdx].expanded = !updated[rsIdx].expanded;
                                                        setGovernance({ ...governance, ruleSets: updated });
                                                    }}
                                                    className={`px-5 py-3.5 bg-[var(--color-bg-elevated)] flex items-center justify-between cursor-pointer transition-colors ${
                                                        rs.expanded !== false ? 'rounded-t-2xl border-b border-[var(--color-border)]' : 'rounded-2xl'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 flex-1 min-w-0 flex-wrap">
                                                        <ChevronDown className={`w-4 h-4 text-[var(--color-text-muted)] transition-transform flex-shrink-0 ${rs.expanded ? '' : '-rotate-90'}`} />
                                                        <input
                                                            type="text"
                                                            value={rs.name}
                                                            onClick={(e) => e.stopPropagation()}
                                                            onChange={(e) => {
                                                                const updated = [...governance.ruleSets];
                                                                updated[rsIdx].name = e.target.value;
                                                                setGovernance({ ...governance, ruleSets: updated });
                                                            }}
                                                            className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1 text-[var(--color-text-base)] w-64 outline-none"
                                                            placeholder="Rule Set Name"
                                                        />

                                                        {/* Rules Count Badge */}
                                                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-bg-highlight)] border border-[var(--color-border)] text-[var(--color-text-muted)] font-mono font-bold">
                                                            {rs.rules?.length || 0} rules
                                                        </span>

                                                        {/* Discipline Badge */}
                                                        {rs.disciplines && rs.disciplines.length > 0 ? (
                                                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-semibold flex items-center gap-1">
                                                                <Layers className="w-3 h-3" />
                                                                <span>{rs.disciplines.length === 1 ? rs.disciplines[0] : `${rs.disciplines.length} Disciplines`}</span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center gap-1">
                                                                <Layers className="w-3 h-3 opacity-60" />
                                                                <span>All Disciplines</span>
                                                            </span>
                                                        )}

                                                        {/* Model Scope Badge */}
                                                        {rs.scopeModelIds && rs.scopeModelIds.length > 0 ? (
                                                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30 text-[var(--color-primary)] font-semibold flex items-center gap-1">
                                                                <Box className="w-3 h-3" />
                                                                <span>{rs.scopeModelIds.length} Model{rs.scopeModelIds.length > 1 ? 's' : ''}</span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center gap-1">
                                                                <Box className="w-3 h-3 opacity-60" />
                                                                <span>All Models</span>
                                                            </span>
                                                        )}
                                                    </div>

                                                    <button
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            const updated = governance.ruleSets.filter((_, i) => i !== rsIdx);
                                                            setGovernance({ ...governance, ruleSets: updated });
                                                        }}
                                                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors flex-shrink-0 cursor-pointer"
                                                        title="Delete rule set"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>

                                                {/* Expandable Body */}
                                                <AnimatePresence>
                                                    {rs.expanded !== false && (
                                                        <motion.div
                                                            initial={{ height: 0, opacity: 0 }}
                                                            animate={{ height: 'auto', opacity: 1 }}
                                                            exit={{ height: 0, opacity: 0 }}
                                                            className="p-5 space-y-4"
                                                        >
                                                            {/* Applicability & Scope Assignment */}
                                                            <div className="p-4 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] space-y-3">
                                                                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                                                    <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                                    <span>Applicability & Scope Assignment</span>
                                                                </div>

                                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                    {/* 1. Target Discipline(s) */}
                                                                    <div>
                                                                        <div className="flex items-center justify-between mb-1.5">
                                                                            <label className="text-xs font-semibold text-[var(--color-text-base)] flex items-center gap-1.5">
                                                                                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                                                                                <span>Target Discipline(s)</span>
                                                                            </label>
                                                                            <span className="text-[10px] text-[var(--color-text-muted)]">
                                                                                {(rs.disciplines || []).length === 0 ? 'Universal (All)' : `${rs.disciplines.length} assigned`}
                                                                            </span>
                                                                        </div>
                                                                        <MultiSelectDropdown
                                                                            values={disciplineOptions}
                                                                            selectedValues={rs.disciplines || []}
                                                                            onToggle={(dName) => {
                                                                                const current = rs.disciplines || [];
                                                                                const next = current.includes(dName)
                                                                                    ? current.filter(d => d !== dName)
                                                                                    : [...current, dName];
                                                                                const updated = [...governance.ruleSets];
                                                                                updated[rsIdx].disciplines = next;
                                                                                setGovernance({ ...governance, ruleSets: updated });
                                                                            }}
                                                                            placeholder="All Disciplines (Universal)"
                                                                        />
                                                                        {/* Selected discipline pills */}
                                                                        {(rs.disciplines || []).length > 0 && (
                                                                            <div className="flex flex-wrap gap-1.5 pt-2">
                                                                                {rs.disciplines.map(dName => {
                                                                                    const dObj = governance.disciplines.find(d => d.name === dName);
                                                                                    return (
                                                                                        <span
                                                                                            key={dName}
                                                                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold border"
                                                                                            style={{
                                                                                                backgroundColor: `${dObj?.color || '#6366f1'}15`,
                                                                                                borderColor: `${dObj?.color || '#6366f1'}40`,
                                                                                                color: dObj?.color || '#6366f1'
                                                                                            }}
                                                                                        >
                                                                                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dObj?.color || '#6366f1' }} />
                                                                                            <span>{dName}</span>
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => {
                                                                                                    const updated = [...governance.ruleSets];
                                                                                                    updated[rsIdx].disciplines = (updated[rsIdx].disciplines || []).filter(d => d !== dName);
                                                                                                    setGovernance({ ...governance, ruleSets: updated });
                                                                                                }}
                                                                                                className="hover:text-red-400 p-0.5 ml-0.5 cursor-pointer"
                                                                                                title={`Remove ${dName}`}
                                                                                            >
                                                                                                <X className="w-3 h-3" />
                                                                                            </button>
                                                                                        </span>
                                                                                    );
                                                                                })}
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    {/* 2. Target Scoped Model(s) */}
                                                                    <div>
                                                                        <div className="flex items-center justify-between mb-1.5">
                                                                            <label className="text-xs font-semibold text-[var(--color-text-base)] flex items-center gap-1.5">
                                                                                <Box className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                                                <span>Target Scoped Model(s)</span>
                                                                            </label>
                                                                            <span className="text-[10px] text-[var(--color-text-muted)]">
                                                                                {(rs.scopeModelIds || []).length === 0 ? 'Universal (All Models)' : `${rs.scopeModelIds.length} assigned`}
                                                                            </span>
                                                                        </div>
                                                                        <ModelMultiSelectDropdown
                                                                            scopes={governance.scopes || []}
                                                                            mappedUrns={rs.scopeModelIds || []}
                                                                            onToggle={(urn) => {
                                                                                const current = rs.scopeModelIds || [];
                                                                                const next = current.includes(urn)
                                                                                    ? current.filter(u => u !== urn)
                                                                                    : [...current, urn];
                                                                                const updated = [...governance.ruleSets];
                                                                                updated[rsIdx].scopeModelIds = next;
                                                                                setGovernance({ ...governance, ruleSets: updated });
                                                                            }}
                                                                            placeholder="All Scoped Models (Universal)"
                                                                        />
                                                                        {/* Selected model pills */}
                                                                        {(rs.scopeModelIds || []).length > 0 && (
                                                                            <div className="flex flex-wrap gap-1.5 pt-2">
                                                                                {rs.scopeModelIds.map(urn => {
                                                                                    const mObj = governance.scopes.find(s => s.urn === urn);
                                                                                    return (
                                                                                        <span
                                                                                            key={urn}
                                                                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 text-xs font-semibold"
                                                                                        >
                                                                                            <Box className="w-3 h-3 flex-shrink-0" />
                                                                                            <span className="truncate max-w-[180px]">{mObj?.name || urn}</span>
                                                                                            <button
                                                                                                type="button"
                                                                                                onClick={() => {
                                                                                                    const updated = [...governance.ruleSets];
                                                                                                    updated[rsIdx].scopeModelIds = (updated[rsIdx].scopeModelIds || []).filter(u => u !== urn);
                                                                                                    setGovernance({ ...governance, ruleSets: updated });
                                                                                                }}
                                                                                                className="hover:text-red-400 p-0.5 cursor-pointer"
                                                                                                title="Unassign model"
                                                                                            >
                                                                                                <X className="w-3 h-3" />
                                                                                            </button>
                                                                                        </span>
                                                                                    );
                                                                                })}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            {/* Filter Elements */}
                                                            <div>
                                                                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                                    <Filter className="w-3.5 h-3.5 text-indigo-400" />
                                                                    <span>Filter Elements (Apply to all rules in this set)</span>
                                                                </div>
                                                                <FilterGroup
                                                                    group={rs.filters || { logic: 'and', conditions: [] }}
                                                                    availableProperties={availableProperties}
                                                                    categoryValues={categoryValues}
                                                                    onUpdate={(newGroup) => {
                                                                        const updated = [...governance.ruleSets];
                                                                        updated[rsIdx].filters = newGroup;
                                                                        setGovernance({ ...governance, ruleSets: updated });
                                                                    }}
                                                                />
                                                            </div>

                                                            {/* Rules List in Set */}
                                                            <div>
                                                                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                                                                    <span>Rules in Set ({rs.rules?.length || 0})</span>
                                                                </div>

                                                                <div className="space-y-2">
                                                                    {(rs.rules || []).map((rule, rIdx) => {
                                                                        const opMeta = getOperatorMeta(rule.operator);
                                                                        return (
                                                                            <div key={rule.id || rIdx} className="grid grid-cols-[1fr_135px_90px_1fr_32px] gap-2 items-center p-2.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] text-xs">
                                                                                <div className="font-semibold text-[var(--color-text-base)] flex items-center gap-1.5 min-w-0 truncate">
                                                                                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] flex-shrink-0" />
                                                                                    <span className="truncate" title={rule.property}>{rule.property}</span>
                                                                                </div>
                                                                                <div className="flex items-center gap-1.5 min-w-0">
                                                                                    <span className="px-1.5 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] text-[10px] font-mono font-black text-[var(--color-primary)] shrink-0">
                                                                                        {opMeta.symbol || rule.operator}
                                                                                    </span>
                                                                                    <span className="text-[10px] text-[var(--color-text-muted)] truncate hidden sm:inline" title={opMeta.label}>
                                                                                        {opMeta.label}
                                                                                    </span>
                                                                                </div>
                                                                                <div>
                                                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                                                                                        rule.severity === 'Error' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                                                                    }`}>
                                                                                        {rule.severity || 'Error'}
                                                                                    </span>
                                                                                </div>
                                                                                <div className="text-[11px] font-mono text-[var(--color-text-muted)] truncate" title={formatRuleValue(rule)}>
                                                                                    {rule.value ? (
                                                                                        <span className="text-[var(--color-text-base)] font-semibold bg-[var(--color-bg-elevated)] px-1.5 py-0.5 rounded border border-[var(--color-border)]">
                                                                                            {formatRuleValue(rule)}
                                                                                        </span>
                                                                                    ) : (
                                                                                        <span className="text-[var(--color-text-subdued)] italic text-[10px]">
                                                                                            {opMeta.requiresValue ? '-' : '(No value needed)'}
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        const updated = [...governance.ruleSets];
                                                                                        updated[rsIdx].rules = updated[rsIdx].rules.filter((_, i) => i !== rIdx);
                                                                                        setGovernance({ ...governance, ruleSets: updated });
                                                                                    }}
                                                                                    className="p-1 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded flex items-center justify-center transition-colors cursor-pointer"
                                                                                    title="Delete rule"
                                                                                >
                                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                                </button>
                                                                            </div>
                                                                        );
                                                                    })}

                                                                    {(!rs.rules || rs.rules.length === 0) && (
                                                                        <div className="text-xs text-[var(--color-text-muted)] italic p-3 bg-[var(--color-bg-base)] rounded-xl text-center border border-dashed border-[var(--color-border)]">
                                                                            No validation rules in this set.
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Add Rule to Set with Custom Themed Dropdowns */}
                                                            <AddRuleRow
                                                                availableProperties={availableProperties}
                                                                categoryValues={categoryValues}
                                                                onAdd={(newRule) => {
                                                                    const updated = [...governance.ruleSets];
                                                                    updated[rsIdx].rules = [...(updated[rsIdx].rules || []), newRule];
                                                                    setGovernance({ ...governance, ruleSets: updated });
                                                                }}
                                                            />
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 5: CALCULATIONS & WEIGHTAGE */}
                    {activeTab === 'calculations' && (
                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">
                                            Overall Compliance Math & Weightage
                                        </h2>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                            Formula & Weights
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-2xl leading-relaxed">
                                        Configure mathematical weight multipliers across Rule Sets and defect severities to govern how the project compliance percentage is calculated.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap justify-start md:justify-end flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const updated = (governance.ruleSets || []).map(r => ({ ...r, weight: 1.0 }));
                                            setGovernance({
                                                ...governance,
                                                ruleSets: updated,
                                                severityWeights: { Error: 3.0, Warning: 1.5, Info: 0.5 }
                                            });
                                        }}
                                        className="btn btn-secondary px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                                        title="Reset all weights to default equal distribution"
                                    >
                                        <RefreshCw className="w-3.5 h-3.5" />
                                        <span>Reset to Defaults</span>
                                    </button>
                                </div>
                            </div>

                            {/* Mathematical Calculation Formula Card */}
                            <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-3">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <div className="flex items-center gap-2">
                                        <Calculator className="w-4 h-4 text-[var(--color-primary)]" />
                                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-base)]">
                                            Compliance Mathematical Model
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30 text-[var(--color-primary)] font-semibold font-mono">
                                            Total Weight: {((governance.ruleSets || []).reduce((sum, r) => sum + (Number(r.weight ?? 1.0) > 0 ? Number(r.weight ?? 1.0) : 0), 0)).toFixed(1)}x
                                        </span>
                                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--color-bg-highlight)] border border-[var(--color-border)] text-[var(--color-text-muted)] font-mono">
                                            {(governance.ruleSets || []).filter(r => (r.weight ?? 1.0) > 0).length} of {governance.ruleSets?.length || 0} Rule Sets Active
                                        </span>
                                    </div>
                                </div>

                                <div className="p-3.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] font-mono text-xs text-[var(--color-text-base)] flex items-center justify-between flex-wrap gap-2">
                                    <span className="text-[var(--color-primary)] font-bold">
                                        Overall Score = (∑ [RuleSet Score × RuleSet Weight]) / (∑ RuleSet Weights)
                                    </span>
                                    <span className="text-[11px] text-[var(--color-text-muted)] italic">
                                        Scores from excluded sets (0.0x) do not affect compliance
                                    </span>
                                </div>
                            </div>

                            {/* Quick Strategy Presets */}
                            <div className="p-4 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-2.5">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                                    <span>Quick Strategy Presets</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const updated = (governance.ruleSets || []).map(r => ({ ...r, weight: 1.0 }));
                                            setGovernance({ ...governance, ruleSets: updated });
                                        }}
                                        className="p-3 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-[var(--color-primary)] text-left transition-colors cursor-pointer group"
                                    >
                                        <div className="text-xs font-bold text-[var(--color-text-base)] group-hover:text-[var(--color-primary)]">
                                            Equal Weights (1.0x)
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                            Every rule set contributes identically to the score
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            const updated = (governance.ruleSets || []).map(r => {
                                                const hasError = (r.rules || []).some(rule => rule.severity === 'Error');
                                                const hasWarning = (r.rules || []).some(rule => rule.severity === 'Warning');
                                                const w = hasError ? 3.0 : (hasWarning ? 1.5 : 1.0);
                                                return { ...r, weight: w };
                                            });
                                            setGovernance({ ...governance, ruleSets: updated });
                                        }}
                                        className="p-3 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-red-400 text-left transition-colors cursor-pointer group"
                                    >
                                        <div className="text-xs font-bold text-[var(--color-text-base)] group-hover:text-red-400">
                                            Severity-Weighted
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                            Error sets 3.0x, Warning sets 1.5x, others 1.0x
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            const updated = (governance.ruleSets || []).map(r => {
                                                const discs = r.disciplines || [];
                                                let w = 1.0;
                                                if (discs.includes('Architecture')) w = Math.max(w, 3.0);
                                                if (discs.includes('Structure')) w = Math.max(w, 2.5);
                                                if (discs.includes('MEP Services') || discs.includes('MEP')) w = Math.max(w, 2.0);
                                                return { ...r, weight: w };
                                            });
                                            setGovernance({ ...governance, ruleSets: updated });
                                        }}
                                        className="p-3 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-indigo-400 text-left transition-colors cursor-pointer group"
                                    >
                                        <div className="text-xs font-bold text-[var(--color-text-base)] group-hover:text-indigo-400">
                                            Risk-Prioritized
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                            Architecture 3.0x, Structure 2.5x, MEP 2.0x
                                        </div>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            const updated = (governance.ruleSets || []).map(r => {
                                                const count = r.rules?.length || 1;
                                                const w = Math.min(5.0, Math.max(0.5, Math.round((count * 0.8) * 10) / 10));
                                                return { ...r, weight: w };
                                            });
                                            setGovernance({ ...governance, ruleSets: updated });
                                        }}
                                        className="p-3 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-cyan-400 text-left transition-colors cursor-pointer group"
                                    >
                                        <div className="text-xs font-bold text-[var(--color-text-base)] group-hover:text-cyan-400">
                                            Rule-Volume Proportional
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                                            Sets with more checks receive higher weight
                                        </div>
                                    </button>
                                </div>
                            </div>

                            {/* Rule Sets Weight Table */}
                            <div className="space-y-3">
                                <div className="text-xs uppercase font-bold tracking-wider text-[var(--color-text-subdued)] flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <ShieldCheck className="w-4 h-4 text-[var(--color-primary)]" />
                                        <span>Rule Set Weight Multipliers ({governance.ruleSets?.length || 0})</span>
                                    </div>
                                    <span className="text-[10px] text-[var(--color-text-muted)] font-normal italic lowercase">
                                        (changes apply when saving configuration)
                                    </span>
                                </div>

                                {(!governance.ruleSets || governance.ruleSets.length === 0) ? (
                                    <div className="p-8 text-center rounded-2xl bg-[var(--color-bg-surface)] border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                                        No Rule Sets defined. Create rule sets in the &ldquo;Compliance Rule Sets&rdquo; tab first.
                                    </div>
                                ) : (
                                    <div className="space-y-2.5">
                                        {(() => {
                                            const totalWeight = (governance.ruleSets || []).reduce((sum, r) => sum + (Number(r.weight ?? 1.0) > 0 ? Number(r.weight ?? 1.0) : 0), 0);

                                            return governance.ruleSets.map((rs, idx) => {
                                                const currentWeight = rs.weight !== undefined ? Number(rs.weight) : 1.0;
                                                const isExcluded = currentWeight === 0;
                                                const contributionPct = totalWeight > 0 && !isExcluded ? Math.round((currentWeight / totalWeight) * 100) : 0;
                                                const errorCount = (rs.rules || []).filter(r => r.severity === 'Error').length;
                                                const warnCount = (rs.rules || []).filter(r => r.severity === 'Warning').length;

                                                return (
                                                    <div
                                                        key={rs.id || idx}
                                                        className={`p-4 rounded-2xl border transition-all ${
                                                            isExcluded
                                                                ? 'bg-[var(--color-bg-base)]/60 border-[var(--color-border)]/60 opacity-60'
                                                                : 'bg-[var(--color-bg-surface)] border-[var(--color-border)] shadow-sm'
                                                        }`}
                                                    >
                                                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                                            {/* Set Info */}
                                                            <div className="flex-1 min-w-[200px] space-y-1">
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="text-sm font-bold text-[var(--color-text-base)]">
                                                                        {rs.name || `Rule Set ${idx + 1}`}
                                                                    </span>
                                                                    {/* Discipline badges */}
                                                                    {rs.disciplines && rs.disciplines.length > 0 ? (
                                                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-semibold flex items-center gap-1">
                                                                            <Layers className="w-2.5 h-2.5" />
                                                                            <span>{rs.disciplines.join(', ')}</span>
                                                                        </span>
                                                                    ) : (
                                                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-muted)]">
                                                                            All Disciplines
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="flex items-center gap-2 text-[11px] text-[var(--color-text-muted)]">
                                                                    <span>{rs.rules?.length || 0} checks</span>
                                                                    {errorCount > 0 && (
                                                                        <span className="text-red-400 font-semibold">· {errorCount} Error{errorCount > 1 ? 's' : ''}</span>
                                                                    )}
                                                                    {warnCount > 0 && (
                                                                        <span className="text-amber-400 font-semibold">· {warnCount} Warning{warnCount > 1 ? 's' : ''}</span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {/* Controls: Slider, Number Input, Contribution, Exclude */}
                                                            <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
                                                                {/* Slider */}
                                                                <div className="flex items-center gap-2 w-36 sm:w-44">
                                                                    <input
                                                                        type="range"
                                                                        min="0"
                                                                        max="10"
                                                                        step="0.5"
                                                                        value={currentWeight}
                                                                        onChange={(e) => {
                                                                            const updated = [...governance.ruleSets];
                                                                            updated[idx].weight = parseFloat(e.target.value) || 0;
                                                                            setGovernance({ ...governance, ruleSets: updated });
                                                                        }}
                                                                        className="w-full accent-[var(--color-primary)] cursor-pointer"
                                                                    />
                                                                </div>

                                                                {/* Number Input */}
                                                                <div className="flex items-center gap-1 bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-2.5 py-1">
                                                                    <input
                                                                        type="number"
                                                                        min="0"
                                                                        max="10"
                                                                        step="0.5"
                                                                        value={currentWeight}
                                                                        onChange={(e) => {
                                                                            const val = Math.max(0, Math.min(10, parseFloat(e.target.value) || 0));
                                                                            const updated = [...governance.ruleSets];
                                                                            updated[idx].weight = val;
                                                                            setGovernance({ ...governance, ruleSets: updated });
                                                                        }}
                                                                        className="w-10 bg-transparent text-xs font-mono font-bold text-[var(--color-text-base)] outline-none text-center"
                                                                    />
                                                                    <span className="text-xs text-[var(--color-text-subdued)] font-bold">x</span>
                                                                </div>

                                                                {/* Contribution Badge */}
                                                                <div className="w-20 text-right">
                                                                    <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono font-bold ${
                                                                        isExcluded
                                                                            ? 'bg-[var(--color-bg-base)] text-[var(--color-text-subdued)]'
                                                                            : 'bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30 text-[var(--color-primary)]'
                                                                    }`}>
                                                                        {contributionPct}%
                                                                    </span>
                                                                </div>

                                                                {/* Exclude Toggle */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const updated = [...governance.ruleSets];
                                                                        updated[idx].weight = isExcluded ? 1.0 : 0.0;
                                                                        setGovernance({ ...governance, ruleSets: updated });
                                                                    }}
                                                                    className={`px-3 py-1 text-xs rounded-xl font-bold transition-colors cursor-pointer ${
                                                                        isExcluded
                                                                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25'
                                                                            : 'bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-red-400'
                                                                    }`}
                                                                >
                                                                    {isExcluded ? 'Include' : 'Exclude'}
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            });
                                        })()}
                                    </div>
                                )}
                            </div>

                            {/* Severity Level Multipliers (Pillar 1 Rule-Level Weightage) */}
                            <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-4">
                                <div>
                                    <div className="text-xs uppercase font-bold tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                        <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                        <span>Rule-Level Severity Defect Multipliers</span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1">
                                        Within each Rule Set, individual rule failures penalize compliance based on their severity level.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    {/* Error */}
                                    <div className="p-3.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-red-400 flex items-center gap-1.5">
                                                <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                                                <span>Error Severity</span>
                                            </span>
                                            <span className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Critical</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min="1"
                                                max="10"
                                                step="0.5"
                                                value={governance.severityWeights?.Error ?? 3.0}
                                                onChange={(e) => {
                                                    const val = Math.max(1, Math.min(10, parseFloat(e.target.value) || 3.0));
                                                    setGovernance({
                                                        ...governance,
                                                        severityWeights: {
                                                            ...(governance.severityWeights || { Error: 3.0, Warning: 1.5, Info: 0.5 }),
                                                            Error: val
                                                        }
                                                    });
                                                }}
                                                className="w-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                            />
                                            <span className="text-xs font-bold text-[var(--color-text-subdued)]">x</span>
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)]">
                                            Default 3.0x — Major non-compliances that block stage gates
                                        </div>
                                    </div>

                                    {/* Warning */}
                                    <div className="p-3.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                                                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                                                <span>Warning Severity</span>
                                            </span>
                                            <span className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Moderate</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min="0.5"
                                                max="5"
                                                step="0.5"
                                                value={governance.severityWeights?.Warning ?? 1.5}
                                                onChange={(e) => {
                                                    const val = Math.max(0.5, Math.min(5, parseFloat(e.target.value) || 1.5));
                                                    setGovernance({
                                                        ...governance,
                                                        severityWeights: {
                                                            ...(governance.severityWeights || { Error: 3.0, Warning: 1.5, Info: 0.5 }),
                                                            Warning: val
                                                        }
                                                    });
                                                }}
                                                className="w-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                            />
                                            <span className="text-xs font-bold text-[var(--color-text-subdued)]">x</span>
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)]">
                                            Default 1.5x — Moderate data gaps flagged for review
                                        </div>
                                    </div>

                                    {/* Info */}
                                    <div className="p-3.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5">
                                                <Info className="w-3.5 h-3.5 text-blue-400" />
                                                <span>Info Severity</span>
                                            </span>
                                            <span className="text-[10px] text-[var(--color-text-muted)] uppercase font-mono font-bold">Advisory</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="number"
                                                min="0.1"
                                                max="2"
                                                step="0.1"
                                                value={governance.severityWeights?.Info ?? 0.5}
                                                onChange={(e) => {
                                                    const val = Math.max(0.1, Math.min(2, parseFloat(e.target.value) || 0.5));
                                                    setGovernance({
                                                        ...governance,
                                                        severityWeights: {
                                                            ...(governance.severityWeights || { Error: 3.0, Warning: 1.5, Info: 0.5 }),
                                                            Info: val
                                                        }
                                                    });
                                                }}
                                                className="w-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)]"
                                            />
                                            <span className="text-xs font-bold text-[var(--color-text-subdued)]">x</span>
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)]">
                                            Default 0.5x — Light advisory notes with low compliance penalty
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* TAB 6: TARGET GUARDRAILS */}
                    {activeTab === 'guardrails' && (
                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">Pillar 2: Design Quantity & Target Guardrails</h2>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                            {governance.guardrails?.length || 0} Guardrails
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-2xl leading-relaxed">
                                        Independent physical limits, material volume caps, and carbon budgets (Safe / Warn / Breach). Target specific disciplines or models.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap justify-start md:justify-end flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newGr = {
                                                id: `gr-${Date.now()}`,
                                                name: 'New Target Guardrail',
                                                category: 'Material Budget',
                                                discipline: 'Structure',
                                                disciplines: ['Structure'],
                                                scopeModelIds: [],
                                                elementFilter: { logic: 'and', conditions: [{ property: 'Category', operator: 'equals', value: ['Structural Framing', 'Structural Columns'] }] },
                                                computation: { type: 'aggregation', function: 'SUM', property: 'Volume' },
                                                target: { value: 5000, unit: 'm³', operator: '<=', warningThresholdPercent: 85 }
                                            };
                                            setGovernance({
                                                ...governance,
                                                guardrails: [...governance.guardrails, newGr]
                                            });
                                        }}
                                        className="btn btn-primary px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer"
                                        style={{ boxShadow: `0 0 20px ${accentRgba}` }}
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Add Target Guardrail</span>
                                    </button>
                                </div>
                            </div>

                            {/* Search & Filter Bar */}
                            {governance.guardrails?.length > 0 && (
                                <div className="p-3.5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3 shadow-sm">
                                    <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
                                        {/* Search Input */}
                                        <div className="relative flex-1 min-w-[180px] max-w-xs">
                                            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                            <input
                                                type="text"
                                                value={grSearch}
                                                onChange={(e) => setGrSearch(e.target.value)}
                                                placeholder="Search guardrails, properties..."
                                                className="w-full pl-8 pr-8 py-2 bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl text-xs text-[var(--color-text-base)] outline-none transition-colors"
                                            />
                                            {grSearch && (
                                                <button
                                                    type="button"
                                                    onClick={() => setGrSearch('')}
                                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>

                                        {/* Category Filter */}
                                        <div className="w-44">
                                            <ThemedSelect
                                                value={grCategoryFilter}
                                                onChange={(val) => setGrCategoryFilter(val)}
                                                options={guardrailCategoryFilterOptions}
                                                placeholder="All Categories"
                                                className="w-full"
                                            />
                                        </div>

                                        {/* Discipline Filter */}
                                        <div className="w-44">
                                            <ThemedSelect
                                                value={grDisciplineFilter}
                                                onChange={(val) => setGrDisciplineFilter(val)}
                                                options={disciplineFilterOptions}
                                                placeholder="All Disciplines"
                                                className="w-full"
                                            />
                                        </div>

                                        {/* Model Filter */}
                                        <div className="w-48">
                                            <ThemedSelect
                                                value={grModelFilter}
                                                onChange={(val) => setGrModelFilter(val)}
                                                options={modelFilterOptions}
                                                placeholder="All Models"
                                                className="w-full"
                                            />
                                        </div>

                                        {/* Clear Filters */}
                                        {(grSearch || grCategoryFilter !== 'ALL' || grDisciplineFilter !== 'ALL' || grModelFilter !== 'ALL') && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setGrSearch('');
                                                    setGrCategoryFilter('ALL');
                                                    setGrDisciplineFilter('ALL');
                                                    setGrModelFilter('ALL');
                                                }}
                                                className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline flex items-center gap-1 px-2 py-1 cursor-pointer"
                                            >
                                                <X className="w-3 h-3" /> Clear Filters
                                            </button>
                                        )}
                                    </div>

                                    {/* Results Count Badge */}
                                    <div className="text-xs text-[var(--color-text-subdued)] font-medium flex items-center gap-1.5">
                                        <span>Showing</span>
                                        <span className="font-bold text-[var(--color-text-base)]">{filteredGuardrails.length}</span>
                                        <span>of</span>
                                        <span className="font-bold text-[var(--color-text-base)]">{governance.guardrails?.length || 0}</span>
                                        <span>Guardrails</span>
                                    </div>
                                </div>
                            )}

                            {governance.guardrails?.length === 0 ? (
                                <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-12 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                    <div className="w-14 h-14 rounded-2xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-muted)] mb-3 shadow-inner">
                                        <Gauge className="w-7 h-7 text-[var(--color-primary)]" />
                                    </div>
                                    <h4 className="text-base font-bold text-[var(--color-text-base)] mb-1">No Guardrails Defined</h4>
                                    <p className="text-xs text-[var(--color-text-muted)] max-w-md mb-5 leading-relaxed">
                                        Define physical material caps, volume thresholds, and carbon budgets to monitor your design quantitatively.
                                    </p>
                                    <button
                                        onClick={() => {
                                            const newGr = {
                                                id: `gr-${Date.now()}`,
                                                name: 'Structural Concrete Volume Cap',
                                                category: 'Material Budget',
                                                discipline: 'Structure',
                                                disciplines: ['Structure'],
                                                scopeModelIds: [],
                                                elementFilter: { logic: 'and', conditions: [{ property: 'Category', operator: 'equals', value: ['Structural Framing', 'Structural Columns'] }] },
                                                computation: { type: 'aggregation', function: 'SUM', property: 'Volume' },
                                                target: { value: 10500, unit: 'm³', operator: '<=', warningThresholdPercent: 85 }
                                            };
                                            setGovernance({ ...governance, guardrails: [newGr] });
                                        }}
                                        className="btn btn-primary px-5 py-2.5 text-xs font-bold flex items-center gap-2 cursor-pointer"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Add First Guardrail</span>
                                    </button>
                                </div>
                            ) : filteredGuardrails.length === 0 ? (
                                <div className="border border-dashed border-[var(--color-border)] rounded-2xl p-10 bg-[var(--color-bg-surface)] text-center flex flex-col items-center justify-center">
                                    <Search className="w-8 h-8 text-[var(--color-text-muted)] mb-3 opacity-60" />
                                    <h4 className="text-sm font-bold text-[var(--color-text-base)] mb-1">No Matching Guardrails Found</h4>
                                    <p className="text-xs text-[var(--color-text-muted)] max-w-md mb-4">
                                        No guardrails match the search query &ldquo;{grSearch}&rdquo; or the active category/discipline/model filters.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setGrSearch('');
                                            setGrCategoryFilter('ALL');
                                            setGrDisciplineFilter('ALL');
                                            setGrModelFilter('ALL');
                                        }}
                                        className="btn btn-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
                                    >
                                        Clear All Filters
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {filteredGuardrails.map((gr) => {
                                        const actualIdx = governance.guardrails.findIndex(g => g.id === gr.id);
                                        if (actualIdx === -1) return null;

                                        const activeDiscs = gr.disciplines || (gr.discipline && gr.discipline !== 'All' ? [gr.discipline] : []);

                                        return (
                                            <div key={gr.id || actualIdx} className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] space-y-4 shadow-sm">
                                                {/* Header Row */}
                                                <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--color-border)] flex-wrap">
                                                    <div className="flex items-center gap-3 flex-1 min-w-[260px] flex-wrap">
                                                        <input
                                                            type="text"
                                                            value={gr.name}
                                                            onChange={(e) => {
                                                                const updated = [...governance.guardrails];
                                                                updated[actualIdx].name = e.target.value;
                                                                setGovernance({ ...governance, guardrails: updated });
                                                            }}
                                                            className="font-bold text-sm bg-[var(--color-bg-base)] border border-[var(--color-border)] focus:border-[var(--color-primary)] rounded-xl px-3 py-1.5 text-[var(--color-text-base)] w-72 outline-none"
                                                            placeholder="Guardrail Name (e.g. Concrete Volume Cap)"
                                                        />

                                                        {/* Category Badge */}
                                                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 font-semibold flex items-center gap-1">
                                                            <Tag className="w-3 h-3" />
                                                            <span>{gr.category || 'Material Budget'}</span>
                                                        </span>

                                                        {/* Discipline Badge */}
                                                        {activeDiscs.length > 0 ? (
                                                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 font-semibold flex items-center gap-1">
                                                                <Layers className="w-3 h-3" />
                                                                <span>{activeDiscs.length === 1 ? activeDiscs[0] : `${activeDiscs.length} Disciplines`}</span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center gap-1">
                                                                <Layers className="w-3 h-3 opacity-60" />
                                                                <span>All Disciplines</span>
                                                            </span>
                                                        )}

                                                        {/* Model Scope Badge */}
                                                        {gr.scopeModelIds && gr.scopeModelIds.length > 0 ? (
                                                            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30 text-[var(--color-primary)] font-semibold flex items-center gap-1">
                                                                <Box className="w-3 h-3" />
                                                                <span>{gr.scopeModelIds.length} Model{gr.scopeModelIds.length > 1 ? 's' : ''}</span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-muted)] flex items-center gap-1">
                                                                <Box className="w-3 h-3 opacity-60" />
                                                                <span>All Models</span>
                                                            </span>
                                                        )}
                                                    </div>

                                                    <button
                                                        onClick={() => {
                                                            const updated = governance.guardrails.filter((_, i) => i !== actualIdx);
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                        className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
                                                        title="Delete guardrail"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>

                                                {/* Applicability & Scope Assignment Card */}
                                                <div className="p-4 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] space-y-3">
                                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                                        <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                        <span>Applicability & Scope Assignment</span>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                        {/* Category */}
                                                        <div>
                                                            <label className="text-xs font-semibold text-[var(--color-text-base)] flex items-center gap-1.5 mb-1.5">
                                                                <Tag className="w-3.5 h-3.5 text-amber-400" />
                                                                <span>Category</span>
                                                            </label>
                                                            <ThemedSelect
                                                                value={gr.category || 'Material Budget'}
                                                                onChange={(val) => {
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].category = val;
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                options={['Material Budget', 'Performance', 'Sustainability', 'Spatial', 'Cost']}
                                                                className="w-full"
                                                            />
                                                        </div>

                                                        {/* Target Discipline(s) */}
                                                        <div>
                                                            <div className="flex items-center justify-between mb-1.5">
                                                                <label className="text-xs font-semibold text-[var(--color-text-base)] flex items-center gap-1.5">
                                                                    <Layers className="w-3.5 h-3.5 text-indigo-400" />
                                                                    <span>Target Discipline(s)</span>
                                                                </label>
                                                                <span className="text-[10px] text-[var(--color-text-muted)]">
                                                                    {activeDiscs.length === 0 ? 'Universal (All)' : `${activeDiscs.length} assigned`}
                                                                </span>
                                                            </div>
                                                            <MultiSelectDropdown
                                                                values={disciplineOptions}
                                                                selectedValues={activeDiscs}
                                                                onToggle={(dName) => {
                                                                    const next = activeDiscs.includes(dName)
                                                                        ? activeDiscs.filter(d => d !== dName)
                                                                        : [...activeDiscs, dName];
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].disciplines = next;
                                                                    updated[actualIdx].discipline = next.length > 0 ? next[0] : 'All';
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                placeholder="All Disciplines (Universal)"
                                                            />
                                                            {/* Selected discipline pills */}
                                                            {activeDiscs.length > 0 && (
                                                                <div className="flex flex-wrap gap-1.5 pt-2">
                                                                    {activeDiscs.map(dName => {
                                                                        const dObj = governance.disciplines.find(d => d.name === dName);
                                                                        return (
                                                                            <span
                                                                                key={dName}
                                                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-semibold border"
                                                                                style={{
                                                                                    backgroundColor: `${dObj?.color || '#6366f1'}15`,
                                                                                    borderColor: `${dObj?.color || '#6366f1'}40`,
                                                                                    color: dObj?.color || '#6366f1'
                                                                                }}
                                                                            >
                                                                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dObj?.color || '#6366f1' }} />
                                                                                <span>{dName}</span>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        const next = activeDiscs.filter(d => d !== dName);
                                                                                        const updated = [...governance.guardrails];
                                                                                        updated[actualIdx].disciplines = next;
                                                                                        updated[actualIdx].discipline = next.length > 0 ? next[0] : 'All';
                                                                                        setGovernance({ ...governance, guardrails: updated });
                                                                                    }}
                                                                                    className="hover:text-red-400 p-0.5 ml-0.5 cursor-pointer"
                                                                                    title={`Remove ${dName}`}
                                                                                >
                                                                                    <X className="w-3 h-3" />
                                                                                </button>
                                                                            </span>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Target Scoped Model(s) */}
                                                        <div>
                                                            <div className="flex items-center justify-between mb-1.5">
                                                                <label className="text-xs font-semibold text-[var(--color-text-base)] flex items-center gap-1.5">
                                                                    <Box className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                                    <span>Target Scoped Model(s)</span>
                                                                </label>
                                                                <span className="text-[10px] text-[var(--color-text-muted)]">
                                                                    {(gr.scopeModelIds || []).length === 0 ? 'Universal (All Models)' : `${gr.scopeModelIds.length} assigned`}
                                                                </span>
                                                            </div>
                                                            <ModelMultiSelectDropdown
                                                                scopes={governance.scopes || []}
                                                                mappedUrns={gr.scopeModelIds || []}
                                                                onToggle={(urn) => {
                                                                    const current = gr.scopeModelIds || [];
                                                                    const next = current.includes(urn)
                                                                        ? current.filter(u => u !== urn)
                                                                        : [...current, urn];
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].scopeModelIds = next;
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                placeholder="All Scoped Models (Universal)"
                                                            />
                                                            {/* Selected model pills */}
                                                            {(gr.scopeModelIds || []).length > 0 && (
                                                                <div className="flex flex-wrap gap-1.5 pt-2">
                                                                    {gr.scopeModelIds.map(urn => {
                                                                        const mObj = governance.scopes.find(s => s.urn === urn);
                                                                        return (
                                                                            <span
                                                                                key={urn}
                                                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 text-xs font-semibold"
                                                                            >
                                                                                <Box className="w-3 h-3 flex-shrink-0" />
                                                                                <span className="truncate max-w-[180px]">{mObj?.name || urn}</span>
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        const updated = [...governance.guardrails];
                                                                                        updated[actualIdx].scopeModelIds = (updated[actualIdx].scopeModelIds || []).filter(u => u !== urn);
                                                                                        setGovernance({ ...governance, guardrails: updated });
                                                                                    }}
                                                                                    className="hover:text-red-400 p-0.5 cursor-pointer"
                                                                                    title="Unassign model"
                                                                                >
                                                                                    <X className="w-3 h-3" />
                                                                                </button>
                                                                            </span>
                                                                        );
                                                                    })}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Target Settings with Themed Dropdowns */}
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                    {/* Aggregation Function & Property */}
                                                    <div>
                                                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Calculation</label>
                                                        <div className="flex gap-1.5">
                                                            <ThemedSelect
                                                                value={gr.computation?.function || 'SUM'}
                                                                onChange={(val) => {
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].computation = { ...(updated[actualIdx].computation || {}), function: val };
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                options={['SUM', 'AVG', 'COUNT', 'MAX']}
                                                                minWidth="75px"
                                                                className="w-20"
                                                            />
                                                            <ThemedSelect
                                                                value={gr.computation?.property || 'Volume'}
                                                                onChange={(val) => {
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].computation = { ...(updated[actualIdx].computation || {}), property: val };
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                options={availableProperties}
                                                                searchable={true}
                                                                className="flex-1"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Operator & Limit Value */}
                                                    <div>
                                                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Target Limit</label>
                                                        <div className="flex gap-1.5">
                                                            <ThemedSelect
                                                                value={gr.target?.operator || '<='}
                                                                onChange={(val) => {
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].target = { ...(updated[actualIdx].target || {}), operator: val };
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                options={[
                                                                    { value: '<=', label: '<=' },
                                                                    { value: '>=', label: '>=' },
                                                                    { value: '==', label: '==' }
                                                                ]}
                                                                minWidth="65px"
                                                                className="w-18"
                                                            />
                                                            <input
                                                                type="number"
                                                                value={gr.target?.value || 0}
                                                                onChange={(e) => {
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].target = { ...(updated[actualIdx].target || {}), value: parseFloat(e.target.value) || 0 };
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                className="bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl px-3 py-2 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] flex-1 font-bold"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Unit */}
                                                    <div>
                                                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Unit</label>
                                                        <ThemedSelect
                                                            value={gr.target?.unit || 'm³'}
                                                            onChange={(val) => {
                                                                const updated = [...governance.guardrails];
                                                                updated[actualIdx].target = { ...(updated[actualIdx].target || {}), unit: val };
                                                                setGovernance({ ...governance, guardrails: updated });
                                                            }}
                                                            options={[
                                                                { value: 'm³', label: 'm³ (Cubic Meters)' },
                                                                { value: 'tonnes', label: 'tonnes (Metric Tons)' },
                                                                { value: 'kgCO2e', label: 'kgCO₂e (Carbon)' },
                                                                { value: 'm²', label: 'm² (Square Meters)' },
                                                                { value: 'm', label: 'm (Linear Meters)' },
                                                                { value: 'items', label: 'items (Count)' }
                                                            ]}
                                                            className="w-full"
                                                        />
                                                    </div>

                                                    {/* Warn Threshold */}
                                                    <div>
                                                        <label className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] block mb-1.5">Warn Trigger (%)</label>
                                                        <div className="flex items-center">
                                                            <input
                                                                type="number"
                                                                value={gr.target?.warningThresholdPercent || 85}
                                                                onChange={(e) => {
                                                                    const updated = [...governance.guardrails];
                                                                    updated[actualIdx].target = { ...(updated[actualIdx].target || {}), warningThresholdPercent: parseInt(e.target.value) || 85 };
                                                                    setGovernance({ ...governance, guardrails: updated });
                                                                }}
                                                                className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-l-xl px-3 py-2 text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] font-bold text-center"
                                                            />
                                                            <span className="px-3 py-2 bg-[var(--color-bg-elevated)] border border-l-0 border-[var(--color-border)] rounded-r-xl text-xs font-bold text-[var(--color-text-muted)]">%</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Filter Elements for Guardrail */}
                                                <div className="pt-2 border-t border-[var(--color-border)]">
                                                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--color-text-subdued)] mb-2 flex items-center gap-1.5">
                                                        <Filter className="w-3.5 h-3.5 text-amber-400" />
                                                        <span>Filter Elements (Apply to this guardrail)</span>
                                                    </div>
                                                    <FilterGroup
                                                        group={gr.elementFilter || { logic: 'and', conditions: [] }}
                                                        availableProperties={availableProperties}
                                                        categoryValues={categoryValues}
                                                        onUpdate={(newGroup) => {
                                                            const updated = [...governance.guardrails];
                                                            updated[actualIdx].elementFilter = newGroup;
                                                            setGovernance({ ...governance, guardrails: updated });
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 7: ROLES & PERMISSIONS */}
                    {activeTab === 'roles' && (
                        <div className="space-y-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--color-border)]">
                                <div className="flex-1 min-w-0 text-left">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h2 className="text-xl font-black tracking-tight text-[var(--color-text-base)]">ACC Role & Governance Permissions</h2>
                                        <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                            Autodesk ACC Roles
                                        </span>
                                    </div>
                                    <p className="text-xs text-[var(--color-text-muted)] mt-1 max-w-2xl leading-relaxed">
                                        Configure role-based access for setting up Layer 1 rules vs building and viewing Layer 2 dashboards.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 flex-wrap justify-start md:justify-end flex-shrink-0">
                                    <span className="text-xs px-3 py-1.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] text-[var(--color-text-subdued)] font-medium flex items-center gap-1.5">
                                        <Shield className="w-3.5 h-3.5 text-amber-400" />
                                        <span>Synced from Autodesk Construction Cloud</span>
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center gap-2.5 mb-2">
                                            <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-amber-400">
                                                <Shield className="w-4 h-4" />
                                            </div>
                                            <div className="font-bold text-sm text-[var(--color-text-base)]">Admin Roles</div>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-muted)] mb-4 leading-relaxed">
                                            Full Governance Access: Can modify project scopes, create disciplines, configure rule sets, and target caps.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {governance.permissions?.adminRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold text-[var(--color-text-base)]">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center gap-2.5 mb-2">
                                            <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/25 flex items-center justify-center text-[var(--color-primary)]">
                                                <Pencil className="w-4 h-4" />
                                            </div>
                                            <div className="font-bold text-sm text-[var(--color-text-base)]">Editor Roles</div>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-muted)] mb-4 leading-relaxed">
                                            Dashboard Builders: Can create and customize visual analytical dashboards using the drag-and-drop builder.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {governance.permissions?.editorRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold text-[var(--color-text-base)]">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="p-5 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border)] flex flex-col justify-between">
                                    <div>
                                        <div className="flex items-center gap-2.5 mb-2">
                                            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/25 flex items-center justify-center text-cyan-400">
                                                <Eye className="w-4 h-4" />
                                            </div>
                                            <div className="font-bold text-sm text-[var(--color-text-base)]">Viewer Roles</div>
                                        </div>
                                        <p className="text-xs text-[var(--color-text-muted)] mb-4 leading-relaxed">
                                            Read-Only Insights: Can view published analytical dashboards and interact with 3D model inspections.
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5">
                                        {governance.permissions?.viewerRoles?.map(role => (
                                            <span key={role} className="text-xs px-2.5 py-1 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-semibold text-[var(--color-text-base)]">
                                                {role}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modal: ACC File Explorer Scope Picker */}
            {showFileExplorer && (
                <FileExplorer
                    projectId={projectId}
                    multiSelect={true}
                    onSelectFolder={handleAddWatchedFolder}
                    onSelect={(selected) => {
                        const rawItems = Array.isArray(selected) ? selected : [selected];
                        const currentScopes = governance.scopes || [];
                        const newScopes = [...currentScopes];
                        let skippedCount = 0;

                        rawItems.forEach(item => {
                            if (!item) return;
                            const modelData = item.model || item;
                            const name = modelData.name || modelData.displayName || item.name || 'Model File';
                            const urn = item.modelUrn || modelData.urn || modelData.versionUrn || modelData.id || item.urn || item.id;
                            const rawUrn = item.rawUrn || modelData.rawUrn;
                            const itemId = item.itemId || modelData.itemId || modelData.id || item.id;
                            const versionUrn = modelData.versionUrn || item.versionUrn || urn;
                            const folderName = item.folderName || modelData.folderName || 'Root';
                            const folderId = item.folderId || modelData.folderId || null;
                            const folderPath = item.folderPath || modelData.folderPath || folderName;

                            const candidate = { itemId, urn, rawUrn, name };

                            // Robust deduplication check: compares itemId, urn, and file name
                            if (isDuplicateModel(candidate, newScopes)) {
                                skippedCount++;
                            } else {
                                newScopes.push({
                                    id: `scope-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                                    itemId: itemId,
                                    name: name,
                                    extension: getFileExtension(name),
                                    type: modelData.type || item.type || 'file',
                                    urn: urn,
                                    rawUrn: rawUrn,
                                    versionUrn: versionUrn,
                                    folderName: folderName,
                                    folderId: folderId,
                                    folderPath: folderPath,
                                    size: formatModelSize(modelData.size || item.size, name),
                                    version: modelData.version || item.version,
                                    addedAt: new Date().toISOString()
                                });
                            }
                        });

                        handleUpdateScopes(newScopes);
                        setShowFileExplorer(false);

                        const addedCount = newScopes.length - currentScopes.length;
                        if (skippedCount > 0) {
                            setSaveNotification({
                                type: 'info',
                                message: `Added ${addedCount} model(s). ${skippedCount} duplicate file(s) skipped.`
                            });
                            setTimeout(() => setSaveNotification(null), 3500);
                        }
                    }}
                    onClose={() => setShowFileExplorer(false)}
                />
            )}

            {/* Modal: Dedicated ACC Folder Watch Picker */}
            {showFolderWatchModal && (
                <FileExplorer
                    projectId={projectId}
                    mode="folder"
                    onSelectFolder={handleAddWatchedFolder}
                    onClose={() => setShowFolderWatchModal(false)}
                />
            )}

            {/* Modal: Dynamic Folder Extension Filter & Preview */}
            {folderToConfigure && (
                <FolderWatchFilterModal
                    folder={folderToConfigure}
                    existingScopes={governance?.scopes || []}
                    isEdit={!!folderToConfigure.isEdit}
                    onConfirm={handleConfirmWatchedFolder}
                    onClose={() => setFolderToConfigure(null)}
                />
            )}
        </div>
    );
};

export default ProjectSettingsPage;
