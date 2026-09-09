/**
 * ruleEvaluator.js
 * Universal BIM & LOI Rule Evaluation Engine & Operator Catalog
 * 
 * Supports industry-standard BIM checking rules aligned with:
 * - buildingSMART IDS (Information Delivery Specification)
 * - ISO 19650-2 Naming & Data Standards
 * - Solibri Model Checker & Autodesk Revit Model Checker
 * - LOI (Level of Information) / LOD Criteria
 */

export const RULE_OPERATORS = [
    // 1. Presence & Cardinality (LOI Core Requirement)
    {
        value: 'exists',
        label: 'Exists (Not Empty)',
        category: 'Presence',
        symbol: 'EXISTS',
        requiresValue: false,
        inputType: 'none',
        description: 'Parameter is present on element and contains a non-empty value.',
        placeholder: '[Checks for non-empty value]'
    },
    {
        value: 'not_empty',
        label: 'Not Empty / Not Blank',
        category: 'Presence',
        symbol: 'NOT EMPTY',
        requiresValue: false,
        inputType: 'none',
        description: 'Parameter value has length > 0 and is not whitespace.',
        placeholder: '[Checks for non-whitespace]'
    },
    {
        value: 'is_empty',
        label: 'Is Empty / Missing',
        category: 'Presence',
        symbol: 'EMPTY',
        requiresValue: false,
        inputType: 'none',
        description: 'Parameter is missing, null, or empty string (e.g. unassigned placeholder).',
        placeholder: '[Checks that value is blank]'
    },

    // 2. Numeric Comparisons (Fire Rating, Dimensions, Clearances, Cost, Carbon)
    {
        value: 'less_than',
        label: 'Less Than (<)',
        category: 'Numeric',
        symbol: '<',
        requiresValue: true,
        inputType: 'numeric',
        description: 'Numeric value is strictly less than target (e.g. Fire Rating < 40).',
        placeholder: 'e.g. 40'
    },
    {
        value: 'less_than_or_equal',
        label: 'Less Than or Equal (<=)',
        category: 'Numeric',
        symbol: '<=',
        requiresValue: true,
        inputType: 'numeric',
        description: 'Numeric value is less than or equal to target (e.g. <= 40).',
        placeholder: 'e.g. 40'
    },
    {
        value: 'greater_than',
        label: 'Greater Than (>)',
        category: 'Numeric',
        symbol: '>',
        requiresValue: true,
        inputType: 'numeric',
        description: 'Numeric value is strictly greater than target (e.g. Fire Rating > 60).',
        placeholder: 'e.g. 60'
    },
    {
        value: 'greater_than_or_equal',
        label: 'Greater Than or Equal (>=)',
        category: 'Numeric',
        symbol: '>=',
        requiresValue: true,
        inputType: 'numeric',
        description: 'Numeric value is at least target (e.g. >= 60).',
        placeholder: 'e.g. 60'
    },
    {
        value: 'in_range',
        label: 'In Range (min..max)',
        category: 'Numeric',
        symbol: 'IN RANGE',
        requiresValue: true,
        inputType: 'range',
        description: 'Numeric value is within range inclusive (e.g. 30 ≤ value ≤ 90).',
        placeholder: 'Min & Max required'
    },
    {
        value: 'not_in_range',
        label: 'Outside Range (not in min..max)',
        category: 'Numeric',
        symbol: 'NOT IN RANGE',
        requiresValue: true,
        inputType: 'range',
        description: 'Numeric value is strictly outside prohibited range (e.g. < 10 or > 50).',
        placeholder: 'Min & Max required'
    },

    // 3. Text & Naming Standards (ISO 19650 / BEP Conventions)
    {
        value: 'equals',
        label: 'Equals (=)',
        category: 'Text',
        symbol: '=',
        requiresValue: true,
        inputType: 'text',
        description: 'Exact string or numeric match (case-insensitive).',
        placeholder: 'Target value...'
    },
    {
        value: 'not_equals',
        label: 'Not Equals (!=)',
        category: 'Text',
        symbol: '!=',
        requiresValue: true,
        inputType: 'text',
        description: 'Value must not match target (case-insensitive).',
        placeholder: 'Prohibited value...'
    },
    {
        value: 'contains',
        label: 'Contains',
        category: 'Text',
        symbol: 'CONTAINS',
        requiresValue: true,
        inputType: 'text',
        description: 'Value contains specified substring.',
        placeholder: 'Substring to match...'
    },
    {
        value: 'not_contains',
        label: 'Does Not Contain',
        category: 'Text',
        symbol: 'NOT CONTAINS',
        requiresValue: true,
        inputType: 'text',
        description: 'Value must not contain substring (e.g. no "TEMP" or "FIXME").',
        placeholder: 'Prohibited substring...'
    },
    {
        value: 'starts_with',
        label: 'Starts With',
        category: 'Text',
        symbol: 'STARTS WITH',
        requiresValue: true,
        inputType: 'text',
        description: 'Value starts with prefix convention (e.g. "L01-", "ARC-").',
        placeholder: 'e.g. L01-, ARC-'
    },
    {
        value: 'ends_with',
        label: 'Ends With',
        category: 'Text',
        symbol: 'ENDS WITH',
        requiresValue: true,
        inputType: 'text',
        description: 'Value ends with suffix convention (e.g. "_EXT", "_INT").',
        placeholder: 'e.g. _EXT, _INT'
    },
    {
        value: 'regex',
        label: 'Regex Pattern',
        category: 'Text',
        symbol: 'REGEX',
        requiresValue: true,
        inputType: 'regex',
        description: 'Matches standard regular expression pattern.',
        placeholder: 'e.g. ^[A-Z]{3}-[0-9]{3}$'
    },

    // 4. Enumerations & LOI Agreed Value Lists
    {
        value: 'one_of',
        label: 'One Of (Agreed List)',
        category: 'List & LOI',
        symbol: 'ONE OF',
        requiresValue: true,
        inputType: 'list',
        description: 'Value must match one item in a comma-separated list (e.g. 30, 60, 90).',
        placeholder: 'e.g. 30 min, 60 min, 90 min, 120 min'
    },
    {
        value: 'none_of',
        label: 'None Of (Prohibited List)',
        category: 'List & LOI',
        symbol: 'NONE OF',
        requiresValue: true,
        inputType: 'list',
        description: 'Value must not match any item in a prohibited comma-separated list.',
        placeholder: 'e.g. Generic, Default, TBD, <None>'
    },

    // 5. Data Types & Formatting Standards
    {
        value: 'is_numeric',
        label: 'Is Numeric',
        category: 'Format',
        symbol: 'NUMERIC',
        requiresValue: false,
        inputType: 'none',
        description: 'Value must be parseable as a valid number/dimension.',
        placeholder: '[Checks that value is a number]'
    },
    {
        value: 'is_uppercase',
        label: 'Is UPPERCASE',
        category: 'Format',
        symbol: 'UPPERCASE',
        requiresValue: false,
        inputType: 'none',
        description: 'Value must follow all-caps convention (e.g. codes, tags).',
        placeholder: '[Checks for uppercase characters]'
    }
];

