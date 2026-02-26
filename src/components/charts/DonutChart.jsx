import { useState, useEffect, useRef } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { motion } from 'framer-motion';
import analyticsService from '../../services/analyticsService';
import { useTheme } from '../../context/ThemeContext';
import { Maximize2, Info, Eye, Palette } from 'lucide-react';

ChartJS.register(ArcElement, Tooltip, Legend);

// Custom Chart.js plugin: renders a label in the donut center hole
const centerTextPlugin = {
    id: 'centerText',
    afterDraw(chart) {
        const { ctx, chartArea } = chart;
        if (!chart.config.options?.plugins?.centerText?.display) return;

        const centerX = (chartArea.left + chartArea.right) / 2;
        const centerY = (chartArea.top + chartArea.bottom) / 2;
        const { value, label, color } = chart.config.options.plugins.centerText;

        ctx.save();

        // Main value
        ctx.font = 'bold 22px Inter, sans-serif';
        ctx.fillStyle = color || '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(value, centerX, centerY - 8);

        // Sub-label
        if (label) {
            ctx.font = '10px Inter, sans-serif';
            ctx.fillStyle = color || '#aaaaaa';
            ctx.globalAlpha = 0.7;
            ctx.fillText(label, centerX, centerY + 14);
        }

        ctx.restore();
    }
};

ChartJS.register(centerTextPlugin);

