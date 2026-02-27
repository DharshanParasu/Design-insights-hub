import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, ChevronRight, Loader2, Box, Hash, LayoutList, X, AlertCircle } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import iTwinService from '../../services/iTwinService';

/**
 * iTwinBrowser — lets the user pick an iModel either by:
 *   1. Browse Mode   — lists iTwin projects → lists iModels → click to select
 *   2. Manual Entry  — paste iTwin ID + iModel ID directly
 * 
 * Props:
 *   onModelSelect({ iTwinId, iModelId, name }) — called when a model is chosen
 *   onClose — called when the browser is dismissed
 */
const iTwinBrowser = ({ onModelSelect, onClose }) => {
    const { theme } = useTheme();
    const accent = theme === 'light' ? '#3F32F1' : '#ccf655';
    const accentLight = theme === 'light' ? 'rgba(63,50,241,0.08)' : 'rgba(204,246,85,0.08)';

    const [activeTab, setActiveTab] = useState('browse'); // 'browse' | 'manual'

    // ── Browse state ──
    const [iTwins, setITwins] = useState([]);
    const [iModels, setIModels] = useState([]);
    const [selectedITwin, setSelectedITwin] = useState(null);
    const [loadingITwins, setLoadingITwins] = useState(false);
    const [loadingIModels, setLoadingIModels] = useState(false);
    const [browseError, setBrowseError] = useState(null);
    const [search, setSearch] = useState('');

    // ── Manual entry state ──
    const [manualITwinId, setManualITwinId] = useState('');
    const [manualIModelId, setManualIModelId] = useState('');
    const [manualName, setManualName] = useState('');
    const [manualError, setManualError] = useState(null);

    // Load iTwins on mount
    useEffect(() => {
        if (activeTab === 'browse') {
            fetchITwins();
        }
    }, [activeTab]);

    const fetchITwins = async () => {
        setLoadingITwins(true);
        setBrowseError(null);
        try {
            const data = await iTwinService.getITwins();
            setITwins(data);
        } catch (err) {
            setBrowseError(err.message || 'Failed to load iTwin projects. Check your token.');
        } finally {
            setLoadingITwins(false);
        }
    };

    const handleSelectITwin = async (iTwin) => {
        setSelectedITwin(iTwin);
        setIModels([]);
        setLoadingIModels(true);
        setBrowseError(null);
        try {
            const data = await iTwinService.getIModels(iTwin.id);
            setIModels(data);
        } catch (err) {
            setBrowseError(err.message || 'Failed to load iModels.');
        } finally {
            setLoadingIModels(false);
        }
    };

    const handleSelectIModel = (iModel) => {
        onModelSelect({
            iTwinId: selectedITwin.id,
            iModelId: iModel.id,
            name: iModel.displayName || iModel.name || 'Unnamed iModel',
        });
    };

    const handleManualLoad = () => {
        if (!manualITwinId.trim()) {
            setManualError('Please enter an iTwin ID.');
            return;
        }
        if (!manualIModelId.trim()) {
            setManualError('Please enter an iModel ID.');
            return;
        }
        setManualError(null);
        onModelSelect({
            iTwinId: manualITwinId.trim(),
            iModelId: manualIModelId.trim(),
            name: manualName.trim() || `iModel ${manualIModelId.trim().slice(0, 8)}`,
        });
    };

    const filteredITwins = iTwins.filter(t =>
        !search || t.displayName?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            style={{
                position: 'absolute',
                inset: 0,
                zIndex: 50,
                background: 'var(--color-bg-elevated)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--color-border)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
            }}
        >
            {/* Header */}
            <div style={{
                padding: '14px 18px',
                borderBottom: '1px solid var(--color-border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: theme === 'light' ? '#fff' : 'rgba(255,255,255,0.02)',
                flexShrink: 0,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Box style={{ width: 16, height: 16, color: accent }} />
                    <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--color-text-base)' }}>
                        Select iModel
                    </span>
                </div>
                {onClose && (
                    <button
                        onClick={onClose}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-subdued)', padding: 4 }}
                    >
                        <X style={{ width: 16, height: 16 }} />
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={{
                display: 'flex',
                gap: 0,
                padding: '8px 16px 0',
                borderBottom: '1px solid var(--color-border)',
                flexShrink: 0,
            }}>
                {[
                    { id: 'browse', label: 'Browse', icon: <LayoutList style={{ width: 12, height: 12 }} /> },
                    { id: 'manual', label: 'Enter IDs', icon: <Hash style={{ width: 12, height: 12 }} /> },
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 5,
                            padding: '6px 14px',
                            fontSize: 12, fontWeight: 600,
                            border: 'none', borderBottom: activeTab === tab.id ? `2px solid ${accent}` : '2px solid transparent',
                            background: 'none',
                            color: activeTab === tab.id ? accent : 'var(--color-text-subdued)',
                            cursor: 'pointer',
                            marginBottom: -1,
                            transition: 'color 0.15s',
                        }}
                    >
                        {tab.icon} {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
                <AnimatePresence mode="wait">
                    {activeTab === 'browse' ? (
                        <motion.div
                            key="browse"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{ padding: 16 }}
                        >
                            {/* Search */}
                            <div style={{ position: 'relative', marginBottom: 12 }}>
                                <Search style={{
                                    position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
                                    width: 14, height: 14, color: 'var(--color-text-subdued)',
                                }} />
                                <input
                                    type="text"
                                    placeholder="Search projects…"
                                    value={search}
                                    onChange={e => setSearch(e.target.value)}
                                    style={inputStyle}
                                />
                            </div>

                            {browseError && (
                                <div style={{
                                    display: 'flex', alignItems: 'center', gap: 6,
                                    padding: '8px 12px', borderRadius: 8,
                                    background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                                    color: '#ef4444', fontSize: 12, marginBottom: 12,
                                }}>
                                    <AlertCircle style={{ width: 13, height: 13, flexShrink: 0 }} />
                                    {browseError}
                                </div>
                            )}

                            {/* iTwins list */}
                            {!selectedITwin ? (
                                <>
                                    <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--color-text-subdued)', letterSpacing: '0.08em', marginBottom: 8 }}>
                                        ITWIN PROJECTS
                                    </div>
                                    {loadingITwins ? (
                                        <Spinner />
                                    ) : filteredITwins.length === 0 ? (
                                        <EmptyState message={iTwins.length === 0 ? 'No iTwin projects found.' : 'No matches.'} />
                                    ) : (
                                        filteredITwins.map(iTwin => (
                                            <ItemRow
                                                key={iTwin.id}
                                                label={iTwin.displayName || iTwin.name || iTwin.id}
                                                subtitle={iTwin.id}
                                                accent={accent}
                                                accentLight={accentLight}
                                                icon={<Box style={{ width: 14, height: 14 }} />}
                                                onClick={() => handleSelectITwin(iTwin)}
                                                showArrow
                                            />
                                        ))
                                    )}
                                </>
                            ) : (
                                <>
                                    <button
                                        onClick={() => { setSelectedITwin(null); setIModels([]); }}
                                        style={{
                                            display: 'flex', alignItems: 'center', gap: 5,
                                            background: 'none', border: 'none', cursor: 'pointer',
                                            color: accent, fontSize: 12, fontWeight: 600,
                                            padding: '4px 0', marginBottom: 10,
                                        }}
                                    >
                                        ← Back to Projects
                                    </button>
                                    <div style={{ fontSize: 10, fontWeight: 600, color: 'var(--color-text-subdued)', letterSpacing: '0.08em', marginBottom: 8 }}>
                                        IMODELS IN "{selectedITwin.displayName || selectedITwin.name}"
                                    </div>
                                    {loadingIModels ? (
                                        <Spinner />
                                    ) : iModels.length === 0 ? (
                                        <EmptyState message="No iModels found in this project." />
                                    ) : (
                                        iModels.map(model => (
                                            <ItemRow
                                                key={model.id}
                                                label={model.displayName || model.name || model.id}
                                                subtitle={model.id}
                                                accent={accent}
                                                accentLight={accentLight}
                                                icon={<Box style={{ width: 14, height: 14 }} />}
                                                onClick={() => handleSelectIModel(model)}
                                            />
                                        ))
                                    )}
                                </>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            key="manual"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            style={{ padding: 20 }}
                        >
                            <p style={{ fontSize: 12, color: 'var(--color-text-subdued)', marginBottom: 20, lineHeight: 1.6 }}>
                                Paste your Bentley <strong>iTwin ID</strong> and <strong>iModel ID</strong> directly.
                                Find these in the iTwin Management portal or Bentley Connect Center.
                            </p>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <Field label="iTwin ID *" id="itwin-id">
                                    <input
                                        id="itwin-id"
                                        type="text"
                                        placeholder="e.g. b52e6b8f-2c3d-4e8a-..."
                                        value={manualITwinId}
                                        onChange={e => setManualITwinId(e.target.value)}
                                        style={inputStyle}
                                    />
                                </Field>

                                <Field label="iModel ID *" id="imodel-id">
                                    <input
                                        id="imodel-id"
                                        type="text"
                                        placeholder="e.g. a5f1c2e3-7b4d-4f9c-..."
                                        value={manualIModelId}
                                        onChange={e => setManualIModelId(e.target.value)}
                                        style={inputStyle}
                                    />
                                </Field>

                                <Field label="Display Name (optional)" id="imodel-name">
                                    <input
                                        id="imodel-name"
                                        type="text"
                                        placeholder="e.g. Office Tower - Phase 1"
                                        value={manualName}
                                        onChange={e => setManualName(e.target.value)}
                                        style={inputStyle}
                                    />
                                </Field>

                                {manualError && (
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 6,
                                        padding: '7px 12px', borderRadius: 8,
                                        background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                                        color: '#ef4444', fontSize: 12,
                                    }}>
                                        <AlertCircle style={{ width: 13, height: 13 }} />
                                        {manualError}
                                    </div>
                                )}

                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleManualLoad}
                                    style={{
                                        padding: '10px 20px',
                                        borderRadius: 10,
                                        border: 'none',
                                        background: accent,
                                        color: theme === 'light' ? '#fff' : '#000',
                                        fontWeight: 700,
                                        fontSize: 13,
                                        cursor: 'pointer',
                                        marginTop: 4,
                                    }}
                                >
                                    Load iModel
                                </motion.button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
};

// ── Sub-components ───────────────────────────────────────────────────────────

const inputStyle = {
    width: '100%',
    padding: '8px 10px 8px 32px',
    borderRadius: 8,
    border: '1px solid var(--color-border)',
    background: 'var(--color-bg-highlight)',
    color: 'var(--color-text-base)',
    fontSize: 12,
    outline: 'none',
    boxSizing: 'border-box',
};

const inputStyleFull = {
    ...inputStyle,
    paddingLeft: 10,
};

function Field({ label, id, children }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <label htmlFor={id} style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-subdued)', letterSpacing: '0.04em' }}>
                {label}
            </label>
            {/* fix input padding for fields without icon */}
            {children && id !== 'itwin-id' && id !== 'imodel-id' && id !== 'imodel-name'
                ? children
                : <div style={{ position: 'relative' }}>{children}</div>
            }
        </div>
    );
}

function ItemRow({ label, subtitle, accent, accentLight, icon, onClick, showArrow }) {
    const [hovered, setHovered] = useState(false);
    return (
        <motion.div
            onClick={onClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            whileTap={{ scale: 0.99 }}
            style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '8px 10px', borderRadius: 8, cursor: 'pointer',
                background: hovered ? accentLight : 'transparent',
                border: `1px solid ${hovered ? accent + '30' : 'transparent'}`,
                transition: 'all 0.15s', marginBottom: 2,
            }}
        >
            <div style={{
                width: 28, height: 28, borderRadius: 6,
                background: accentLight, display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: accent, flexShrink: 0,
            }}>
                {icon}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-base)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {label}
                </div>
                <div style={{ fontSize: 10, color: 'var(--color-text-subdued)', fontFamily: 'monospace', opacity: 0.7, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {subtitle}
                </div>
            </div>
            {showArrow && <ChevronRight style={{ width: 14, height: 14, color: 'var(--color-text-subdued)', flexShrink: 0 }} />}
        </motion.div>
    );
}

function Spinner() {
    return (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}>
            <Loader2 style={{ width: 22, height: 22, color: 'var(--color-text-subdued)', animation: 'itwin-spin 0.8s linear infinite' }} />
        </div>
    );
}

function EmptyState({ message }) {
    return (
        <div style={{ textAlign: 'center', padding: '20px 10px', fontSize: 12, color: 'var(--color-text-subdued)', opacity: 0.7 }}>
            {message}
        </div>
    );
}

export default iTwinBrowser;
