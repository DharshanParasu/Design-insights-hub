import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '../../context/ThemeContext';

/**
 * PropertyAutocomplete Component
 *
 * Searchable autocomplete dropdown for selecting properties to insert into formulas.
 * Features fuzzy search, category grouping, and keyboard navigation.
 */
const PropertyAutocomplete = ({
    availableProperties = [],
    onPropertySelect,
    position = { top: 0, left: 0 },
    isOpen = false,
    onClose,
    mode = 'standalone' // 'standalone' or 'inline'
}) => {
    const { theme } = useTheme();
    const [search, setSearch] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const containerRef = useRef(null);
    const inputRef = useRef(null);

    // Filter properties based on search
    const filteredProperties = search
        ? availableProperties.filter(prop =>
            prop.toLowerCase().includes(search.toLowerCase())
        )
        : availableProperties;

    // Categorize properties (simple heuristic)
    const categorizedProperties = {
        'Model Properties': [],
        'External Data': [],
        'Calculated': []
    };

    filteredProperties.forEach(prop => {
        // Simple categorization - can be enhanced with metadata
        if (prop.includes('Calc') || prop.includes('Custom')) {
            categorizedProperties['Calculated'].push(prop);
        } else if (prop.includes('Volume') || prop.includes('Area') || prop.includes('Category')) {
            categorizedProperties['Model Properties'].push(prop);
        } else {
            categorizedProperties['External Data'].push(prop);
        }
    });

    // Flatten for keyboard navigation
    const flatProperties = filteredProperties;

    // Close on click outside
    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                onClose();
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen, onClose]);

    // Focus input when opened
    useEffect(() => {
        if (isOpen && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen]);

    // Reset selected index when search changes
    useEffect(() => {
        setSelectedIndex(0);
    }, [search]);

    // Keyboard navigation
    const handleKeyDown = (e) => {
        if (!isOpen || flatProperties.length === 0) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setSelectedIndex(prev =>
                    prev < flatProperties.length - 1 ? prev + 1 : prev
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setSelectedIndex(prev => prev > 0 ? prev - 1 : 0);
                break;
            case 'Enter':
                e.preventDefault();
                if (flatProperties[selectedIndex]) {
                    handleSelect(flatProperties[selectedIndex]);
                }
                break;
            case 'Escape':
                e.preventDefault();
                onClose();
                break;
            default:
                break;
        }
    };

    const handleSelect = (property) => {
        onPropertySelect(property);
        setSearch('');
        setSelectedIndex(0);
        onClose();
    };

    if (!isOpen) return null;

    const styles = {
        overlay: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            pointerEvents: 'none'
        },
        container: {
            position: 'fixed',
            top: Math.min(position.top, window.innerHeight - 420),
            left: Math.min(position.left, window.innerWidth - 420),
            background: theme === 'light' ? '#ffffff' : '#1e293b',
            border: `1px solid ${theme === 'light' ? '#e2e8f0' : '#334155'}`,
            borderRadius: '6px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
            zIndex: 10000,
            minWidth: '280px',
            maxWidth: '400px',
            maxHeight: '400px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            pointerEvents: 'auto'
        },
        searchInput: {
            padding: '10px 12px',
            border: 'none',
            borderBottom: `1px solid ${theme === 'light' ? '#e2e8f0' : '#334155'}`,
            background: 'transparent',
            color: theme === 'light' ? '#1e293b' : '#f1f5f9',
            fontSize: '13px',
            outline: 'none',
            fontFamily: 'inherit'
        },
        listContainer: {
            flex: 1,
            overflowY: 'auto',
            padding: '4px'
        },
        categoryHeader: {
            padding: '8px 12px',
            fontSize: '10px',
            fontWeight: '700',
            color: theme === 'light' ? '#64748b' : '#94a3b8',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            marginTop: '4px'
        },
        propertyItem: (isSelected) => ({
            padding: '8px 12px',
            cursor: 'pointer',
            borderRadius: '4px',
            fontSize: '12px',
            color: theme === 'light' ? '#1e293b' : '#f1f5f9',
            background: isSelected
                ? (theme === 'light' ? '#eff6ff' : '#1e3a8a')
                : 'transparent',
            transition: 'background 0.1s',
            fontFamily: 'monospace'
        }),
        emptyState: {
            padding: '20px',
            textAlign: 'center',
            color: theme === 'light' ? '#94a3b8' : '#64748b',
            fontSize: '12px',
            fontStyle: 'italic'
        }
    };

    return createPortal(
        <>
            <div style={styles.overlay} onClick={onClose} />
            <div ref={containerRef} style={styles.container}>
                <input
                    ref={inputRef}
                    type="text"
                    placeholder="Search properties..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyDown={handleKeyDown}
                    style={styles.searchInput}
                />

            <div style={styles.listContainer}>
                {flatProperties.length === 0 ? (
                    <div style={styles.emptyState}>
                        No properties found
                    </div>
                ) : (
                    <>
                        {Object.keys(categorizedProperties).map(category => {
                            const props = categorizedProperties[category];
                            if (props.length === 0) return null;

                            return (
                                <div key={category}>
                                    <div style={styles.categoryHeader}>
                                        {category}
                                    </div>
                                    {props.map((prop, idx) => {
                                        const flatIndex = flatProperties.indexOf(prop);
                                        return (
                                            <div
                                                key={prop}
                                                style={styles.propertyItem(flatIndex === selectedIndex)}
                                                onClick={() => handleSelect(prop)}
                                                onMouseEnter={() => setSelectedIndex(flatIndex)}
                                            >
                                                [{prop}]
                                            </div>
                                        );
                                    })}
                                </div>
                            );
                        })}
                    </>
                )}
            </div>

            <div style={{
                padding: '8px 12px',
                borderTop: `1px solid ${theme === 'light' ? '#e2e8f0' : '#334155'}`,
                fontSize: '10px',
                color: theme === 'light' ? '#64748b' : '#94a3b8'
            }}>
                ↑↓ Navigate • Enter Select • Esc Close
            </div>
            </div>
        </>,
        document.body
    );
};

export default PropertyAutocomplete;
