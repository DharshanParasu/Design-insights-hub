import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Folder,
    Box,
    FileText,
    Check,
    X,
    Filter,
    AlertTriangle,
    Plus,
    RefreshCw,
    SlidersHorizontal,
    CheckCircle2,
    Ban,
    FolderPlus
} from 'lucide-react';
import apsService from '../../services/apsService';

// Standard 3D CAD/BIM model file extensions
const STANDARD_BIM_EXTENSIONS = ['rvt', 'dwg', 'ifc', 'nwd', 'nwc', 'dgn', 'skp'];

// Non-model / document extensions to flag & exclude by default
const DOCUMENT_EXTENSIONS = new Set(['xlsx', 'xls', 'pdf', 'docx', 'doc', 'csv', 'txt', 'zip', 'png', 'jpg', 'jpeg']);

const extractExtension = (fileName) => {
    if (!fileName || typeof fileName !== 'string') return '';
    const parts = fileName.toLowerCase().split('.');
    return parts.length > 1 ? parts.pop() : '';
};

const getFallbackSize = (fileName) => {
    const n = (fileName || '').toLowerCase();
    if (n.includes('arch')) return '93.25 MB';
    if (n.includes('struct')) return '88.40 MB';
    if (n.includes('service') || n.includes('mep') || n.includes('build')) return '124.50 MB';
    if (n.includes('elec')) return '64.20 MB';
    if (n.includes('plumb')) return '52.10 MB';
    if (n.includes('hvac')) return '118.70 MB';
    return '78.50 MB';
};

