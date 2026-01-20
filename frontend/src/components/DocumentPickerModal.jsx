// components/DocumentPickerModal.jsx
import React, { useState, useEffect } from 'react';
import { getDocuments, getTags } from '../services/explorer.api';
import './DocumentPickerModal.css';

// Icons matching KnowledgeBase style exactly
const getItemIcon = (type) => {
    if (type === 'folder') {
        return (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#5AC8FA" stroke="none">
                <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z" />
            </svg>
        );
    }
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#86868b" strokeWidth="1.5">
            <path d="M14 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V8L14 2Z" />
            <path d="M14 2V8H20" />
        </svg>
    );
};

const DocumentPickerModal = ({ isOpen, onClose, selectedIds = [], 
    onSave }) => {
    const [items, setItems] = useState([]);
    const [tags, setTags] = useState([]);
    const [localSelected, setLocalSelected] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentFolderId, setCurrentFolderId] = useState(null);
    const [activeView, setActiveView] = useState('all');
    const [activeTagId, setActiveTagId] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [breadcrumb, setBreadcrumb] = useState([]);
    const [allDocumentsCache, setAllDocumentsCache] = useState({}); // Cache for selected lookup

    useEffect(() => {
        if (isOpen) {
            setLocalSelected([...selectedIds]);
            loadTags();
            loadDocuments(null, 'all');
            loadAllDocumentsForCache(); // Load all docs for selected view
        }
    }, [isOpen, selectedIds]);

    const loadTags = async () => {
        try {
            const result = await getTags();
            setTags(result || []);
        } catch (err) {
            console.error('Failed to load tags:', err);
        }
    };

    // Load ALL documents recursively for 'Selected' view cache
    const loadAllDocumentsForCache = async () => {
        try {
            // First load root level
            const result = await getDocuments({});
            const docs = result.documents || result || [];
            const cache = {};
            const foldersToCheck = [];

            docs.forEach(doc => {
                if ((doc.type === 'file' || doc.type === 'image') && doc.status === 'completed') {
                    cache[doc.document_id] = doc;
                } else if (doc.type === 'folder') {
                    foldersToCheck.push(doc.document_id);
                }
            });

            // Recursively load from all folders
            for (const folderId of foldersToCheck) {
                try {
                    const subResult = await getDocuments({ parentId: folderId });
                    const subDocs = subResult.documents || subResult || [];
                    subDocs.forEach(doc => {
                        if ((doc.type === 'file' || doc.type === 'image') && doc.status === 'completed') {
                            cache[doc.document_id] = doc;
                        } else if (doc.type === 'folder') {
                            foldersToCheck.push(doc.document_id); // Add nested folders
                        }
                    });
                } catch (err) {
                    console.error('Failed to load subfolder:', folderId, err);
                }
            }

            setAllDocumentsCache(cache);
            console.log('Cache loaded:', Object.keys(cache).length, 'documents');
        } catch (err) {
            console.error('Failed to load docs cache:', err);
        }
    };

    const loadDocuments = async (folderId = null, view = 'all', tagId = null) => {
        setIsLoading(true);
        try {
            let params = { parentId: folderId };

            if (view === 'favorites') {
                params.isFavorite = true;
            } else if (view === 'tag' && tagId) {
                params.tagId = tagId;
            }

            const result = await getDocuments(params);
            const docs = result.documents || result || [];

            // Only show folders and files that are ready (completed/ingested)
            // V4: Also include image type for standalone images
            const filteredItems = docs.filter(d =>
                d.type === 'folder' || 
                ((d.type === 'file' || d.type === 'image') && d.status === 'completed')
            );

            setItems(filteredItems);
            setCurrentFolderId(folderId);
            setActiveView(view);
            setActiveTagId(tagId);

            if (folderId === null) {
                setBreadcrumb([]);
            }
        } catch (err) {
            console.error('Failed to load documents:', err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleSelect = (docId, isFolder, docObject = null) => {
        if (isFolder) return;

        setLocalSelected(prev => {
            const isRemoving = prev.includes(docId);
            if (isRemoving) {
                return prev.filter(id => id !== docId);
            } else {
                return [...prev, docId];
            }
        });

        // Also update the cache with the doc object for Selected view
        if (docObject && !allDocumentsCache[docId]) {
            setAllDocumentsCache(prev => ({
                ...prev,
                [docId]: docObject
            }));
        }
    };

    const handleSelectAll = () => {
        const fileItems = items.filter(i => i.type === 'file');
        const fileIds = fileItems.map(d => d.document_id);
        const allSelected = fileIds.every(id => localSelected.includes(id));

        if (allSelected) {
            setLocalSelected(prev => prev.filter(id => !fileIds.includes(id)));
        } else {
            setLocalSelected(prev => [...new Set([...prev, ...fileIds])]);

            // Cache all file objects for Selected view
            const newCache = {};
            fileItems.forEach(file => {
                newCache[file.document_id] = file;
            });
            setAllDocumentsCache(prev => ({ ...prev, ...newCache }));
        }
    };

    const handleApply = () => {
        onSave(localSelected);
        onClose();
    };

    const handleClear = () => {
        setLocalSelected([]);
    };

    const handleFolderClick = (folder) => {
        setBreadcrumb(prev => [...prev, { id: folder.document_id, name: folder.document_name }]);
        loadDocuments(folder.document_id, 'folder');
    };

    const handleNavClick = (view, tagId = null) => {
        setBreadcrumb([]);
        setCurrentFolderId(null);
        loadDocuments(null, view, tagId);
    };

    const handleBreadcrumbClick = (index) => {
        if (index === -1) {
            setBreadcrumb([]);
            loadDocuments(null, activeView, activeTagId);
        } else {
            const newBreadcrumb = breadcrumb.slice(0, index + 1);
            setBreadcrumb(newBreadcrumb);
            loadDocuments(newBreadcrumb[index].id, 'folder');
        }
    };

    // Filter items based on search and selected view
    let filteredItems;

    // When 'selected' view is active, get items from cache
    if (activeView === 'selected') {
        filteredItems = localSelected
            .map(id => allDocumentsCache[id])
            .filter(Boolean)
            .filter(item => item.document_name?.toLowerCase().includes(searchQuery.toLowerCase()));
    } else {
        filteredItems = items.filter(item =>
            item.document_name?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }

    const folders = activeView === 'selected' ? [] : filteredItems.filter(i => i.type === 'folder');
    const files = filteredItems.filter(i => i.type === 'file' || i.type === 'image');

    // Get tags for an item (matching KB logic)
    const getItemTags = (item) => {
        if (!item.tags || !Array.isArray(item.tags)) return [];
        return item.tags.map(tagId => tags.find(t => t.tag_id === tagId)).filter(Boolean);
    };

    if (!isOpen) return null;

    return (
        <div className="picker-overlay" onClick={onClose}>
            <div className="picker-modal" onClick={e => e.stopPropagation()}>
                {/* Header */}
                <div className="picker-header">
                    <h3>Select Documents</h3>
                    <button className="picker-close" onClick={onClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <div className="picker-body">
                    {/* Sidebar - matching KB sidebar */}
                    <div className="picker-sidebar">
                        <div className="picker-nav-section">
                            <button
                                className={`picker-nav-item ${activeView === 'favorites' ? 'active' : ''}`}
                                onClick={() => handleNavClick('favorites')}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill={activeView === 'favorites' ? '#fff' : 'none'} stroke={activeView === 'favorites' ? '#fff' : '#FFD60A'} strokeWidth="1.5">
                                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                                </svg>
                                <span>Favorites</span>
                            </button>
                            <button
                                className={`picker-nav-item ${activeView === 'all' ? 'active' : ''}`}
                                onClick={() => handleNavClick('all')}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill={activeView === 'all' ? '#fff' : '#5AC8FA'} stroke="none">
                                    <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z" />
                                </svg>
                                <span>All Documents</span>
                            </button>
                            <button
                                className={`picker-nav-item ${activeView === 'recent' ? 'active' : ''}`}
                                onClick={() => handleNavClick('recent')}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={activeView === 'recent' ? '#fff' : '#86868b'} strokeWidth="1.5">
                                    <circle cx="12" cy="12" r="10" />
                                    <polyline points="12 6 12 12 16 14" />
                                </svg>
                                <span>Recent</span>
                            </button>
                            <button
                                className={`picker-nav-item ${activeView === 'selected' ? 'active' : ''}`}
                                onClick={() => setActiveView('selected')}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={activeView === 'selected' ? '#fff' : '#34C759'} strokeWidth="2">
                                    <path d="M20 6L9 17L4 12" />
                                </svg>
                                <span>Selected</span>
                                {localSelected.length > 0 && (
                                    <span className="picker-nav-badge">{localSelected.length}</span>
                                )}
                            </button>
                        </div>

                        {/* Tags */}
                        {tags.length > 0 && (
                            <div className="picker-nav-section">
                                <div className="picker-nav-title">TAGS</div>
                                {tags.map(tag => (
                                    <button
                                        key={tag.tag_id}
                                        className={`picker-nav-item ${activeView === 'tag' && activeTagId === tag.tag_id ? 'active' : ''}`}
                                        onClick={() => handleNavClick('tag', tag.tag_id)}
                                    >
                                        <span
                                            className="picker-tag-dot"
                                            style={{ backgroundColor: tag.color || '#007aff' }}
                                        />
                                        <span>{tag.name}</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Main Content */}
                    <div className="picker-content">
                        {/* Search - no icon, full width */}
                        <div className="picker-search">
                            <input
                                type="text"
                                placeholder="Search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>

                        {/* Breadcrumb */}
                        {breadcrumb.length > 0 && (
                            <div className="picker-breadcrumb">
                                <button onClick={() => handleBreadcrumbClick(-1)}>
                                    All Documents
                                </button>
                                {breadcrumb.map((item, idx) => (
                                    <React.Fragment key={item.id}>
                                        <span className="picker-breadcrumb-sep">/</span>
                                        <button onClick={() => handleBreadcrumbClick(idx)}>
                                            {item.name}
                                        </button>
                                    </React.Fragment>
                                ))}
                            </div>
                        )}

                        {/* Table - matching KB table structure */}
                        <div className="picker-table-wrapper">
                            {isLoading ? (
                                <div className="picker-empty">Loading...</div>
                            ) : filteredItems.length === 0 ? (
                                <div className="picker-empty">
                                    <svg width="48" height="48" viewBox="0 0 24 24" fill="#e5e5e5" stroke="none">
                                        <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z" />
                                    </svg>
                                    <p>No documents found</p>
                                </div>
                            ) : (
                                <table className="picker-table">
                                    <thead>
                                        <tr>
                                            <th className="picker-th-check">
                                                <input
                                                    type="checkbox"
                                                    checked={files.length > 0 && files.every(f => localSelected.includes(f.document_id))}
                                                    onChange={handleSelectAll}
                                                    disabled={files.length === 0}
                                                />
                                            </th>
                                            <th className="picker-th-name">Name</th>
                                            <th className="picker-th-tags">Tags</th>
                                            <th className="picker-th-type">Type</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {/* Folders */}
                                        {folders.map(folder => (
                                            <tr
                                                key={folder.document_id}
                                                className="picker-item-row"
                                                onDoubleClick={() => handleFolderClick(folder)}
                                            >
                                                <td className="picker-cell-check"></td>
                                                <td className="picker-cell-name">
                                                    <div className="picker-name-wrapper">
                                                        <span className="picker-item-icon">{getItemIcon('folder')}</span>
                                                        <button
                                                            className="picker-folder-link"
                                                            onClick={() => handleFolderClick(folder)}
                                                        >
                                                            {folder.document_name}
                                                        </button>
                                                    </div>
                                                </td>
                                                <td className="picker-cell-tags"></td>
                                                <td className="picker-cell-type">Folder</td>
                                            </tr>
                                        ))}

                                        {/* Files */}
                                        {files.map(file => {
                                            const itemTags = getItemTags(file);
                                            return (
                                                <tr
                                                    key={file.document_id}
                                                    className={`picker-item-row ${localSelected.includes(file.document_id) ? 'selected' : ''}`}
                                                    onClick={() => handleToggleSelect(file.document_id, false, file)}
                                                >
                                                    <td className="picker-cell-check">
                                                        <input
                                                            type="checkbox"
                                                            checked={localSelected.includes(file.document_id)}
                                                            onChange={() => handleToggleSelect(file.document_id, false, file)}
                                                            onClick={e => e.stopPropagation()}
                                                        />
                                                    </td>
                                                    <td className="picker-cell-name">
                                                        <div className="picker-name-wrapper">
                                                            <span className="picker-item-icon">{getItemIcon('file')}</span>
                                                            <span className="picker-item-name">{file.document_name}</span>
                                                            {file.is_favorite && (
                                                                <svg className="picker-fav-star" width="14" height="14" viewBox="0 0 24 24" fill="#FFD60A" stroke="#FFD60A" strokeWidth="1.5">
                                                                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                                                                </svg>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="picker-cell-tags">
                                                        <div className="picker-tags-wrapper">
                                                            {itemTags.slice(0, 2).map(tag => (
                                                                <span
                                                                    key={tag.tag_id}
                                                                    className="picker-tag-badge"
                                                                    style={{
                                                                        backgroundColor: tag.color + '20',
                                                                        color: tag.color
                                                                    }}
                                                                >
                                                                    {tag.name}
                                                                </span>
                                                            ))}
                                                            {itemTags.length > 2 && (
                                                                <span className="picker-tag-more">+{itemTags.length - 2}</span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="picker-cell-type">
                                                        {file.document_name?.split('.').pop()?.toUpperCase()}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            )}

                            {/* Debug info for Selected view */}
                        
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="picker-footer">
                    <span className="picker-count">
                        {localSelected.length} document{localSelected.length !== 1 ? 's' : ''} selected
                    </span>
                    <div className="picker-actions">
                        <button className="picker-btn secondary" onClick={handleClear}>Clear</button>
                        <button className="picker-btn primary" onClick={handleApply}>Apply</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DocumentPickerModal;
