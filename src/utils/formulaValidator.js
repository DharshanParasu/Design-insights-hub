/**
 * Formula Validator
 *
 * Provides comprehensive validation for formulas including syntax checking,
 * property reference validation, and runtime testing.
 */

import { compileFormula, executeFormula, extractPropertyReferences } from './formulaCompiler.js';
import { FORMULA_FUNCTIONS } from './formulaFunctions.js';

/**
 * Calculates Levenshtein distance between two strings
 * Used for suggesting similar property names
 * @param {string} a - First string
 * @param {string} b - Second string
 * @returns {number} Edit distance
 */
function levenshteinDistance(a, b) {
    const matrix = [];

    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }

    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }

    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }

    return matrix[b.length][a.length];
}

/**
 * Suggests a property name based on similarity to available properties
 * @param {string} typo - The invalid property name
 * @param {string[]} availableProperties - List of valid property names
 * @returns {string|null} Suggested property name or null
 */
export function suggestProperty(typo, availableProperties) {
    if (!typo || !availableProperties || availableProperties.length === 0) {
        return null;
    }

    let bestMatch = null;
    let bestDistance = Infinity;

    availableProperties.forEach(prop => {
        const distance = levenshteinDistance(
            typo.toLowerCase(),
            prop.toLowerCase()
        );

        // Only suggest if distance is reasonable (not too different)
        if (distance < bestDistance && distance <= 3) {
            bestDistance = distance;
            bestMatch = prop;
        }
    });

    return bestMatch;
}

/**
 * Validates a formula
 * @param {string} formula - The formula to validate
 * @param {string[]} availableProperties - List of available property names
 * @param {Object[]} sampleData - Sample data rows for runtime testing (optional)
 * @returns {Object} Validation result
 */
export function validateFormula(formula, availableProperties = [], sampleData = null) {
    const errors = [];
    const warnings = [];
    const preview = [];

    // Phase 1: Basic validation
    if (!formula || typeof formula !== 'string') {
        errors.push({
            type: 'INVALID_INPUT',
            message: 'Formula must be a non-empty string'
        });
        return { isValid: false, errors, warnings, preview };
    }

    if (formula.trim().length === 0) {
        errors.push({
            type: 'EMPTY_FORMULA',
            message: 'Formula cannot be empty'
        });
        return { isValid: false, errors, warnings, preview };
    }

    // Phase 2: Compile formula
    const compiled = compileFormula(formula, FORMULA_FUNCTIONS);

    // Add compilation errors
    if (compiled.errors && compiled.errors.length > 0) {
        errors.push(...compiled.errors);
    }

    // Phase 3: Validate property references
    const references = extractPropertyReferences(formula);

    references.forEach(ref => {
        if (!availableProperties.includes(ref)) {
            const suggestion = suggestProperty(ref, availableProperties);
            errors.push({
                type: 'MISSING_PROPERTY',
                message: `Property "${ref}" not found${suggestion ? `. Did you mean "${suggestion}"?` : ''}`,
                property: ref,
                suggestion
            });
        }
    });

    // Phase 4: Check for division by zero (warning)
    if (formula.includes('/ 0') || formula.includes('/0')) {
        warnings.push({
            type: 'DIVISION_BY_ZERO',
            message: 'Formula contains division by zero which will result in Infinity'
        });
    }

    // Phase 5: Runtime testing with sample data
    if (sampleData && sampleData.length > 0 && errors.length === 0) {
        const testRows = sampleData.slice(0, Math.min(3, sampleData.length));

        testRows.forEach((row, index) => {
            try {
                // Build context from row data
                const context = {};
                references.forEach(ref => {
                    let val = row[ref];
                    if (val === undefined || val === null) {
                        context[ref] = null;
                    } else if (typeof val === 'string') {
                        const numVal = parseFloat(val);
                        context[ref] = isNaN(numVal) ? val : numVal;
                    } else {
                        context[ref] = val;
                    }
                });

                // Execute formula
                const result = executeFormula(compiled, context, FORMULA_FUNCTIONS);

                // Check result validity
                if (typeof result === 'number') {
                    if (isNaN(result)) {
                        warnings.push({
                            type: 'NAN_RESULT',
                            message: `Formula produces NaN on sample row ${index + 1}`
                        });
                        preview.push({ row: index + 1, result: 'NaN' });
                    } else if (!isFinite(result)) {
                        warnings.push({
                            type: 'INFINITY_RESULT',
                            message: `Formula produces Infinity on sample row ${index + 1}`
                        });
                        preview.push({ row: index + 1, result: 'Infinity' });
                    } else {
                        preview.push({ row: index + 1, result: parseFloat(result.toFixed(2)) });
                    }
                } else {
                    preview.push({ row: index + 1, result });
                }
            } catch (err) {
                errors.push({
                    type: 'RUNTIME_ERROR',
                    message: `Runtime error on sample row ${index + 1}: ${err.message}`,
                    row: index + 1
                });
                preview.push({ row: index + 1, result: 'Error' });
            }
        });
    }

    return {
        isValid: errors.length === 0,
        errors,
        warnings,
        preview
    };
}

/**
 * Validates that all required properties exist
 * @param {string[]} references - Property names used in formula
 * @param {string[]} availableProperties - List of available properties
 * @returns {Object[]} Array of missing property errors
 */
export function validatePropertyReferences(references, availableProperties) {
    const errors = [];

    references.forEach(ref => {
        if (!availableProperties.includes(ref)) {
            const suggestion = suggestProperty(ref, availableProperties);
            errors.push({
                type: 'MISSING_PROPERTY',
                message: `Property "${ref}" not found${suggestion ? `. Did you mean "${suggestion}"?` : ''}`,
                property: ref,
                suggestion
            });
        }
    });

    return errors;
}
