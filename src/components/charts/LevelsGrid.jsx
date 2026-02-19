import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Layers, Maximize2, Search } from 'lucide-react';
import analyticsService from '../../services/analyticsService';
import { useTheme } from '../../context/ThemeContext';

const LevelsGrid = ({ config = {}, viewer, onDataClick, scopedDbIds, masterData }) => {
    const { theme } = useTheme();
    const { title = 'Levels', attribute = 'Level' } = config;
    const [levels, setLevels] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (viewer || (masterData && masterData.length > 0)) {
            loadLevels();
        }
    }, [viewer, attribute, masterData, scopedDbIds]);

    const loadLevels = async () => {
        setLoading(true);
        try {
            let agg;
            if (masterData && masterData.length > 0) {
                const res = analyticsService.aggregateFromMasterData(masterData, attribute, [], 'AND', null, scopedDbIds);
                agg = res.data;
            } else if (viewer) {
                const res = await analyticsService.aggregateByProperty(viewer, attribute, [], 'AND', null, scopedDbIds);
                agg = res.data;
            }

            if (agg) {
                const formatted = Object.entries(agg).map(([name, data]) => {
                    const dbIds = typeof data === 'object' ? data.dbIds : [];
                    const count = typeof data === 'object' ? data.count : data;

                    // Attempt to extract elevation if available in masterData
                    let elevation = null;
                    if (masterData && masterData.length > 0) {
                        const sample = masterData.find(row => row[attribute] === name);
                        if (sample) {
                            elevation = sample['Elevation'] || sample['Base Offset'] || null;
                        }
                    }

                    return { name, count, dbIds, elevation };
                }).sort((a, b) => {
                    // Try to sort by elevation or numeric part of name
                    const valA = parseFloat(a.elevation) || parseFloat(a.name.replace(/[^\d.-]/g, '')) || 0;
                    const valB = parseFloat(b.elevation) || parseFloat(b.name.replace(/[^\d.-]/g, '')) || 0;
                    return valB - valA;
                });
                setLevels(formatted);
            }
        } catch (err) {
            console.error('Failed to load levels:', err);
        } finally {
            setLoading(false);
        }
    };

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
                <h3 style={{ fontSize: '13px', fontWeight: '600', color: 'var(--color-text-base)', margin: 0 }}>
                    {title}
                </h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Search className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                    <Maximize2 className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1px', className: 'no-scrollbar' }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))',
                    gap: '1px',
                    background: 'var(--color-border)'
                }}>
                    {levels.map((level) => (
                        <motion.div
                            key={level.name}
                            whileHover={{ background: 'var(--color-hover)' }}
                            onClick={() => onDataClick(level.dbIds)}
                            style={{
                                background: 'var(--color-bg-elevated)',
                                padding: '16px 12px',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                textAlign: 'center',
                                transition: 'background-color 0.2s'
                            }}
                        >
                            <div style={{ fontWeight: '800', fontSize: '14px', color: 'var(--color-text-base)', marginBottom: '4px' }}>
                                {level.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--color-text-subdued)', fontWeight: '500' }}>
                                {level.count} elements
                            </div>
                            {level.elevation && (
                                <div style={{ fontSize: '10px', color: 'var(--color-text-subdued)', opacity: 0.6, marginTop: '2px' }}>
                                    {level.elevation}
                                </div>
                            )}
                        </motion.div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default LevelsGrid;
