/**
 * Formula Functions Registry
 *
 * Safe, sandboxed function implementations for the calculation engine.
 * All functions are pure with no side effects or access to global scope.
 */

/**
 * Helper to safely parse numbers
 * @param {*} val - Value to parse
 * @returns {number} Parsed number or 0 if invalid
 */
function parseNumber(val) {
    if (typeof val === 'number') return val;
    if (val === null || val === undefined) return 0;
    const num = parseFloat(val);
    return isNaN(num) ? 0 : num;
}

/**
 * Registry of allowed functions for formula execution
 * Each function is pure and sandboxed (no access to global scope)
 */
export const FORMULA_FUNCTIONS = {
    // Math Functions
    ABS: (x) => Math.abs(parseNumber(x)),

    ROUND: (x, decimals = 0) => {
        const num = parseNumber(x);
        const dec = Math.max(0, Math.min(10, parseInt(decimals) || 0));
        return parseFloat(num.toFixed(dec));
    },

    CEIL: (x) => Math.ceil(parseNumber(x)),

    FLOOR: (x) => Math.floor(parseNumber(x)),

    MIN: (...args) => {
        if (args.length === 0) return 0;
        return Math.min(...args.map(parseNumber));
    },

    MAX: (...args) => {
        if (args.length === 0) return 0;
        return Math.max(...args.map(parseNumber));
    },

    POW: (base, exp) => Math.pow(parseNumber(base), parseNumber(exp)),

    SQRT: (x) => Math.sqrt(parseNumber(x)),

    // Conditional Functions
    IF: (condition, trueVal, falseVal) => condition ? trueVal : falseVal,

    IFNULL: (val, defaultVal) => (val === null || val === undefined) ? defaultVal : val,

    SWITCH: (value, ...cases) => {
        // cases = [case1, result1, case2, result2, ..., default]
        for (let i = 0; i < cases.length - 1; i += 2) {
            if (value === cases[i]) return cases[i + 1];
        }
        return cases[cases.length - 1]; // default
    },

    // String Functions
    CONCAT: (...args) => args.map(v => v === null || v === undefined ? '' : String(v)).join(''),

    UPPER: (str) => String(str || '').toUpperCase(),

    LOWER: (str) => String(str || '').toLowerCase(),

    SUBSTRING: (str, start, length) => {
        const s = String(str || '');
        const startIdx = Math.max(0, parseInt(start) || 0);
        const len = Math.max(0, parseInt(length) || s.length);
        return s.substring(startIdx, startIdx + len);
    },

    LENGTH: (str) => String(str || '').length,

    TRIM: (str) => String(str || '').trim(),

    // Type Conversion
    TONUMBER: (val) => parseNumber(val),

    TOSTRING: (val) => val === null || val === undefined ? '' : String(val)
};

/**
 * Function metadata for UI help/autocomplete
 */
export const FUNCTION_METADATA = {
    ABS: {
        description: 'Returns the absolute value of a number',
        syntax: 'ABS(number)',
        example: 'ABS([Cost] - [Budget])',
        category: 'Math',
        args: ['number']
    },
    ROUND: {
        description: 'Rounds a number to specified decimal places',
        syntax: 'ROUND(number, decimals)',
        example: 'ROUND([Volume] * 1.5, 2)',
        category: 'Math',
        args: ['number', 'decimals (optional)']
    },
    CEIL: {
        description: 'Rounds a number up to the nearest integer',
        syntax: 'CEIL(number)',
        example: 'CEIL([Quantity] / 10)',
        category: 'Math',
        args: ['number']
    },
    FLOOR: {
        description: 'Rounds a number down to the nearest integer',
        syntax: 'FLOOR(number)',
        example: 'FLOOR([Total] / [Count])',
        category: 'Math',
        args: ['number']
    },
    MIN: {
        description: 'Returns the minimum value from a list of numbers',
        syntax: 'MIN(number1, number2, ...)',
        example: 'MIN([Width], [Height], [Depth])',
        category: 'Math',
        args: ['number1', 'number2', '...']
    },
    MAX: {
        description: 'Returns the maximum value from a list of numbers',
        syntax: 'MAX(number1, number2, ...)',
        example: 'MAX([Width], [Height], [Depth])',
        category: 'Math',
        args: ['number1', 'number2', '...']
    },
    POW: {
        description: 'Raises a base to the power of an exponent',
        syntax: 'POW(base, exponent)',
        example: 'POW([Radius], 2)',
        category: 'Math',
        args: ['base', 'exponent']
    },
    SQRT: {
        description: 'Returns the square root of a number',
        syntax: 'SQRT(number)',
        example: 'SQRT([Area])',
        category: 'Math',
        args: ['number']
    },
    IF: {
        description: 'Returns one value if condition is true, another if false',
        syntax: 'IF(condition, trueValue, falseValue)',
        example: 'IF([Cost] > 1000, "High", "Low")',
        category: 'Logic',
        args: ['condition', 'trueValue', 'falseValue']
    },
    IFNULL: {
        description: 'Returns a default value if the input is null or undefined',
        syntax: 'IFNULL(value, default)',
        example: 'IFNULL([OptionalField], 0)',
        category: 'Logic',
        args: ['value', 'default']
    },
    SWITCH: {
        description: 'Returns a value based on matching cases',
        syntax: 'SWITCH(value, case1, result1, case2, result2, ..., default)',
        example: 'SWITCH([Type], "A", 100, "B", 200, 0)',
        category: 'Logic',
        args: ['value', 'case1', 'result1', '...', 'default']
    },
    CONCAT: {
        description: 'Joins multiple strings together',
        syntax: 'CONCAT(string1, string2, ...)',
        example: 'CONCAT([FirstName], " ", [LastName])',
        category: 'String',
        args: ['string1', 'string2', '...']
    },
    UPPER: {
        description: 'Converts a string to uppercase',
        syntax: 'UPPER(string)',
        example: 'UPPER([Category])',
        category: 'String',
        args: ['string']
    },
    LOWER: {
        description: 'Converts a string to lowercase',
        syntax: 'LOWER(string)',
        example: 'LOWER([Name])',
        category: 'String',
        args: ['string']
    },
    SUBSTRING: {
        description: 'Extracts a portion of a string',
        syntax: 'SUBSTRING(string, start, length)',
        example: 'SUBSTRING([Code], 0, 3)',
        category: 'String',
        args: ['string', 'start', 'length']
    },
    LENGTH: {
        description: 'Returns the length of a string',
        syntax: 'LENGTH(string)',
        example: 'LENGTH([Description])',
        category: 'String',
        args: ['string']
    },
    TRIM: {
        description: 'Removes whitespace from the beginning and end of a string',
        syntax: 'TRIM(string)',
        example: 'TRIM([Name])',
        category: 'String',
        args: ['string']
    },
    TONUMBER: {
        description: 'Converts a value to a number',
        syntax: 'TONUMBER(value)',
        example: 'TONUMBER([TextValue])',
        category: 'Type',
        args: ['value']
    },
    TOSTRING: {
        description: 'Converts a value to a string',
        syntax: 'TOSTRING(value)',
        example: 'TOSTRING([NumericCode])',
        category: 'Type',
        args: ['value']
    }
};

/**
 * Get function categories for UI organization
 * @returns {Object} Object with category names as keys and function names as values
 */
export function getFunctionCategories() {
    const categories = {};

    Object.keys(FUNCTION_METADATA).forEach(funcName => {
        const category = FUNCTION_METADATA[funcName].category;
        if (!categories[category]) {
            categories[category] = [];
        }
        categories[category].push(funcName);
    });

    return categories;
}