/**
 * Intelligently extracts the primary numeric value from a string
 * Handles unit suffixes common in BIM properties:
 * - "30 min" -> 30
 * - "200 mm" -> 200
 * - "12.5 m²" -> 12.5
 * - "45" -> 45
 * - "< 40" -> 40
 */
export function extractNumericValue(val) {
    if (val === null || val === undefined) return NaN;
    if (typeof val === 'number') return isNaN(val) ? NaN : val;
    const str = String(val).trim();
    if (str === '') return NaN;
    const match = str.match(/[-+]?[0-9]*\.?[0-9]+/);
    if (!match) return NaN;
    const parsed = parseFloat(match[0]);
    return isNaN(parsed) ? NaN : parsed;
}

/**
 * Parses a range value (string like "30..90", "30 to 90", "Min: 30, Max: 90", or array/object) into [min, max]
 */
export function parseRange(rangeVal) {
    if (rangeVal === null || rangeVal === undefined) return null;
    if (Array.isArray(rangeVal) && rangeVal.length >= 2) {
        const n0 = extractNumericValue(rangeVal[0]);
        const n1 = extractNumericValue(rangeVal[1]);
        if (!isNaN(n0) && !isNaN(n1)) return [Math.min(n0, n1), Math.max(n0, n1)];
    }
    if (typeof rangeVal === 'object' && rangeVal.min !== undefined && rangeVal.max !== undefined) {
        const n0 = extractNumericValue(rangeVal.min);
        const n1 = extractNumericValue(rangeVal.max);
        if (!isNaN(n0) && !isNaN(n1)) return [Math.min(n0, n1), Math.max(n0, n1)];
    }
    const str = String(rangeVal).trim();
    if (!str) return null;

    // Check for "Min: X, Max: Y"
    const minMaxMatch = str.match(/min[:\s]+([-\d.]+)[^\d-]+max[:\s]+([-\d.]+)/i);
    if (minMaxMatch) {
        const n0 = parseFloat(minMaxMatch[1]);
        const n1 = parseFloat(minMaxMatch[2]);
        if (!isNaN(n0) && !isNaN(n1)) return [Math.min(n0, n1), Math.max(n0, n1)];
    }

    // Split on '..' or ' to ' or ',' or ' - '
    let parts;
    if (str.includes('..')) {
        parts = str.split('..');
    } else if (/\bto\b/i.test(str)) {
        parts = str.split(/\bto\b/i);
    } else if (str.includes(',')) {
        parts = str.split(',');
    } else if (/\s+-\s+/.test(str)) {
        parts = str.split(/\s+-\s+/);
    } else {
        parts = str.split(/[\s,]+/);
    }

    const valid = parts.map(p => extractNumericValue(p)).filter(n => !isNaN(n));
    if (valid.length >= 2) {
        return [Math.min(valid[0], valid[1]), Math.max(valid[0], valid[1])];
    }
    return null;
}