const DonutChart = ({ config = {}, viewer, onDataClick, onThematicColorChange, scopedDbIds, joinedData, masterData, timelineDate, globalSync }) => {
    const { theme } = useTheme();
    const chartRef = useRef();
    const {
        title = 'Donut Chart',
        data: customData,
        attribute,
        filters,
        logicalOperator,
        innerRadius = 60,  // % — extra prop: controls hole size
        centerLabel = 'Total Count', // extra prop: label below center value
    } = config;

    const chartColors = {
        ticks: theme === 'light' ? '#475569' : '#b3b3b3',
        tooltipBg: theme === 'light' ? '#ffffff' : '#181818',
        tooltipText: theme === 'light' ? '#0f172a' : '#ffffff',
        tooltipBorder: theme === 'light' ? '#cbd5e1' : '#282828',
        centerText: theme === 'light' ? '#1e293b' : '#ffffff',
    };

    const [chartData, setChartData] = useState(null);
    const [aggregation, setAggregation] = useState(null);
    const [loading, setLoading] = useState(false);
    const [isColorSyncActive, setIsColorSyncActive] = useState(config.applyColorsToModel || false);
    const [totalCount, setTotalCount] = useState(0);

    useEffect(() => {
        setIsColorSyncActive(config.applyColorsToModel || false);
    }, [config.applyColorsToModel]);

    useEffect(() => {
        if (viewer && attribute) {
            loadModelData();
        }
    }, [viewer, attribute, JSON.stringify(filters), logicalOperator, config.aggregationType, config.sumAttribute, scopedDbIds, joinedData, masterData, timelineDate, globalSync, config.timelineDateAttribute]);

    const loadModelData = async () => {
        setLoading(true);
        try {
            const aggType = config.aggregationType || 'count';
            const sumAttr = aggType === 'sum' ? (config.sumAttribute || null) : null;

            let res;

            if (masterData && masterData.length > 0) {
                let targetData = masterData;
                if (globalSync && timelineDate) {
                    const dateAttr = config.timelineDateAttribute || 'Start Date';
                    targetData = masterData.filter(row => {
                        const val = row[dateAttr];
                        if (!val) return false;
                        const rowDate = new Date(val);
                        return !isNaN(rowDate.getTime()) && rowDate <= timelineDate;
                    });
                }
                res = analyticsService.aggregateFromMasterData(targetData, attribute, filters, logicalOperator, sumAttr, scopedDbIds);
            } else {
                res = await analyticsService.aggregateByProperty(viewer, attribute, filters, logicalOperator, sumAttr, scopedDbIds, joinedData);
            }

            const agg = res.data;
            const detectedUnit = res.unit;

            setAggregation(agg);
            const data = analyticsService.getChartData(agg, attribute, 'Total', 'pie', aggType);

            if (data.datasets?.[0]) {
                data.datasets[0].unit = detectedUnit || config.unit || '';
            }

            // Sum up total for center label
            const total = data.datasets?.[0]?.data?.reduce((s, v) => s + v, 0) || 0;
            setTotalCount(total);
            setChartData(data);
        } catch (err) {
            console.error('Failed to load donut chart data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (chartData && aggregation && onThematicColorChange) {
            if (isColorSyncActive) {
                onThematicColorChange(aggregation, chartData.datasets[0].backgroundColor);
            } else {
                onThematicColorChange(aggregation, null, true);
            }
        }
    }, [chartData, aggregation, isColorSyncActive]);

    const data = chartData || customData || {
        labels: ['Residential', 'Commercial', 'Office', 'Retail', 'Other'],
        datasets: [{
            label: 'Types',
            data: [30, 25, 20, 15, 10],
            backgroundColor: ['#1db954', '#2e77d0', '#8b5cf6', '#ec4899', '#f59e0b'],
            borderWidth: 0,
            hoverOffset: 6,
        }]
    };

    // Apply cutout (inner radius) to dataset
    const cutout = `${innerRadius}%`;

    const displayTotal = chartData
        ? analyticsService.formatValue(totalCount, { exact: config.exact !== undefined ? config.exact : false, decimals: 0 })
        : '—';

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        cutout,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    color: chartColors.ticks,
                    padding: 16,
                    font: { size: 11, family: 'Inter' },
                    boxWidth: 8,
                    boxHeight: 8,
                }
            },
            tooltip: {
                backgroundColor: chartColors.tooltipBg,
                padding: 12,
                titleColor: chartColors.tooltipText,
                bodyColor: chartColors.tooltipText,
                borderColor: chartColors.tooltipBorder,
                borderWidth: 1,
                cornerRadius: 8,
                callbacks: {
                    label: (context) => {
                        const val = context.raw;
                        const unit = context.dataset.unit || '';
                        return `${context.label}: ${analyticsService.formatValue(val, {
                            exact: config.exact !== undefined ? config.exact : true,
                            decimals: 2,
                            unit
                        })}`;
                    }
                }
            },
            // center text plugin config
            centerText: {
                display: true,
                value: displayTotal,
                label: centerLabel,
                color: chartColors.centerText,
            },
        },
        onClick: (event, elements) => {
            if (elements.length > 0 && aggregation && onDataClick) {
                const index = elements[0].index;
                const label = data.labels[index];
                const dbIds = aggregation[label].dbIds || aggregation[label];
                const color = config.applyColorsToModel ? data.datasets[0].backgroundColor[index] : null;
                onDataClick(dbIds, color);
            }
        }
    };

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
            {/* Header */}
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

                    {onThematicColorChange && (
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: isColorSyncActive ? 'var(--color-primary-alpha)' : 'transparent',
                                borderRadius: '4px',
                                padding: '2px 4px',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                border: isColorSyncActive ? '1px solid var(--color-primary)' : '1px solid transparent'
                            }}
                            onClick={() => setIsColorSyncActive(!isColorSyncActive)}
                            title={isColorSyncActive ? "Disable color sync to model" : "Sync colors to model"}
                        >
                            <Palette
                                className="w-3.5 h-3.5"
                                style={{ color: isColorSyncActive ? 'var(--color-primary)' : 'var(--color-text-subdued)' }}
                            />
                        </div>
                    )}
                    <Eye className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                    <Info className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                    <Maximize2 className="w-3.5 h-3.5" style={{ color: 'var(--color-text-subdued)', opacity: 0.6 }} />
                </div>
            </div>

            {/* Chart */}
            <div style={{ flex: 1, minHeight: 0, position: 'relative', padding: '16px' }}>
                <Doughnut ref={chartRef} data={data} options={options} />
            </div>
        </motion.div>
    );
};

export default DonutChart;
