// components/KnowledgeBase/index.jsx
import React, { useState, useMemo, useRef, useEffect } from 'react';
import './KnowledgeBase.css';
import { useDispatch, useSelector } from 'react-redux';
import { clearPendingUploads } from '../../store/slices/uploadSlice';


// Sub-components
import KBSidebar from './KBSidebar';
import KBToolbar from './KBToolbar';
import KBItemRow from './KBItemRow';
import KBEmptyState from './KBEmptyState';
import KBFloatingBar from './KBFloatingBar';
import ConfirmModal from '../ConfirmModal';
import CreateFolderModal from './CreateFolderModal';
import CreateTagModal from './CreateTagModal';

// API
import {
    getTags,
    getDocuments,
    createFolder as apiCreateFolder,
    createTag as apiCreateTag,
    updateDocument,
    deleteDocuments as apiDeleteDocuments,
    addTagToDocument,
    removeTagFromDocument,
    deleteTag as apiDeleteTag
} from '../../services/explorer.api';

const KnowledgeBase = ({
    refreshTrigger = 0,
    // pendingUploads = [],
    onUploadClick,
    onGetUrl,
    onRunIngest,
    isIngesting = false
}) => {
    // ============ DATA STATE ============
    const dispatch = useDispatch();
    const pendingUploads = useSelector(state => state.upload.pendingUploads);
    const [tags, setTags] = useState([]);
    const [allItems, setAllItems] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [globalPendingCount, setGlobalPendingCount] = useState(0);  // ← NEW

    // ← REMOVED: pendingDocs and pendingCount calculated from allItems
    // Now using globalPendingCount from API

    const [showProcessAllModal, setShowProcessAllModal] = useState(false);

    // ============ NAVIGATION STATE ============
    const [currentFolderId, setCurrentFolderId] = useState(null);
    const [breadcrumb, setBreadcrumb] = useState([{ id: null, name: 'All Documents' }]);
    const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
    const [isTagModalOpen, setIsTagModalOpen] = useState(false);

    // ============ FILTER STATE ============
    const [activeFilter, setActiveFilter] = useState('all');
    const [selectedTagId, setSelectedTagId] = useState(null);
    const [search, setSearch] = useState('');

    // ============ SELECTION STATE ============
    const [selectedIds, setSelectedIds] = useState([]);

    // ============ UI STATE ============
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const menuRef = useRef(null);

    // ============ LOAD DATA ============
    const loadTags = async () => {
        try {
            const data = await getTags();
            setTags(data);
        } catch (error) {
            console.error('Failed to load tags:', error);
        }
    };

    const loadDocuments = async () => {
        try {
            setIsLoading(true);
            const filters = {};

            if (activeFilter === 'all') {
                filters.parentId = currentFolderId;
            } else if (activeFilter === 'favorites') {
                filters.isFavorite = true;
            } else if (activeFilter === 'tag' && selectedTagId) {
                filters.tagId = selectedTagId;
            }

            if (search) {
                filters.search = search;
            }

            const result = await getDocuments(filters);  // ← CHANGED: now returns { documents, globalPendingCount }

            // Map API fields to frontend fields
            const mappedItems = result.documents.map(item => ({  // ← CHANGED: result.documents
                item_id: item.document_id,
                name: item.document_name,
                type: item.type,
                parent_id: item.parent_id,
                is_favorite: item.is_favorite,
                tags: item.tags || [],
                status: item.status,
                file_size: item.file_size,
                children_count: item.children_count || 0,
                created_at: item.created_at
            }));

            setAllItems(mappedItems);
            setGlobalPendingCount(result.globalPendingCount);  // ← NEW

        } catch (error) {
            console.error('Failed to load documents:', error);
        } finally {
            setIsLoading(false);
        }
    };

    // Initial load
    useEffect(() => {
        loadTags();
    }, []);

    // Reload documents when filter/folder changes
    useEffect(() => {
        loadDocuments();
    }, [refreshTrigger, currentFolderId, activeFilter, selectedTagId, search, pendingUploads.length]);

    // ============ CLICK OUTSIDE HANDLER ============
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
    if (pendingUploads.length > 0 && allItems.length > 0) {
        // Check if any ghost file already exists in real data
        const ghostNames = pendingUploads.map(g => g.name);
        const realNames = allItems.map(i => i.name);
        
        const allGhostsLoaded = ghostNames.every(name => realNames.includes(name));
        
        if (allGhostsLoaded) {
            dispatch(clearPendingUploads());
        }
    }
}, [allItems, pendingUploads, dispatch]);

    // ============ HANDLERS ============
    const handleRename = async (itemId, newName) => {
        try {
            await updateDocument(itemId, { name: newName });
            setAllItems(prev => prev.map(item =>
                item.item_id === itemId ? { ...item, name: newName } : item
            ));
        } catch (error) {
            console.error('Failed to rename:', error);
            alert('Failed to rename');
        }
    };

    const handleProcessAllClick = () => {
        setShowProcessAllModal(true);
    };

    // ← CHANGED: Get ALL pending docs for processing (need separate API call or use stored IDs)
    const handleConfirmProcessAll = async () => {
        // For now, we need to get all pending IDs
        // Option: Make API call to get all pending doc IDs
        // For simplicity, let's use a simple approach
        try {
            const allDocsResult = await getDocuments({}); // Get all docs
            const pendingIds = allDocsResult.documents
                .filter(d => d.type === 'file' && d.status === 'parsed')
                .map(d => d.document_id);

            if (pendingIds.length > 0) {
                onRunIngest?.(pendingIds);
            }
        } catch (error) {
            console.error('Failed to get pending docs:', error);
        }
        setShowProcessAllModal(false);
    };

    const handleDeleteTag = async (tagId) => {
        if (!window.confirm('Delete this tag? Items won\'t be deleted.')) return;

        try {
            await apiDeleteTag(tagId);
            setTags(prev => prev.filter(t => t.tag_id !== tagId));

            if (selectedTagId === tagId) {
                setActiveFilter('all');
                setSelectedTagId(null);
                setBreadcrumb([{ id: null, name: 'All Documents' }]);
            }
        } catch (error) {
            console.error('Failed to delete tag:', error);
            alert('Failed to delete tag');
        }
    };

    const handleToggleFavorite = async (itemId, e) => {
        e?.stopPropagation();

        const item = allItems.find(i => i.item_id === itemId);
        if (!item) return;

        try {
            await updateDocument(itemId, { isFavorite: !item.is_favorite });
            setAllItems(prev => prev.map(i =>
                i.item_id === itemId ? { ...i, is_favorite: !i.is_favorite } : i
            ));
        } catch (error) {
            console.error('Failed to toggle favorite:', error);
        }
    };

    const handleCreateFolder = async (name) => {
        try {
            await apiCreateFolder(name, {
                parentId: currentFolderId,
                tagIds: selectedTagId ? [selectedTagId] : [],
                isFavorite: activeFilter === 'favorites'
            });
            loadDocuments();
        } catch (error) {
            console.error('Failed to create folder:', error);
        }
    };

    const handleCreateTag = async ({ name, color }) => {
        try {
            const newTag = await apiCreateTag(name, color);
            setTags(prev => [...prev, newTag]);
        } catch (error) {
            console.error('Failed to create tag:', error);
        }
    };

    const handleToggleTag = async (itemId, tagId, e) => {
        e?.stopPropagation();

        const item = allItems.find(i => i.item_id === itemId);
        if (!item) return;

        const hasTag = item.tags?.includes(tagId);

        try {
            if (hasTag) {
                await removeTagFromDocument(itemId, tagId);
            } else {
                await addTagToDocument(itemId, tagId);
            }

            setAllItems(prev => prev.map(i => {
                if (i.item_id === itemId) {
                    const currentTags = i.tags || [];
                    return {
                        ...i,
                        tags: hasTag
                            ? currentTags.filter(t => t !== tagId)
                            : [...currentTags, tagId]
                    };
                }
                return i;
            }));

            loadTags();
        } catch (error) {
            console.error('Failed to toggle tag:', error);
        }
    };

    // ============ FILTERED ITEMS ============
    // const filteredItems = useMemo(() => {
    //     let items = [...allItems];

    //     if (activeFilter === 'recent') {
    //         items = items
    //             .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    //             .slice(0, 20);
    //     }

    //     items.sort((a, b) => {
    //         if (a.type === 'folder' && b.type !== 'folder') return -1;
    //         if (a.type !== 'folder' && b.type === 'folder') return 1;
    //         return a.name.localeCompare(b.name);
    //     });

    //     return items;
    // }, [allItems, activeFilter]);

    const filteredItems = useMemo(() => {
        let items = [...allItems];

        if (activeFilter === 'recent') {
            items = items
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .slice(0, 20);
        }

        items.sort((a, b) => {
            if (a.type === 'folder' && b.type !== 'folder') return -1;
            if (a.type !== 'folder' && b.type === 'folder') return 1;
            return a.name.localeCompare(b.name);
        });

        // Prepend uploading items at top
        return [...pendingUploads, ...items];
    }, [allItems, activeFilter, pendingUploads]);


    // ============ SELECTION HELPERS ============
    const selectedPendingIds = useMemo(() => {
        return selectedIds.filter(id => {
            const item = allItems.find(i => i.item_id === id);
            return item && item.type !== 'folder' && item.status === 'parsed';
        });
    }, [selectedIds, allItems]);

    // ============ NAVIGATION HANDLERS ============
    const navigateToFolder = (folderId, folderName) => {
        setCurrentFolderId(folderId);
        if (folderId === null) {
            setBreadcrumb([{ id: null, name: 'All Documents' }]);
        } else {
            setBreadcrumb(prev => [...prev, { id: folderId, name: folderName }]);
        }
        setSelectedIds([]);
        setActiveFilter('all');
        setSelectedTagId(null);
        setSearch('');
    };

    const navigateToBreadcrumb = (index) => {
        const target = breadcrumb[index];
        setCurrentFolderId(target.id);
        setBreadcrumb(breadcrumb.slice(0, index + 1));
        setSelectedIds([]);
    };

    const handleItemDoubleClick = (item) => {
        if (item.type === 'folder') {
            navigateToFolder(item.item_id, item.name);
        } else {
            onGetUrl?.(item.item_id);
        }
    };

    // ============ SIDEBAR HANDLERS ============
    const handleFilterChange = (filter, tagId = null) => {
        setActiveFilter(filter);
        setSelectedTagId(tagId);
        setCurrentFolderId(null);
        setSelectedIds([]);
        setSearch('');

        let breadcrumbName = 'All Documents';
        if (filter === 'favorites') breadcrumbName = 'Favorites';
        else if (filter === 'recent') breadcrumbName = 'Recent';
        else if (filter === 'tag' && tagId) {
            breadcrumbName = tags.find(t => t.tag_id === tagId)?.name || 'Tag';
        }
        setBreadcrumb([{ id: null, name: breadcrumbName }]);
    };

    // ============ SELECTION HANDLERS ============
    const toggleSelect = (id, e) => {
        e?.stopPropagation();
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const clearSelection = () => setSelectedIds([]);

    // ============ DELETE HANDLERS ============
    const handleBulkDelete = () => {
        setDeleteTarget(null);
        setDeleteModalOpen(true);
    };

    const handleSingleDelete = (itemId) => {
        setDeleteTarget(itemId);
        setDeleteModalOpen(true);
        setOpenMenuId(null);
    };

    const confirmDelete = async () => {
        const idsToDelete = deleteTarget ? [deleteTarget] : selectedIds;

        try {
            await apiDeleteDocuments(idsToDelete);
            setSelectedIds(prev => prev.filter(id => !idsToDelete.includes(id)));
            loadDocuments();
        } catch (error) {
            console.error('Failed to delete:', error);
        } finally {
            setDeleteTarget(null);
            setDeleteModalOpen(false);
        }
    };

    const getDeleteMessage = () => {
        if (deleteTarget) {
            const item = allItems.find(i => i.item_id === deleteTarget);
            return `Are you sure you want to delete "${item?.name}"? This action cannot be undone.`;
        }
        return `Delete ${selectedIds.length} item${selectedIds.length > 1 ? 's' : ''}? This action cannot be undone.`;
    };

    // ============ PROCESS HANDLERS ============
    const handleProcess = (itemId) => {
        onRunIngest?.([itemId]);
        setOpenMenuId(null);
    };

    const handleBulkProcess = () => {
        if (selectedPendingIds.length > 0) {
            onRunIngest?.(selectedPendingIds);
            setSelectedIds([]);
        }
    };

    // ============ PREVIEW HANDLER ============
    const handlePreview = (itemId) => {
        onGetUrl?.(itemId);
        setOpenMenuId(null);
    };

    // ============ MENU HANDLER ============
    const toggleMenu = (itemId) => {
        setOpenMenuId(prev => prev === itemId ? null : itemId);
    };

    // ============ RENDER ============
    return (
        <div className="kb-container">
            <KBSidebar
                tags={tags}
                activeFilter={activeFilter}
                selectedTagId={selectedTagId}
                onFilterChange={handleFilterChange}
                isCollapsed={sidebarCollapsed}
                onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
                onCreateTagClick={() => setIsTagModalOpen(true)}
                onDeleteTag={handleDeleteTag}
            />

            <main className="kb-main">
                <KBToolbar
                    breadcrumb={breadcrumb}
                    onBreadcrumbClick={navigateToBreadcrumb}
                    search={search}
                    onSearchChange={setSearch}
                    onUploadClick={() => {
                        const currentFolder = allItems.find(i => i.item_id === currentFolderId);
                        const currentTag = tags.find(t => t.tag_id === selectedTagId);

                        onUploadClick?.({
                            folderId: currentFolderId,
                            folderName: currentFolder?.name || null,
                            tagId: selectedTagId,
                            tagName: currentTag?.name || null,
                            tagColor: currentTag?.color || null,
                            isFavorite: activeFilter === 'favorites'
                        });
                    }}
                    onNewFolderClick={() => setIsFolderModalOpen(true)}
                    pendingCount={globalPendingCount}  // ← CHANGED: Use global count
                    onProcessAll={handleProcessAllClick}
                />

                <div className="kb-content">
                    {isLoading ? (
                        <div className="kb-loading">Loading...</div>
                    ) : filteredItems.length === 0 ? (
                        <KBEmptyState
                            activeFilter={activeFilter}
                            onUploadClick={() => {
                                onUploadClick?.({
                                    folderId: currentFolderId,
                                    tagId: selectedTagId,
                                    isFavorite: activeFilter === 'favorites'
                                });
                            }}
                        />
                    ) : (
                        <table className="kb-table">
                            <thead>
                                <tr>
                                    <th className="kb-th-name">Name</th>
                                    <th className="kb-th-tags">Tags</th>
                                    <th className="kb-th-date">Date</th>
                                    <th className="kb-th-size">Size</th>
                                    <th className="kb-th-status">Status</th>
                                    <th className="kb-th-actions"></th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredItems.map(item => (
                                    <KBItemRow
                                        key={item.item_id}
                                        item={item}
                                        tags={tags}
                                        isSelected={selectedIds.includes(item.item_id)}
                                        onSelect={(e) => toggleSelect(item.item_id, e)}
                                        onDoubleClick={handleItemDoubleClick}
                                        onMenuToggle={toggleMenu}
                                        isMenuOpen={openMenuId === item.item_id}
                                        menuRef={menuRef}
                                        onPreview={handlePreview}
                                        onProcess={handleProcess}
                                        onDelete={handleSingleDelete}
                                        onToggleFavorite={handleToggleFavorite}
                                        onToggleTag={handleToggleTag}
                                        onRename={handleRename}
                                    />
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <KBFloatingBar
                    selectedCount={selectedIds.length}
                    canProcess={selectedPendingIds.length > 0}
                    isProcessing={isIngesting}
                    onProcess={handleBulkProcess}
                    onDelete={handleBulkDelete}
                    onClear={clearSelection}
                />

                <footer className="kb-status-bar">
                    <span>{filteredItems.length} items</span>
                    {isIngesting && <span className="kb-processing-indicator">Processing...</span>}
                </footer>
            </main>

            <ConfirmModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="Delete Items"
                message={getDeleteMessage()}
                confirmText="Delete"
                cancelText="Cancel"
                variant="danger"
            />

            <CreateFolderModal
                isOpen={isFolderModalOpen}
                onClose={() => setIsFolderModalOpen(false)}
                onCreateFolder={handleCreateFolder}
            />

            <CreateTagModal
                isOpen={isTagModalOpen}
                onClose={() => setIsTagModalOpen(false)}
                onCreateTag={handleCreateTag}
            />

            {showProcessAllModal && (
                <div className="kb-modal-overlay" onClick={() => setShowProcessAllModal(false)}>
                    <div className="kb-modal" onClick={e => e.stopPropagation()}>
                        <h3>Process All Documents</h3>
                        <p>
                            <strong>{globalPendingCount}</strong> document{globalPendingCount > 1 ? 's' : ''} will be processed for AI chat.
                        </p>
                        <p className="kb-modal-note">This may take a few minutes.</p>
                        <div className="kb-modal-actions">
                            <button
                                className="kb-modal-btn secondary"
                                onClick={() => setShowProcessAllModal(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className="kb-modal-btn primary"
                                onClick={handleConfirmProcessAll}
                            >
                                Process {globalPendingCount} Document{globalPendingCount > 1 ? 's' : ''}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default KnowledgeBase;