/**
 * Validates user input for a specific rule operator.
 * Returns { valid: boolean, error: string|null, formattedValue: string, [extra] }
 */
export function validateRuleInput(operator, value, extra = {}) {
    const meta = getOperatorMeta(operator);
    const inputType = meta.inputType || 'text';

    if (inputType === 'none') {
        return { valid: true, error: null, formattedValue: '' };
    }

    if (inputType === 'range') {
        const minRaw = extra.minValue !== undefined ? extra.minValue : (parseRange(value)?.[0] ?? '');
        const maxRaw = extra.maxValue !== undefined ? extra.maxValue : (parseRange(value)?.[1] ?? '');

        if (minRaw === '' || minRaw === null || minRaw === undefined) {
            return { valid: false, error: 'Minimum value is required for range comparison.' };
        }
        if (maxRaw === '' || maxRaw === null || maxRaw === undefined) {
            return { valid: false, error: 'Maximum value is required for range comparison.' };
        }
        const minNum = extractNumericValue(minRaw);
        const maxNum = extractNumericValue(maxRaw);
        if (isNaN(minNum)) {
            return { valid: false, error: `Minimum "${minRaw}" must be a valid number.` };
        }
        if (isNaN(maxNum)) {
            return { valid: false, error: `Maximum "${maxRaw}" must be a valid number.` };
        }
        if (minNum > maxNum) {
            return { valid: false, error: `Minimum (${minNum}) cannot be greater than Maximum (${maxNum}).` };
        }
        return { valid: true, error: null, formattedValue: `${minNum}..${maxNum}`, min: minNum, max: maxNum };
    }

    if (inputType === 'numeric') {
        if (value === '' || value === null || value === undefined) {
            return { valid: false, error: 'Numeric target value is required.' };
        }
        const num = extractNumericValue(value);
        if (isNaN(num)) {
            return { valid: false, error: `"${value}" is not a valid number.` };
        }
        return { valid: true, error: null, formattedValue: String(num), num };
    }

    if (inputType === 'regex') {
        if (!value || !String(value).trim()) {
            return { valid: false, error: 'Regex pattern cannot be empty.' };
        }
        try {
            new RegExp(String(value).trim());
            return { valid: true, error: null, formattedValue: String(value).trim() };
        } catch (e) {
            return { valid: false, error: `Invalid regular expression: ${e.message}` };
        }
    }

    if (inputType === 'list') {
        if (!value || !String(value).trim()) {
            return { valid: false, error: 'Please enter at least one item (comma-separated).' };
        }
        const items = String(value).split(',').map(s => s.trim()).filter(Boolean);
        if (items.length === 0) {
            return { valid: false, error: 'Please enter at least one item (comma-separated).' };
        }
        return { valid: true, error: null, formattedValue: items.join(', ') };
    }

    // Default 'text'
    if (!value || !String(value).trim()) {
        return { valid: false, error: 'Value is required.' };
    }
    return { valid: true, error: null, formattedValue: String(value).trim() };
}

