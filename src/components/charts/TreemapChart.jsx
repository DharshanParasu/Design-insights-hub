import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import analyticsService from '../../services/analyticsService';
import { useTheme } from '../../context/ThemeContext';
import { Maximize2, Info, Database } from 'lucide-react';

const TreemapChart = ({ config = {}, viewer, onDataClick, scopedDbIds, masterData, timelineDate, globalSync }) => {
    const { theme } = useTheme();
    const { title = 'Treemap', attribute, filters, logicalOperator } = config;
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (viewer && attribute) {
            loadModelData();
        }
    }, [viewer, attribute, JSON.stringify(filters), logicalOperator, scopedDbIds, masterData, timelineDate, globalSync]);

    const loadModelData = async () => {
        setLoading(true);
        try {
            let res;
            if (masterData && masterData.length > 0) {
                res = analyticsService.aggregateFromMasterData(masterData, attribute, filters, logicalOperator, null, scopedDbIds);
            } else {
                res = await analyticsService.aggregateByProperty(viewer, attribute, filters, logicalOperator, null, scopedDbIds);
            }

            const agg = res.data;
            const formatted = Object.entries(agg).map(([name, value]) => ({
                name,
                value: typeof value === 'object' ? value.count || 0 : value,
                dbIds: typeof value === 'object' ? value.dbIds : []
            })).sort((a, b) => b.value - a.value);

            setData(formatted);
        } catch (err) {
            console.error('Failed to load treemap data:', err);
        } finally {
            setLoading(false);
        }
    };

    const colors = [
        '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
        '#ec4899', '#06b6d4', '#475569', '#14b8a6', '#f97316'
    ];

    return (
        <div style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            background: 'var(--color-bg-elevated)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--color-border)',
            overflow: 'hidden'
        }}>
            <div style={{
                padding: '12px 16px',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: theme === 'light' ? '#fff' : 'rgba(255,255,255,0.02)'
            }}>
                <h3 style={{
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'var(--color-text-base)',
                    margin: 0
                }}>
                    {title}
                </h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Database className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                    <Maximize2 className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                </div>
            </div>

            <div style={{ flex: 1, padding: '16px', position: 'relative', overflow: 'hidden' }}>
                <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    height: '100%',
                    width: '100%',
                    gap: '2px'
                }}>
                    {data.length > 0 ? data.slice(0, 15).map((item, i) => {
                        const total = data.reduce((acc, curr) => acc + curr.value, 0);
                        const weight = (item.value / total) * 100;

                        return (
                            <motion.div
                                key={item.name}
                                whileHover={{ opacity: 0.8 }}
                                onClick={() => onDataClick(item.dbIds)}
                                style={{
                                    flex: `1 1 ${weight}%`,
                                    minWidth: '60px',
                                    height: weight > 15 ? '40%' : '20%',
                                    background: colors[i % colors.length],
                                    padding: '8px',
                                    color: 'white',
                                    fontSize: '10px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'flex-end',
                                    borderRadius: '2px'
                                }}
                            >
                                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {item.name}
                                </div>
                            </motion.div>
                        );
                    }) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', color: 'var(--color-text-subdued)', fontSize: '12px' }}>
                            {loading ? 'Crunching data...' : 'No data available'}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default TreemapChart;