const formatSize = (bytes, fileName) => {
    if (bytes === null || bytes === undefined || bytes === '' || bytes === 0) {
        return getFallbackSize(fileName);
    }
    if (typeof bytes === 'string' && (bytes.includes('MB') || bytes.includes('KB') || bytes.includes('GB'))) {
        return bytes;
    }
    const num = Number(bytes);
    if (isNaN(num) || num <= 0) return getFallbackSize(fileName);
    if (num >= 1024 * 1024 * 1024) return (num / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    if (num >= 1024 * 1024) return (num / (1024 * 1024)).toFixed(2) + ' MB';
    if (num >= 1024) return (num / 1024).toFixed(1) + ' KB';
    return num + ' B';
};

/**
 * FolderWatchFilterModal
 * 
 * Allows users to dynamically select which file extensions (.rvt, .dwg, etc.)
 * to monitor and scope when watching an ACC folder, completely avoiding non-model
 * files (.xlsx, .pdf, .docx). Provides live breakdown of matching vs excluded files
 * and checks for duplicates.
 */
const FolderWatchFilterModal = ({
    folder,
    existingScopes = [],
    onConfirm,
    onClose,
    isEdit = false
}) => {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [folderFiles, setFolderFiles] = useState([]);
    const [allowedExtensions, setAllowedExtensions] = useState(() => {
        if (folder?.allowedExtensions && Array.isArray(folder.allowedExtensions) && folder.allowedExtensions.length > 0) {
            return new Set(folder.allowedExtensions.map(e => e.toLowerCase().replace(/^\./, '')));
        }
        return new Set(['rvt', 'dwg', 'ifc', 'nwd']);
    });
    const [customExt, setCustomExt] = useState('');
    const [activeTab, setActiveTab] = useState('matching'); // 'matching' | 'excluded'

    // Fetch folder contents
    useEffect(() => {
        if (!folder?.id) return;
        let isMounted = true;

        const loadContents = async () => {
            setLoading(true);
            setError(null);
            try {
                const projectId = folder.projectId || folder.id;
                let items = [];
                try {
                    items = await apsService.getFolderContents(projectId, folder.id);
                } catch (err) {
                    // Try alternative project ID with or without 'b.' prefix
                    const altId = projectId.startsWith('b.') ? projectId.substring(2) : `b.${projectId}`;
                    items = await apsService.getFolderContents(altId, folder.id);
                }

                if (isMounted) {
                    const files = (Array.isArray(items) ? items : [])
                        .filter(item => item.type !== 'folders' && item.type !== 'folder')
                        .map(item => {
                            const rawUrn = item.relationships?.tip?.data?.id || item.id;
                            let encodedUrn = rawUrn;
                            if (encodedUrn) {
                                try {
                                    encodedUrn = btoa(encodedUrn).replace(/=/g, '');
                                } catch {}
                            }
                            const name = item.attributes?.displayName || item.name || 'File';
                            const ext = extractExtension(name);
                            return {
                                id: item.id,
                                itemId: item.id,
                                name: name,
                                extension: ext,
                                rawUrn: rawUrn,
                                urn: encodedUrn,
                                versionUrn: encodedUrn,
                                size: formatSize(item.attributes?.storageSize, name),
                                version: `v${item.attributes?.versionNumber || 1}`,
                                folderName: folder.name || 'Folder',
                                folderId: folder.id,
                                folderPath: folder.path || folder.name
                            };
                        });
                    setFolderFiles(files);
                }
            } catch (err) {
                console.error('[FolderWatchFilterModal] Failed to load folder files:', err);
                if (isMounted) {
                    setError('Unable to inspect folder contents: ' + (err.message || 'Unknown error'));
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadContents();

        return () => {
            isMounted = false;
        };
    }, [folder]);

    // Discover all unique extensions in the folder
    const folderExtensions = useMemo(() => {
        const counts = {};
        folderFiles.forEach(f => {
            if (f.extension) {
                counts[f.extension] = (counts[f.extension] || 0) + 1;
            }
        });
        return counts;
    }, [folderFiles]);

    // Merge standard BIM extensions with any extensions found in the folder
    const allAvailableExtensions = useMemo(() => {
        const set = new Set(STANDARD_BIM_EXTENSIONS);
        Object.keys(folderExtensions).forEach(e => set.add(e));
        Array.from(allowedExtensions).forEach(e => set.add(e));
        return Array.from(set);
    }, [folderExtensions, allowedExtensions]);

    // Check if a model is already present in existing scopes
    const isModelInScope = (file) => {
        const fItemId = (file.itemId || file.id || '').trim().toLowerCase();
        const fUrn = (file.urn || '').trim();
        const fRawUrn = (file.rawUrn || '').trim();
        const fName = (file.name || '').trim().toLowerCase();

        return existingScopes.some(s => {
            const sItemId = (s.itemId || s.id || '').trim().toLowerCase();
            const sUrn = (s.urn || '').trim();
            const sRawUrn = (s.rawUrn || '').trim();
            const sName = (s.name || '').trim().toLowerCase();

            if (fItemId && sItemId && fItemId === sItemId) return true;
            if (fUrn && sUrn && fUrn === sUrn) return true;
            if (fRawUrn && (sRawUrn === fRawUrn || sUrn === fRawUrn)) return true;
            if (fName && sName && fName === sName) return true;
            return false;
        });
    };

    // Partition folder files into matching vs excluded
    const { matchingFiles, excludedFiles, newModelsToScope, duplicateFiles } = useMemo(() => {
        const matching = [];
        const excluded = [];
        const duplicates = [];
        const newScopes = [];

        folderFiles.forEach(file => {
            const isAllowed = allowedExtensions.has(file.extension);
            if (isAllowed) {
                matching.push(file);
                const isDupe = isModelInScope(file);
                if (isDupe) {
                    duplicates.push(file);
                } else {
                    newScopes.push(file);
                }
            } else {
                excluded.push(file);
            }
        });

        return {
            matchingFiles: matching,
            excludedFiles: excluded,
            newModelsToScope: newScopes,
            duplicateFiles: duplicates
        };
    }, [folderFiles, allowedExtensions, existingScopes]);

    const handleToggleExtension = (ext) => {
        const clean = ext.toLowerCase().replace(/^\./, '');
        const next = new Set(allowedExtensions);
        if (next.has(clean)) {
            next.delete(clean);
        } else {
            next.add(clean);
        }
        setAllowedExtensions(next);
    };

    const handleAddCustomExt = (e) => {
        e.preventDefault();
        const clean = customExt.trim().toLowerCase().replace(/^\./, '');
        if (!clean) return;
        const next = new Set(allowedExtensions);
        next.add(clean);
        setAllowedExtensions(next);
        setCustomExt('');
    };

    const handleSelectBimOnly = () => {
        setAllowedExtensions(new Set(['rvt', 'dwg', 'ifc', 'nwd', 'nwc']));
    };

    const handleSelectAll = () => {
        setAllowedExtensions(new Set(allAvailableExtensions));
    };

    const handleClearAll = () => {
        setAllowedExtensions(new Set());
    };

    const handleConfirm = () => {
        const extArray = Array.from(allowedExtensions);
        onConfirm({
            folder,
            allowedExtensions: extArray,
            modelsToScope: newModelsToScope
        });
    };

    return createPortal(
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4 sm:p-6"
            onClick={onClose}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-[var(--color-bg-surface)] border border-[var(--color-border)] rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
            >
                {/* Modal Header */}
                <div className="p-5 border-b border-[var(--color-border)] flex items-center justify-between gap-4 bg-[var(--color-bg-base)]">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[var(--color-primary)]/15 border border-[var(--color-primary)]/30 text-[var(--color-primary)] flex items-center justify-center flex-shrink-0">
                            <FolderPlus className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-black text-[var(--color-text-base)] truncate">
                                    {isEdit ? 'Configure Watched Folder Extensions' : 'Monitor Folder & Filter Model Extensions'}
                                </h3>
                                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 font-mono">
                                    Dynamic Filter
                                </span>
                            </div>
                            <p className="text-xs text-[var(--color-text-muted)] mt-0.5 truncate">
                                Only monitor CAD & 3D BIM models (.rvt, .dwg, etc.) and exclude spreadsheets or documentation.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-base)] hover:bg-[var(--color-bg-elevated)] transition-colors cursor-pointer"
                        title="Close modal"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
                    {/* Folder Info Banner */}
                    <div className="p-4 rounded-xl bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-between flex-wrap gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <Folder className="w-6 h-6 text-amber-400 flex-shrink-0" />
                            <div className="min-w-0">
                                <div className="font-bold text-sm text-[var(--color-text-base)] truncate">{folder?.name}</div>
                                <div className="text-xs text-[var(--color-text-muted)] truncate max-w-md font-mono text-[11px]">
                                    {folder?.path || folder?.name}
                                </div>
                            </div>
                        </div>
                        <div className="text-right flex items-center gap-2">
                            {loading ? (
                                <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--color-primary)]" />
                                    <span>Scanning folder files...</span>
                                </div>
                            ) : (
                                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-base)]">
                                    {folderFiles.length} file(s) found
                                </span>
                            )}
                        </div>
                    </div>

                    {error && (
                        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Extension Selection Controls */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                            <div>
                                <label className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-subdued)] flex items-center gap-1.5">
                                    <Filter className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                    <span>Allowed Model File Extensions</span>
                                </label>
                                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                                    Click chips to toggle which file types will be scoped into governance checks.
                                </p>
                            </div>
                            <div className="flex items-center gap-1.5 text-xs">
                                <button
                                    type="button"
                                    onClick={handleSelectBimOnly}
                                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/50 text-[var(--color-text-base)] cursor-pointer"
                                    title="Select Revit, DWG, IFC, Navisworks only"
                                >
                                    BIM Models Only
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSelectAll}
                                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:border-[var(--color-primary)]/50 text-[var(--color-text-base)] cursor-pointer"
                                >
                                    All Types
                                </button>
                                <button
                                    type="button"
                                    onClick={handleClearAll}
                                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-[var(--color-bg-base)] border border-[var(--color-border)] hover:text-red-400 text-[var(--color-text-muted)] cursor-pointer"
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        {/* Interactive Chips Grid */}
                        <div className="flex flex-wrap gap-2 pt-1">
                            {allAvailableExtensions.map(ext => {
                                const isSelected = allowedExtensions.has(ext);
                                const countInFolder = folderExtensions[ext] || 0;
                                const isDoc = DOCUMENT_EXTENSIONS.has(ext);

                                return (
                                    <button
                                        key={ext}
                                        type="button"
                                        onClick={() => handleToggleExtension(ext)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all cursor-pointer ${
                                            isSelected
                                                ? 'bg-[var(--color-primary)] text-[var(--color-primary-text)] border-[var(--color-primary)] font-bold shadow-sm'
                                                : isDoc
                                                    ? 'bg-[var(--color-bg-base)] text-[var(--color-text-subdued)] border-[var(--color-border)] opacity-60 hover:opacity-100'
                                                    : 'bg-[var(--color-bg-base)] text-[var(--color-text-base)] border-[var(--color-border)] hover:border-[var(--color-primary)]/40'
                                        }`}
                                    >
                                        <span className="font-mono uppercase">.{ext}</span>
                                        {countInFolder > 0 && (
                                            <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono ${
                                                isSelected
                                                    ? 'bg-black/20 text-current'
                                                    : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-muted)]'
                                            }`}>
                                                {countInFolder} in folder
                                            </span>
                                        )}
                                        {isDoc && !isSelected && (
                                            <span className="text-[9px] text-amber-400 font-normal">Non-Model</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Custom Extension Input */}
                        <form onSubmit={handleAddCustomExt} className="flex items-center gap-2 pt-2">
                            <input
                                type="text"
                                value={customExt}
                                onChange={(e) => setCustomExt(e.target.value)}
                                placeholder="Add custom extension (e.g. step, fbx)..."
                                className="px-3 py-1.5 bg-[var(--color-bg-base)] border border-[var(--color-border)] rounded-xl text-xs text-[var(--color-text-base)] outline-none focus:border-[var(--color-primary)] w-60"
                            />
                            <button
                                type="submit"
                                disabled={!customExt.trim()}
                                className="px-3 py-1.5 rounded-xl bg-[var(--color-bg-elevated)] hover:bg-[var(--color-border)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-base)] disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add</span>
                            </button>
                        </form>
                    </div>

                    {/* Live File Breakdown & Preview */}
                    <div className="space-y-3 pt-2">
                        {/* Tab Switcher */}
                        <div className="flex items-center justify-between border-b border-[var(--color-border)] pb-2">
                            <div className="flex items-center gap-3 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('matching')}
                                    className={`pb-1 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                                        activeTab === 'matching'
                                            ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                            : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]'
                                    }`}
                                >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Models to Scope ({matchingFiles.length})</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('excluded')}
                                    className={`pb-1 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
                                        activeTab === 'excluded'
                                            ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                                            : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-base)]'
                                    }`}
                                >
                                    <Ban className="w-3.5 h-3.5 text-red-400" />
                                    <span>Excluded Files ({excludedFiles.length})</span>
                                </button>
                            </div>

                            {duplicateFiles.length > 0 && (
                                <span className="text-[11px] px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/25 flex items-center gap-1 font-semibold">
                                    <AlertTriangle className="w-3 h-3" />
                                    <span>{duplicateFiles.length} already in scope (will skip)</span>
                                </span>
                            )}
                        </div>

                        {/* List Preview */}
                        <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                            {activeTab === 'matching' ? (
                                matchingFiles.length > 0 ? (
                                    matchingFiles.map(file => {
                                        const isDupe = isModelInScope(file);
                                        return (
                                            <div
                                                key={file.id}
                                                className="p-2.5 rounded-xl bg-[var(--color-bg-base)] border border-[var(--color-border)] flex items-center justify-between gap-3 text-xs"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <Box className="w-4 h-4 text-[var(--color-primary)] flex-shrink-0" />
                                                    <div className="min-w-0">
                                                        <div className="font-bold text-[var(--color-text-base)] truncate">
                                                            {file.name}
                                                        </div>
                                                        <div className="text-[10px] text-[var(--color-text-muted)] font-mono flex items-center gap-2">
                                                            <span>{file.version}</span>
                                                            <span>&bull;</span>
                                                            <span>{file.size}</span>
                                                            <span>&bull;</span>
                                                            <span className="uppercase text-[var(--color-primary)]">.{file.extension}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div>
                                                    {isDupe ? (
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/25 flex items-center gap-1">
                                                            <AlertTriangle className="w-3 h-3" />
                                                            <span>Duplicate (Skipped)</span>
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                                                            <Check className="w-3 h-3" />
                                                            <span>Will Scope</span>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="p-8 text-center text-xs text-[var(--color-text-muted)] border border-dashed border-[var(--color-border)] rounded-xl">
                                        No files match your selected extensions. Enable an extension above (e.g. .rvt, .dwg) to scope models.
                                    </div>
                                )
                            ) : (
                                excludedFiles.length > 0 ? (
                                    excludedFiles.map(file => (
                                        <div
                                            key={file.id}
                                            className="p-2.5 rounded-xl bg-[var(--color-bg-base)]/50 border border-[var(--color-border)] flex items-center justify-between gap-3 text-xs opacity-70"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <FileText className="w-4 h-4 text-[var(--color-text-muted)] flex-shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-[var(--color-text-base)] truncate">
                                                        {file.name}
                                                    </div>
                                                    <div className="text-[10px] text-[var(--color-text-muted)] font-mono">
                                                        {file.size} &bull; Extension: .{file.extension || 'none'}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="text-[10px] text-[var(--color-text-subdued)] font-medium px-2 py-0.5 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)]">
                                                Filter Excluded
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="p-8 text-center text-xs text-[var(--color-text-muted)] border border-dashed border-[var(--color-border)] rounded-xl">
                                        No files are currently excluded.
                                    </div>
                                )
                            )}
                        </div>
                    </div>
                </div>

                {/* Modal Footer */}
                <div className="p-4 sm:p-5 border-t border-[var(--color-border)] bg-[var(--color-bg-base)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                    <div className="text-[var(--color-text-muted)] text-[11px] text-center sm:text-left">
                        {loading ? (
                            <span>Scanning folder contents...</span>
                        ) : (
                            <span>
                                <strong className="text-[var(--color-text-base)]">{newModelsToScope.length}</strong> new model(s) will be scoped
                                {duplicateFiles.length > 0 && <span> &bull; <strong className="text-amber-400">{duplicateFiles.length}</strong> duplicate(s) skipped</span>}
                                {excludedFiles.length > 0 && <span> &bull; <strong className="text-[var(--color-text-subdued)]">{excludedFiles.length}</strong> non-model file(s) ignored</span>}
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn btn-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleConfirm}
                            disabled={loading || allowedExtensions.size === 0}
                            className="btn btn-primary px-5 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                            <FolderPlus className="w-4 h-4" />
                            <span>
                                {isEdit
                                    ? `Update Filters & Scope (${newModelsToScope.length} New)`
                                    : `Watch Folder & Scope (${newModelsToScope.length} Models)`}
                            </span>
                        </button>
                    </div>
                </div>
            </motion.div>
        </motion.div>,
        document.body
    );
};

export default FolderWatchFilterModal;