/**
 * Formats a rule's value for clean, user-friendly display (e.g. ranges -> "Min: 30, Max: 90")
 */
export function formatRuleValue(rule) {
    if (!rule) return '';
    const meta = getOperatorMeta(rule.operator);
    if (!meta.requiresValue) {
        return '-';
    }
    if (meta.inputType === 'range') {
        const parsed = parseRange(rule.value);
        if (parsed) {
            return `Min: ${parsed[0]}, Max: ${parsed[1]}`;
        }
    }
    return rule.value !== undefined && rule.value !== null ? String(rule.value) : '-';
}

/**
 * Standard severity weights for compliance calculations
 */
export const SEVERITY_WEIGHTS = {
    Error: 3.0,
    Warning: 1.5,
    Info: 0.5
};

/**
 * Weighted average calculation helper
 */
export function calculateWeightedScore(items, getScore = (i) => i.score, getWeight = (i) => i.weight || 1) {
    if (!items || items.length === 0) return 0;
    let totalWeightedScore = 0;
    let totalWeight = 0;

    items.forEach(item => {
        const score = Number(getScore(item)) || 0;
        const weight = Number(getWeight(item));
        if (!isNaN(weight) && weight > 0) {
            totalWeightedScore += score * weight;
            totalWeight += weight;
        }
    });

    return totalWeight > 0 ? Math.round(totalWeightedScore / totalWeight) : 0;
}

/**
 * Gets metadata for a given operator
 */
export function getOperatorMeta(operator) {
    const op = String(operator || 'exists').toLowerCase();
    return RULE_OPERATORS.find(o => o.value.toLowerCase() === op) || {
        value: operator,
        label: operator,
        symbol: operator?.toUpperCase(),
        requiresValue: true,
        placeholder: 'Value...'
    };
}

/**
 * Evaluates an element's property value against a rule definition
 * Returns { passed: boolean, foundText: string, expectedText: string }
 */
