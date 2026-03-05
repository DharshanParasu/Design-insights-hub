import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../../context/ThemeContext';
import { CheckCircle2, XCircle, AlertTriangle, Plus, HelpCircle } from 'lucide-react';
import PropertyAutocomplete from '../common/PropertyAutocomplete';
import { validateFormula } from '../../utils/formulaValidator';
import { FUNCTION_METADATA, getFunctionCategories } from '../../utils/formulaFunctions';

/**
 * FormulaBuilder Component
 *
 * Advanced formula editing interface with:
 * - Property picker
 * - Function palette
 * - Real-time validation
 * - Preview panel
 */
const FormulaBuilder = ({
    formula = '',
    onFormulaChange,
    availableProperties = [],
    masterData = null,
    onValidationChange
}) => {
    const { theme } = useTheme();
    const [validationResult, setValidationResult] = useState(null);
    const [showPropertyPicker, setShowPropertyPicker] = useState(false);
    const [showFunctionPalette, setShowFunctionPalette] = useState(false);
    const [showPreview, setShowPreview] = useState(false);
    const [pickerPosition, setPickerPosition] = useState({ top: 0, left: 0 });
    const [cursorPosition, setCursorPosition] = useState(0);
    const textareaRef = useRef(null);
    const validationTimeoutRef = useRef(null);

    const handleTestFormula = () => {
        if (formula && formula.trim()) {
            // Run full validation with sample data
            const result = validateFormula(
                formula,
                availableProperties,
                masterData?.slice(0, 3)
            );
            setValidationResult(result);
            setShowPreview(true);

            // Update parent component with validation result
            if (onValidationChange) {
                onValidationChange(result);
            }
        }
    };

    const handlePropertySelect = (property) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const before = formula.substring(0, start);
        const after = formula.substring(end);
        const propertyText = `[${property}]`;

        const newFormula = before + propertyText + after;
        onFormulaChange(newFormula);

        // Set cursor position after inserted text
        setTimeout(() => {
            const newPos = start + propertyText.length;
            textarea.setSelectionRange(newPos, newPos);
            textarea.focus();
        }, 0);
    };

    const handleFunctionSelect = (funcName) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const before = formula.substring(0, start);
        const after = formula.substring(end);
        const functionText = `${funcName}()`;

        const newFormula = before + functionText + after;
        onFormulaChange(newFormula);

        // Set cursor inside parentheses
        setTimeout(() => {
            const newPos = start + funcName.length + 1;
            textarea.setSelectionRange(newPos, newPos);
            textarea.focus();
        }, 0);
    };

    const handleOpenPropertyPicker = () => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const rect = textarea.getBoundingClientRect();
        setPickerPosition({
            top: rect.bottom + 5,
            left: rect.left
        });
        setCursorPosition(textarea.selectionStart);
        setShowPropertyPicker(true);
    };

    const styles = {
        container: {
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
        },
        inputSection: {
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
        },
        textarea: {
            width: '100%',
            minHeight: '80px',
            padding: '8px',
            background: theme === 'light' ? '#f8fafc' : '#0f172a',
            border: `1px solid ${
                validationResult?.isValid === false
                    ? '#ef4444'
                    : theme === 'light' ? '#e2e8f0' : '#334155'
            }`,
            borderRadius: '4px',
            color: theme === 'light' ? '#1e293b' : '#f1f5f9',
            fontSize: '12px',
            fontFamily: 'monospace',
            resize: 'vertical',
            outline: 'none'
        },
        toolbar: {
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap'
        },
        toolbarButton: {
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '6px 10px',
            background: theme === 'light' ? '#ffffff' : '#1e293b',
            border: `1px solid ${theme === 'light' ? '#e2e8f0' : '#334155'}`,
            borderRadius: '4px',
            color: theme === 'light' ? '#475569' : '#cbd5e1',
            fontSize: '11px',
            cursor: 'pointer',
            transition: 'all 0.15s'
        },
        validationPanel: {
            padding: '10px 12px',
            borderRadius: '4px',
            fontSize: '11px',
            display: 'flex',
            alignItems: 'start',
            gap: '8px'
        },
        previewPanel: {
            padding: '10px 12px',
            background: theme === 'light' ? '#f8fafc' : '#0f172a',
            borderRadius: '4px',
            fontSize: '11px'
        },
        paletteOverlay: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            pointerEvents: 'none'
        },
        functionPalette: {
            position: 'fixed',
            background: theme === 'light' ? '#ffffff' : '#1e293b',
            border: `1px solid ${theme === 'light' ? '#e2e8f0' : '#334155'}`,
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: 10000,
            maxWidth: '400px',
            maxHeight: '500px',
            overflowY: 'auto',
            padding: '8px',
            pointerEvents: 'auto'
        },
        categoryTitle: {
            fontSize: '10px',
            fontWeight: '700',
            color: theme === 'light' ? '#64748b' : '#94a3b8',
            textTransform: 'uppercase',
            marginTop: '12px',
            marginBottom: '6px',
            letterSpacing: '0.5px'
        },
        functionItem: {
            padding: '8px',
            borderRadius: '4px',
            cursor: 'pointer',
            transition: 'background 0.1s',
            marginBottom: '2px'
        }
    };

    const functionCategories = getFunctionCategories();

    return (
        <div style={styles.container}>
            {/* Formula Textarea */}
            <div style={styles.inputSection}>
                <textarea
                    ref={textareaRef}
                    value={formula}
                    onChange={(e) => onFormulaChange(e.target.value)}
                    placeholder="e.g. [Volume] * ROUND([Cost], 2)"
                    style={styles.textarea}
                />

                {/* Toolbar */}
                <div style={styles.toolbar}>
                    <button
                        onClick={handleOpenPropertyPicker}
                        style={styles.toolbarButton}
                        onMouseEnter={(e) => e.currentTarget.style.background = theme === 'light' ? '#f1f5f9' : '#334155'}
                        onMouseLeave={(e) => e.currentTarget.style.background = theme === 'light' ? '#ffffff' : '#1e293b'}
                    >
                        <Plus size={12} /> Property
                    </button>
                    <button
                        onClick={() => {
                            const rect = textareaRef.current?.getBoundingClientRect();
                            if (rect) {
                                setPickerPosition({ top: rect.bottom + 5, left: rect.left });
                                setShowFunctionPalette(!showFunctionPalette);
                            }
                        }}
                        style={styles.toolbarButton}
                        onMouseEnter={(e) => e.currentTarget.style.background = theme === 'light' ? '#f1f5f9' : '#334155'}
                        onMouseLeave={(e) => e.currentTarget.style.background = theme === 'light' ? '#ffffff' : '#1e293b'}
                    >
                        <Plus size={12} /> Function
                    </button>
                    <button
                        onClick={handleTestFormula}
                        style={styles.toolbarButton}
                        onMouseEnter={(e) => e.currentTarget.style.background = theme === 'light' ? '#f1f5f9' : '#334155'}
                        onMouseLeave={(e) => e.currentTarget.style.background = theme === 'light' ? '#ffffff' : '#1e293b'}
                        disabled={!formula || !formula.trim()}
                    >
                        Test Formula
                    </button>
                </div>
            </div>

            {/* Validation Panel */}
            {validationResult && (
                <div
                    style={{
                        ...styles.validationPanel,
                        background: validationResult.isValid
                            ? 'rgba(16, 185, 129, 0.1)'
                            : 'rgba(239, 68, 68, 0.1)',
                        border: `1px solid ${validationResult.isValid ? '#10b981' : '#ef4444'}`
                    }}
                >
                    {validationResult.isValid ? (
                        <>
                            <CheckCircle2 size={14} color="#10b981" />
                            <span style={{ color: '#10b981' }}>Valid formula</span>
                        </>
                    ) : (
                        <>
                            <XCircle size={14} color="#ef4444" />
                            <div style={{ flex: 1 }}>
                                <div style={{ color: '#ef4444', fontWeight: '600', marginBottom: '4px' }}>
                                    Formula has errors:
                                </div>
                                {validationResult.errors.slice(0, 3).map((err, idx) => (
                                    <div key={idx} style={{ color: '#ef4444', marginTop: '2px' }}>
                                        • {err.message}
                                    </div>
                                ))}
                                {validationResult.errors.length > 3 && (
                                    <div style={{ color: '#ef4444', marginTop: '2px', fontStyle: 'italic' }}>
                                        ... and {validationResult.errors.length - 3} more errors
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Warnings */}
            {validationResult?.warnings && validationResult.warnings.length > 0 && (
                <div
                    style={{
                        ...styles.validationPanel,
                        background: 'rgba(245, 158, 11, 0.1)',
                        border: '1px solid #f59e0b'
                    }}
                >
                    <AlertTriangle size={14} color="#f59e0b" />
                    <div style={{ flex: 1 }}>
                        {validationResult.warnings.map((warn, idx) => (
                            <div key={idx} style={{ color: '#f59e0b' }}>
                                • {warn.message}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Preview Panel - Only show when user clicks Test */}
            {showPreview && validationResult?.preview && validationResult.preview.length > 0 && (
                <div style={styles.previewPanel}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <div style={{ fontWeight: '600', color: theme === 'light' ? '#475569' : '#cbd5e1' }}>
                            Preview (first {validationResult.preview.length} rows):
                        </div>
                        <button
                            onClick={() => setShowPreview(false)}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: theme === 'light' ? '#64748b' : '#94a3b8',
                                fontSize: '10px'
                            }}
                        >
                            ✕
                        </button>
                    </div>
                    {validationResult.preview.map((prev, idx) => (
                        <div key={idx} style={{ color: theme === 'light' ? '#64748b' : '#94a3b8', fontFamily: 'monospace' }}>
                            Row {prev.row}: {typeof prev.result === 'number' ? prev.result.toFixed(2) : String(prev.result)}
                        </div>
                    ))}
                </div>
            )}

            {/* Property Autocomplete */}
            {showPropertyPicker && (
                <PropertyAutocomplete
                    availableProperties={availableProperties}
                    onPropertySelect={handlePropertySelect}
                    position={pickerPosition}
                    isOpen={showPropertyPicker}
                    onClose={() => setShowPropertyPicker(false)}
                    mode="standalone"
                />
            )}

            {/* Function Palette */}
            {showFunctionPalette && createPortal(
                <>
                    <div style={styles.paletteOverlay} onClick={() => setShowFunctionPalette(false)} />
                    <div
                        style={{
                            ...styles.functionPalette,
                            top: Math.min(pickerPosition.top, window.innerHeight - 520),
                            left: Math.min(pickerPosition.left, window.innerWidth - 420)
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <h4 style={{ margin: 0, fontSize: '12px', color: theme === 'light' ? '#1e293b' : '#f1f5f9' }}>
                                Functions
                            </h4>
                            <button
                                onClick={() => setShowFunctionPalette(false)}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: theme === 'light' ? '#64748b' : '#94a3b8' }}
                            >
                                ✕
                            </button>
                        </div>

                    {Object.keys(functionCategories).map(category => (
                        <div key={category}>
                            <div style={styles.categoryTitle}>{category}</div>
                            {functionCategories[category].map(funcName => {
                                const meta = FUNCTION_METADATA[funcName];
                                return (
                                    <div
                                        key={funcName}
                                        style={styles.functionItem}
                                        onClick={() => {
                                            handleFunctionSelect(funcName);
                                            setShowFunctionPalette(false);
                                        }}
                                        onMouseEnter={(e) => e.currentTarget.style.background = theme === 'light' ? '#f1f5f9' : '#334155'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                    >
                                        <div style={{ fontWeight: '600', fontSize: '11px', color: theme === 'light' ? '#1e293b' : '#f1f5f9', fontFamily: 'monospace' }}>
                                            {meta.syntax}
                                        </div>
                                        <div style={{ fontSize: '10px', color: theme === 'light' ? '#64748b' : '#94a3b8', marginTop: '2px' }}>
                                            {meta.description}
                                        </div>
                                        {meta.example && (
                                            <div style={{ fontSize: '10px', color: theme === 'light' ? '#3b82f6' : '#60a5fa', fontFamily: 'monospace', marginTop: '2px' }}>
                                                Example: {meta.example}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                    </div>
                </>,
                document.body
            )}
        </div>
    );
};

export default FormulaBuilder;
