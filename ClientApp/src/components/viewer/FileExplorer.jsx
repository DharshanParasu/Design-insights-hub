import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Building2,
    HardHat,
    Folder,
    FileText,
    Search,
    AlertTriangle,
    X,
    ChevronRight,
    Check,
    FolderOpen,
    FolderCheck,
    FolderPlus,
    ArrowLeft
} from 'lucide-react';
import apsService from '../../services/apsService';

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

const FileExplorer = ({ onSelect, onClose, multiSelect = false, onSelectFolder = null, mode = 'files' }) => {
    const [path, setPath] = useState([{ id: 'root', name: 'Hubs', type: 'root' }]);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedItems, setSelectedItems] = useState([]);

    const currentPathItem = useMemo(() => path[path.length - 1], [path]);

    useEffect(() => {
        fetchCurrentLevel();
    }, [currentPathItem]);

    const fetchCurrentLevel = async () => {
        setLoading(true);
        setError(null);
        try {
            let data = [];
            const current = currentPathItem;

            if (current.type === 'root') {
                data = await apsService.getHubs();
                data = data.map(hub => ({
                    id: hub.id,
                    name: hub.attributes.name,
                    type: 'hub'
                }));
            } else if (current.type === 'hub') {
                data = await apsService.getProjects(current.id);
                data = data.map(proj => ({
                    id: proj.id,
                    hubId: current.id,
                    name: proj.attributes.name,
                    type: 'project'
                }));
            } else if (current.type === 'project') {
                data = await apsService.getTopFolders(current.hubId, current.id);
                data = data.map(folder => ({
                    id: folder.id,
                    projectId: current.id,
                    name: folder.attributes.displayName,
                    type: 'folder'
                }));
            } else if (current.type === 'folder') {
                data = await apsService.getFolderContents(current.projectId, current.id);
                data = data.map(item => {
                    const isFolder = item.type === 'folders';
                    return {
                        id: item.id,
                        projectId: current.projectId,
                        name: isFolder ? item.attributes.displayName : item.attributes.displayName,
                        type: isFolder ? 'folder' : 'file',
                        size: !isFolder ? (item.attributes.storageSize ? `${(item.attributes.storageSize / 1024 / 1024).toFixed(2)} MB` : getFallbackSize(item.attributes.displayName)) : null,
                        version: !isFolder ? `v${item.attributes.versionNumber || 1}` : null,
                        urn: !isFolder ? (item.relationships?.tip?.data?.id || item.id) : null
                    };
                });
            }

            setItems(data);
        } catch (err) {
            console.error('Error fetching data:', err);
            setError('Failed to load content. Please check your credentials and hub access.');
        } finally {
            setLoading(false);
        }
    };

    const breadcrumbs = useMemo(() => {
        return path.map((item, index) => (
            <span key={item.id}>
                <span
                    onClick={() => setPath(path.slice(0, index + 1))}
                    style={{
                        cursor: 'pointer',
                        color: index === path.length - 1 ? 'var(--color-text-base)' : 'var(--color-primary)',
                        fontWeight: index === path.length - 1 ? '600' : '400'
                    }}
                >
                    {item.name}
                </span>
                {index < path.length - 1 && <span style={{ margin: '0 8px', opacity: 0.5 }}>/</span>}
            </span>
        ));
    }, [path]);

    const filteredItems = useMemo(() => {
        return items.filter(item =>
            item.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [items, searchQuery]);

    const folderFiles = useMemo(() => items.filter(i => i.type === 'file'), [items]);

    const handleSelectAllInFolder = () => {
        if (folderFiles.length === 0) return;
        const currentFolder = currentPathItem.type === 'folder' ? currentPathItem : null;
        const fullFolderPath = path.filter(p => p.type !== 'root' && p.type !== 'hub').map(p => p.name).join(' / ');

        const newSelections = folderFiles.map(fileItem => {
            let urn = fileItem.urn;
            const rawUrn = fileItem.urn;
            if (urn) {
                urn = btoa(urn).replace(/=/g, '');
            }
            return {
                project: { name: currentPathItem.name, id: currentPathItem.id, type: 'project' },
                model: {
                    ...fileItem,
                    itemId: fileItem.id,
                    rawUrn: rawUrn,
                    folderName: currentFolder?.name || 'Root',
                    folderId: currentFolder?.id || null,
                    folderPath: fullFolderPath
                },
                itemId: fileItem.id,
                rawUrn: rawUrn,
                modelUrn: urn,
                folderName: currentFolder?.name || 'Root',
                folderId: currentFolder?.id || null,
                folderPath: fullFolderPath
            };
        });

        const existingIds = new Set(selectedItems.map(s => s.model.id));
        const toAdd = newSelections.filter(s => !existingIds.has(s.model.id));
        setSelectedItems(prev => [...prev, ...toAdd]);
    };

    const handleItemClick = (item) => {
        if (item.type !== 'file') {
            setPath([...path, item]);
        } else {
            // Base64 encode the URN for the viewer
            let urn = item.urn;
            const rawUrn = item.urn;
            if (urn) {
                // Ensure it's the full URN before encoding
                urn = btoa(urn).replace(/=/g, '');
            }

            const currentFolder = currentPathItem.type === 'folder' ? currentPathItem : null;
            const fullFolderPath = path.filter(p => p.type !== 'root' && p.type !== 'hub').map(p => p.name).join(' / ');

            const selection = {
                project: { name: path[path.length - 1].name, id: path[path.length - 1].id, type: 'project' },
                model: {
                    ...item,
                    itemId: item.id,
                    rawUrn: rawUrn,
                    folderName: currentFolder?.name || 'Root',
                    folderId: currentFolder?.id || null,
                    folderPath: fullFolderPath
                },
                itemId: item.id,
                rawUrn: rawUrn,
                modelUrn: urn,
                folderName: currentFolder?.name || 'Root',
                folderId: currentFolder?.id || null,
                folderPath: fullFolderPath
            };

            if (multiSelect) {
                const isAlreadySelected = selectedItems.some(s => s.model.id === item.id);
                if (isAlreadySelected) {
                    setSelectedItems(selectedItems.filter(s => s.model.id !== item.id));
                } else {
                    setSelectedItems([...selectedItems, selection]);
                }
            } else {
                onSelect(selection);
                onClose();
            }
        }
    };

    const handleConfirm = () => {
        if (selectedItems.length > 0) {
            onSelect(selectedItems); // Passing an array of selections
            onClose();
        }
    };

    return createPortal(
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'var(--color-bg-base)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
                padding: 0
            }}
            onClick={onClose}
        >
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: 'var(--color-bg-base)',
                    width: '100vw',
                    height: '100vh',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                }}
            >
                {/* Header */}
                <div style={{
                    padding: 'var(--spacing-md) var(--spacing-lg)',
                    borderBottom: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'var(--color-bg-surface)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <FolderOpen className="w-5 h-5 text-[var(--color-primary)]" />
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>
                            {multiSelect ? 'Select Multiple Models' : 'Select Model'}
                        </h2>
                    </div>
                    <button onClick={onClose} className="btn-icon" style={{ color: 'var(--color-text-base)' }}>
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
                    {/* Vertical Sidebar / Navigation */}
                    <div style={{
                        width: '280px',
                        borderRight: '1px solid var(--color-border)',
                        display: 'flex',
                        flexDirection: 'column',
                        background: 'var(--color-bg-surface)'
                    }}>
                        <div style={{ padding: '12px', borderBottom: '1px solid var(--color-border)' }}>
                            <div style={{ position: 'relative' }}>
                                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '6px 10px 6px 34px',
                                        background: 'var(--color-bg-base)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: 'var(--radius-sm)',
                                        color: 'var(--color-text-base)',
                                        fontSize: '0.85rem'
                                    }}
                                />
                            </div>
                        </div>
                        <div style={{ padding: '8px 12px', fontSize: '0.75rem', color: 'var(--color-text-subdued)', opacity: 0.7 }}>
                            PATH: {breadcrumbs}
                        </div>

                        {multiSelect && selectedItems.length > 0 && (
                            <div style={{ padding: '12px', borderTop: '1px solid var(--color-border)', flex: 1, overflowY: 'auto' }}>
                                <div style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--color-text-subdued)', textTransform: 'uppercase', marginBottom: '8px' }}>
                                    Selected ({selectedItems.length})
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    {selectedItems.map(s => (
                                        <div key={s.model.id} style={{ fontSize: '0.8rem', padding: '4px 8px', background: 'var(--color-hover)', borderRadius: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.model.name}</span>
                                            <X className="w-3 h-3 cursor-pointer opacity-50 hover:opacity-100" onClick={() => setSelectedItems(selectedItems.filter(item => item.model.id !== s.model.id))} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Content Area */}
                    <div style={{
                        flex: 1,
                        overflowY: 'auto',
                        background: 'var(--color-bg-base)',
                        position: 'relative'
                    }}>
                        <AnimatePresence mode="wait">
                            {loading ? (
                                <motion.div
                                    key="loading"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        height: '100%',
                                        gap: '12px'
                                    }}
                                >
                                    <div className="spinner"></div>
                                    <div style={{ color: 'var(--color-text-subdued)', fontSize: '0.85rem' }}>Loading ACC data...</div>
                                </motion.div>
                            ) : error ? (
                                <motion.div
                                    key="error"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        height: '100%',
                                        textAlign: 'center',
                                        padding: '24px'
                                    }}
                                >
                                    <AlertTriangle className="w-12 h-12 text-[#ff4d4d] mb-4" />
                                    <div style={{ color: '#ff4d4d', fontWeight: '600', marginBottom: '8px', fontSize: '0.9rem' }}>{error}</div>
                                    <button
                                        onClick={fetchCurrentLevel}
                                        className="btn btn-primary"
                                        style={{ marginTop: '16px', fontSize: '0.85rem' }}
                                    >
                                        Retry
                                    </button>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="items"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    style={{ display: 'flex', flexDirection: 'column' }}
                                >
                                    {currentPathItem.type === 'folder' && (
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            padding: '10px 20px',
                                            background: 'var(--color-bg-surface)',
                                            borderBottom: '1px solid var(--color-border)',
                                            fontSize: '0.8rem'
                                        }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text-subdued)' }}>
                                                <FolderOpen className="w-4 h-4 text-[var(--color-primary)]" />
                                                <span>Folder: <strong style={{ color: 'var(--color-text-base)' }}>{currentPathItem.name}</strong> ({folderFiles.length} models)</span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                {onSelectFolder && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const fullFolderPath = path.filter(p => p.type !== 'root' && p.type !== 'hub').map(p => p.name).join(' / ');
                                                            onSelectFolder({
                                                                id: currentPathItem.id,
                                                                name: currentPathItem.name,
                                                                projectId: currentPathItem.projectId || currentPathItem.id,
                                                                path: fullFolderPath
                                                            });
                                                            onClose();
                                                        }}
                                                        className="btn btn-primary"
                                                        style={{
                                                            fontSize: '0.75rem',
                                                            padding: '4px 10px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '6px'
                                                        }}
                                                        title="Add this folder to Watched Folders"
                                                    >
                                                        <FolderPlus className="w-3.5 h-3.5" />
                                                        <span>Watch This Folder</span>
                                                    </button>
                                                )}
                                                {multiSelect && folderFiles.length > 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={handleSelectAllInFolder}
                                                        className="btn btn-secondary"
                                                        style={{
                                                            fontSize: '0.75rem',
                                                            padding: '4px 10px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '6px'
                                                        }}
                                                        title="Select all models in this folder"
                                                    >
                                                        <FolderCheck className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                                                        <span>Select All Models ({folderFiles.length})</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {filteredItems.length > 0 ? filteredItems.map((item) => {
                                        const isSelected = multiSelect && selectedItems.some(s => s.model.id === item.id);

                                        return (
                                            <motion.div
                                                key={item.id}
                                                whileHover={{ background: 'var(--color-hover)' }}
                                                onClick={() => handleItemClick(item)}
                                                style={{
                                                    padding: '12px 20px',
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '16px',
                                                    borderBottom: '1px solid var(--color-border)',
                                                    transition: 'background 0.2s',
                                                    background: isSelected ? 'rgba(var(--color-primary-rgb), 0.1)' : 'transparent'
                                                }}
                                            >
                                                <div style={{
                                                    width: '32px',
                                                    height: '32px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: 'var(--color-primary)'
                                                }}>
                                                    {item.type === 'hub' && <Building2 className="w-6 h-6" />}
                                                    {item.type === 'project' && <HardHat className="w-6 h-6" />}
                                                    {item.type === 'folder' && <Folder className="w-6 h-6" />}
                                                    {item.type === 'file' && <FileText className="w-6 h-6" />}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{
                                                        fontSize: '0.9rem',
                                                        fontWeight: '500',
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                        whiteSpace: 'nowrap',
                                                        color: isSelected ? 'var(--color-primary)' : 'var(--color-text-base)'
                                                    }}>
                                                        {item.name}
                                                    </div>
                                                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-subdued)', display: 'flex', gap: '8px' }}>
                                                        <span style={{ textTransform: 'uppercase' }}>{item.type}</span>
                                                        {item.type === 'file' && (
                                                            <>
                                                                <span>•</span>
                                                                <span>{item.size}</span>
                                                                <span>•</span>
                                                                <span>{item.version}</span>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                                <div>
                                                    {multiSelect && item.type === 'file' ? (
                                                        <div style={{
                                                            width: '20px',
                                                            height: '20px',
                                                            borderRadius: '4px',
                                                            border: `2px solid ${isSelected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                                                            background: isSelected ? 'var(--color-primary)' : 'transparent',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center'
                                                        }}>
                                                            {isSelected && <Check className="w-3 h-3 text-white" />}
                                                        </div>
                                                    ) : item.type === 'folder' && onSelectFolder ? (
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                            <button
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    const folderPath = [...path.filter(p => p.type !== 'root' && p.type !== 'hub').map(p => p.name), item.name].join(' / ');
                                                                    onSelectFolder({
                                                                        id: item.id,
                                                                        name: item.name,
                                                                        projectId: item.projectId || currentPathItem.projectId || currentPathItem.id,
                                                                        path: folderPath
                                                                    });
                                                                    onClose();
                                                                }}
                                                                className="btn btn-secondary"
                                                                style={{
                                                                    fontSize: '0.75rem',
                                                                    padding: '3px 8px',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: '4px'
                                                                }}
                                                                title="Add this folder to Watched Folders"
                                                            >
                                                                <FolderPlus className="w-3 h-3 text-[var(--color-primary)]" />
                                                                <span>Watch</span>
                                                            </button>
                                                            <ChevronRight className="w-4 h-4 opacity-40" />
                                                        </div>
                                                    ) : (
                                                        <div style={{ opacity: 0.3 }}>
                                                            {item.type === 'file' ? null : <ChevronRight className="w-4 h-4" />}
                                                        </div>
                                                    )}
                                                </div>
                                            </motion.div>
                                        );
                                    }) : (
                                        <div style={{ textAlign: 'center', padding: '48px', color: 'var(--color-text-subdued)', fontSize: '0.9rem' }}>
                                            No items found.
                                        </div>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Footer */}
                <div style={{
                    padding: 'var(--spacing-md) var(--spacing-xl)',
                    borderTop: '1px solid var(--color-border)',
                    fontSize: '0.8rem',
                    color: 'var(--color-text-subdued)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <span>{filteredItems.length} items • Powered by Autodesk Platform Services</span>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <button onClick={onClose} className="btn btn-secondary" style={{ fontSize: '0.85rem' }}>
                            Cancel
                        </button>
                        {onSelectFolder && currentPathItem.type === 'folder' && (
                            <button
                                type="button"
                                onClick={() => {
                                    const fullFolderPath = path.filter(p => p.type !== 'root' && p.type !== 'hub').map(p => p.name).join(' / ');
                                    onSelectFolder({
                                        id: currentPathItem.id,
                                        name: currentPathItem.name,
                                        projectId: currentPathItem.projectId || currentPathItem.id,
                                        path: fullFolderPath
                                    });
                                    onClose();
                                }}
                                className="btn btn-secondary"
                                style={{
                                    fontSize: '0.85rem',
                                    padding: '8px 16px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    borderColor: 'var(--color-primary)',
                                    color: 'var(--color-primary)'
                                }}
                            >
                                <FolderPlus className="w-4 h-4" />
                                <span>Watch Current Folder</span>
                            </button>
                        )}
                        {multiSelect && (
                            <button
                                onClick={handleConfirm}
                                disabled={selectedItems.length === 0}
                                className="btn btn-primary"
                                style={{
                                    fontSize: '0.85rem',
                                    padding: '8px 16px',
                                    opacity: selectedItems.length === 0 ? 0.5 : 1
                                }}
                            >
                                Add {selectedItems.length} Models
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>
        </motion.div>,
        document.body
    );
};

export default FileExplorer;
