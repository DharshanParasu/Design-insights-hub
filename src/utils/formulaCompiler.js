/**
 * Formula Compiler
 *
 * Compiles formula strings into executable code with proper error handling
 * and sandboxing for safe execution.
 */

/**
 * Escapes a string for use in regular expressions
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compiles a formula string into executable form
 * @param {string} formula - The formula to compile (e.g., "[Volume] * ROUND([Cost], 2)")
 * @param {Object} functionRegistry - Registry of allowed functions
 * @returns {Object} Compiled formula object: { code, references, errors }
 */
export function compileFormula(formula, functionRegistry) {
    const errors = [];
    const references = new Set();

    if (!formula || typeof formula !== 'string') {
        errors.push({
            type: 'INVALID_FORMULA',
            message: 'Formula must be a non-empty string'
        });
        return { code: null, references: [], errors };
    }

    // Step 1: Extract property references [PropertyName]
    const propertyPattern = /\[([^\]]+)\]/g;
    let match;
    while ((match = propertyPattern.exec(formula)) !== null) {
        references.add(match[1]);
    }

    // Step 2: Replace property references with context lookups
    let code = formula;
    references.forEach(ref => {
        // Escape special regex characters in property names
        const escapedRef = escapeRegex(ref);
        code = code.replace(
            new RegExp(`\\[${escapedRef}\\]`, 'g'),
            `context["${ref.replace(/"/g, '\\"')}"]`
        );
    });

    // Step 3: Validate function calls
    const functionPattern = /([A-Z_][A-Z0-9_]*)\s*\(/g;
    const usedFunctions = new Set();
    while ((match = functionPattern.exec(formula)) !== null) {
        const funcName = match[1];
        usedFunctions.add(funcName);
        if (!functionRegistry[funcName]) {
            errors.push({
                type: 'UNKNOWN_FUNCTION',
                message: `Unknown function: ${funcName}`,
                function: funcName
            });
        }
    }

    // Step 4: Wrap function calls with registry lookups
    usedFunctions.forEach(funcName => {
        // Replace function calls with registry calls
        const funcPattern = new RegExp(`\\b${funcName}\\s*\\(`, 'g');
        code = code.replace(funcPattern, `functions.${funcName}(`);
    });

    // Step 5: Check for balanced parentheses
    let parenCount = 0;
    for (let i = 0; i < code.length; i++) {
        if (code[i] === '(') parenCount++;
        if (code[i] === ')') parenCount--;
        if (parenCount < 0) {
            errors.push({
                type: 'SYNTAX_ERROR',
                message: 'Unbalanced parentheses: extra closing parenthesis',
                position: i
            });
            break;
        }
    }
    if (parenCount > 0) {
        errors.push({
            type: 'SYNTAX_ERROR',
            message: `Unbalanced parentheses: ${parenCount} unclosed parenthesis(es)`
        });
    }

    return {
        code,
        references: Array.from(references),
        errors,
        usedFunctions: Array.from(usedFunctions)
    };
}

/**
 * Executes a compiled formula
 * @param {Object} compiled - Compiled formula from compileFormula()
 * @param {Object} context - Object mapping property names to values
 * @param {Object} functions - Function registry
 * @returns {*} Result of formula execution
 * @throws {Error} If execution fails
 */
export function executeFormula(compiled, context, functions) {
    if (!compiled || !compiled.code) {
        throw new Error('Cannot execute null or invalid compiled formula');
    }

    if (compiled.errors && compiled.errors.length > 0) {
        throw new Error(`Cannot execute formula with compilation errors: ${compiled.errors[0].message}`);
    }

    try {
        // Create sandboxed function with limited scope
        // Only context and functions are available
        // eslint-disable-next-line no-new-func
        const fn = new Function('context', 'functions', `
            'use strict';
            return (${compiled.code});
        `);

        const result = fn(context, functions);
        return result;
    } catch (err) {
        throw new Error(`Execution error: ${err.message}`);
    }
}

/**
 * Extracts property references from a formula
 * @param {string} formula - The formula string
 * @returns {string[]} Array of property names referenced in the formula
 */
export function extractPropertyReferences(formula) {
    const references = new Set();
    const propertyPattern = /\[([^\]]+)\]/g;
    let match;

    while ((match = propertyPattern.exec(formula)) !== null) {
        references.add(match[1]);
    }

    return Array.from(references);
}

/**
 * Validates that a formula only contains safe characters
 * This provides an additional security layer beyond the sandboxed execution
 * @param {string} formula - The formula to validate
 * @returns {boolean} True if formula appears safe
 */
export function isSafeFormula(formula) {
    // Allow alphanumeric, brackets, parentheses, quotes, operators, whitespace, dots, commas
    const safePattern = /^[\w\s\[\]().,+\-*/><="'!&|?:]+$/;
    return safePattern.test(formula);
}
