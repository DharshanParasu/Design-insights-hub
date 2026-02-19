import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import analyticsService from '../../services/analyticsService';
import { useTheme } from '../../context/ThemeContext';
import { Maximize2, Info, Eye, Download } from 'lucide-react';

const DataTable = ({ config = {}, viewer, onDataClick, masterData, joinedData, timelineDate, globalSync, scopedDbIds }) => {
    const { title = 'Data Table', data: customData, attribute, attributes = [], filters, logicalOperator } = config;
    const [tableData, setTableData] = useState(null);
    const [loading, setLoading] = useState(false);

    // Backward compatibility for 'attribute' prop
    const targetAttributes = attributes.length > 0 ? attributes : (attribute ? [attribute] : []);

    useEffect(() => {
        if (viewer && targetAttributes.length > 0) {
            loadModelData();
        }
    }, [viewer, JSON.stringify(targetAttributes), JSON.stringify(filters), logicalOperator, masterData, joinedData, timelineDate, globalSync, config.timelineDateAttribute, JSON.stringify(scopedDbIds)]);

    const loadModelData = async () => {
        setLoading(true);
        try {
            let data;
            let agg;

            if (masterData && masterData.length > 0) {
                // FAST PATH: Sync Table generation
                console.log('[DataTable] Using Master Data');
                let targetData = masterData;

                // --- TIMELINE SYNC FILTER ---
                if (globalSync && timelineDate) {
                    const dateAttr = config.timelineDateAttribute || 'Start Date'; // Fallback
                    targetData = masterData.filter(row => {
                        const val = row[dateAttr];
                        if (!val) return false;
                        const rowDate = new Date(val);
                        return !isNaN(rowDate.getTime()) && rowDate <= timelineDate;
                    });
                }

                // --- GLOBAL SYNC (CROSS-FILTER) ---
                if (globalSync && scopedDbIds && scopedDbIds.length > 0) {
                    const scopeSet = new Set(scopedDbIds);
                    targetData = targetData.filter(row => scopeSet.has(row.dbId));
                }

                data = analyticsService.getTableDataFromMaster(targetData, targetAttributes, filters, logicalOperator);
                // We need agg for total count calculation
                // For now, reconstruct 'agg' or simplify total calc
                const tempAgg = {};
                data.forEach(d => {
                    const key = JSON.stringify(targetAttributes.map(a => d[a]));
                    if (!tempAgg[key]) tempAgg[key] = d.dbIds;
                });
                agg = tempAgg;

            } else {
                // SLOW PATH: Async
                console.log('[DataTable] Using Viewer Query (Legacy)');
                agg = await analyticsService.aggregateByMultipleProperties(viewer, targetAttributes, filters, logicalOperator, null, joinedData);
                data = analyticsService.getTableData(agg, targetAttributes);
            }

            const totalInView = Object.values(agg).reduce((sum, ids) => sum + ids.length, 0);

            setTableData({
                headers: [...targetAttributes, 'Count', '%'],
                rows: data.map(item => [
                    ...targetAttributes.map(attr => item[attr]),
                    item.count,
                    `${((item.count / (totalInView || 1)) * 100).toFixed(1)}%`,
                    item.dbIds // Hidden for click
                ])
            });
        } catch (err) {
            console.error('Failed to load table data:', err);
            setTableData(null);
        } finally {
            setLoading(false);
        }
    };

    const data = tableData || customData || {
        headers: ['Component', 'Quantity', 'Material', 'Cost', 'Status'],
        rows: [
            ['Columns', '24', 'Concrete', '$45,000', '✅ Complete'],
            ['Beams', '48', 'Steel', '$68,000', '✅ Complete'],
            ['Walls', '156', 'Brick', '$32,000', '🔄 In Progress'],
            ['Windows', '84', 'Glass', '$28,000', '⏳ Pending'],
            ['Doors', '36', 'Wood', '$15,000', '⏳ Pending']
        ]
    };

    const handleRowClick = (dbIds) => {
        if (dbIds && onDataClick) {
            console.log(`[DataTable] Row clicked, mapping to ${dbIds?.length || 0} elements`);
            onDataClick(dbIds);
        }
    };

    const { theme } = useTheme();

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--color-bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                overflow: 'hidden'
            }}
        >
            <div style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: theme === 'light' ? '#fff' : 'rgba(255,255,255,0.02)'
            }}>
                <h3 style={{ fontSize: '13px', fontWeight: '600', color: 'var(--color-text-base)', margin: 0 }}>
                    {title} {attribute && `(${attribute})`}
                </h3>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {loading && <div className="spinner-xs"></div>}
                    <Download className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                    <Eye className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                    <Maximize2 className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                </div>
            </div>

            <div style={{ flex: 1, overflow: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: 'var(--color-bg-base)', borderBottom: '1px solid var(--color-border)', position: 'sticky', top: 0, zIndex: 1 }}>
                            {data.headers.map((header, index) => (
                                <th key={index} style={{ padding: '10px 16px', textAlign: 'left', fontSize: '11px', fontWeight: '700', color: 'var(--color-text-subdued)', textTransform: 'none' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        {header}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {data.rows.map((row, rowIndex) => (
                            <tr
                                key={rowIndex}
                                onClick={() => handleRowClick(row[row.length - 1])}
                                style={{
                                    borderBottom: '1px solid var(--color-border-subtle)',
                                    cursor: onDataClick ? 'pointer' : 'default',
                                    transition: 'background 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--color-hover)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                            >
                                {row.slice(0, data.headers.length).map((cell, cellIndex) => {
                                    let content = cell;
                                    if (cell instanceof Date) {
                                        content = cell.toLocaleDateString();
                                    } else {
                                        const isNumeric = !isNaN(parseFloat(cell)) && isFinite(cell);
                                        if (isNumeric && data.headers[cellIndex] !== 'Count' && !String(cell).includes('%')) {
                                            content = analyticsService.formatValue(cell, {
                                                exact: config.exact !== undefined ? config.exact : true,
                                                decimals: 2
                                            });
                                        }
                                    }

                                    return (
                                        <td key={cellIndex} style={{ padding: '8px 16px', fontSize: '12px', color: cellIndex === 0 ? 'var(--color-text-base)' : 'var(--color-text-subdued)', whiteSpace: 'nowrap', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {content}
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </motion.div>
    );
};

export default DataTable;