export function evaluateRule(rule, rawValue) {
    const operator = rule.operator || 'exists';
    const target = rule.value !== null && rule.value !== undefined ? String(rule.value).trim() : '';
    const val = rawValue !== null && rawValue !== undefined ? String(rawValue).trim() : '';
    const hasValue = val !== '' && val !== 'null' && val !== 'undefined';

    let passed = false;

    switch (operator) {
        // --- Presence & LOI ---
        case 'exists':
            passed = hasValue;
            break;

        case 'not_empty':
            passed = hasValue && val.length > 0;
            break;

        case 'is_empty':
            passed = !hasValue || val.length === 0;
            break;

        // --- Numeric Comparisons ---
        case 'less_than': {
            if (!hasValue) {
                passed = false;
            } else {
                const num = extractNumericValue(val);
                const targetNum = extractNumericValue(target);
                passed = !isNaN(num) && !isNaN(targetNum) && num < targetNum;
            }
            break;
        }

        case 'less_than_or_equal': {
            if (!hasValue) {
                passed = false;
            } else {
                const num = extractNumericValue(val);
                const targetNum = extractNumericValue(target);
                passed = !isNaN(num) && !isNaN(targetNum) && num <= targetNum;
            }
            break;
        }

        case 'greater_than': {
            if (!hasValue) {
                passed = false;
            } else {
                const num = extractNumericValue(val);
                const targetNum = extractNumericValue(target);
                passed = !isNaN(num) && !isNaN(targetNum) && num > targetNum;
            }
            break;
        }

        case 'greater_than_or_equal': {
            if (!hasValue) {
                passed = false;
            } else {
                const num = extractNumericValue(val);
                const targetNum = extractNumericValue(target);
                passed = !isNaN(num) && !isNaN(targetNum) && num >= targetNum;
            }
            break;
        }

        case 'in_range': {
            if (!hasValue) {
                passed = false;
            } else {
                const num = extractNumericValue(val);
                const range = parseRange(target);
                passed = !isNaN(num) && range !== null && num >= range[0] && num <= range[1];
            }
            break;
        }

        case 'not_in_range': {
            if (!hasValue) {
                passed = false;
            } else {
                const num = extractNumericValue(val);
                const range = parseRange(target);
                passed = !isNaN(num) && range !== null && (num < range[0] || num > range[1]);
            }
            break;
        }

        // --- Text & Naming Conventions ---
        case 'equals':
            passed = val.toLowerCase() === target.toLowerCase();
            break;

        case 'not_equals':
            passed = val.toLowerCase() !== target.toLowerCase();
            break;

        case 'contains':
            passed = val.toLowerCase().includes(target.toLowerCase());
            break;

        case 'not_contains':
            passed = !val.toLowerCase().includes(target.toLowerCase());
            break;

        case 'starts_with':
            passed = val.toLowerCase().startsWith(target.toLowerCase());
            break;

        case 'ends_with':
            passed = val.toLowerCase().endsWith(target.toLowerCase());
            break;

        case 'regex': {
            if (!hasValue) {
                passed = false;
            } else {
                try {
                    const re = new RegExp(target, 'i');
                    passed = re.test(val);
                } catch (e) {
                    passed = false;
                }
            }
            break;
        }

        // --- Lists & Enumerations ---
        case 'one_of': {
            if (!hasValue) {
                passed = false;
            } else {
                const allowed = target.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
                passed = allowed.includes(val.toLowerCase());
            }
            break;
        }

        case 'none_of': {
            if (!hasValue) {
                passed = true;
            } else {
                const prohibited = target.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
                passed = !prohibited.includes(val.toLowerCase());
            }
            break;
        }

        // --- Format & Standards ---
        case 'is_numeric': {
            if (!hasValue) {
                passed = false;
            } else {
                const num = extractNumericValue(val);
                passed = !isNaN(num);
            }
            break;
        }

        case 'is_uppercase': {
            if (!hasValue) {
                passed = false;
            } else {
                passed = val === val.toUpperCase() && /[A-Z]/.test(val);
            }
            break;
        }

        default:
            passed = hasValue;
            break;
    }

    return {
        passed,
        foundText: hasValue ? val : '(empty)',
        expectedText: formatExpectedText(rule)
    };
}

/**
 * Formats a human-readable statement of what was expected
 */
export function formatExpectedText(rule) {
    const meta = getOperatorMeta(rule.operator);
    if (!meta.requiresValue) {
        return meta.label;
    }
    if (meta.inputType === 'range') {
        const parsed = parseRange(rule.value);
        if (parsed) {
            return `${meta.label}: ${parsed[0]} to ${parsed[1]}`;
        }
    }
    return `${meta.symbol || meta.label} ${rule.value || ''}`.trim();
}
