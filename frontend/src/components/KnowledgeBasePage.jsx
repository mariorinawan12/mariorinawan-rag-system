import React, { useState, useMemo, useRef, useEffect } from 'react';
import './KnowledgeBasePage.css';
import ConfirmModal from './ConfirmModal';

const KnowledgeBasePage = ({ 
    documents = [], 
    onUploadClick, 
    onDeleteFiles, 
    onGetUrl, 
    onRunIngest, 
    isIngesting 
}) => {
    const [search, setSearch] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const menuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredDocs = useMemo(() => {
        const docsArray = Array.isArray(documents) ? documents : [];
        return docsArray.filter(doc =>
            doc?.document_name?.toLowerCase().includes(search.toLowerCase())
        );
    }, [documents, search]);

    const selectedPendingIds = useMemo(() => {
        return selectedIds.filter(id => {
            const doc = documents.find(d => d.document_id === id);
            return doc && doc.status === 'parsed';
        });
    }, [selectedIds, documents]);

    const toggleSelect = (id) => {
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
        );
    };

    const handleBulkIngest = () => {
        if (selectedPendingIds.length > 0) {
            onRunIngest(selectedPendingIds);
            setSelectedIds([]);
        }
    };

    const handleBulkDelete = () => {
        setDeleteTarget(null);
        setDeleteModalOpen(true);
    };

    const handleSingleDelete = (docId) => {
        setDeleteTarget(docId);
        setDeleteModalOpen(true);
        setOpenMenuId(null);
    };

    const confirmDelete = () => {
        if (deleteTarget === null) {
            onDeleteFiles(selectedIds);
            setSelectedIds([]);
        } else {
            onDeleteFiles([deleteTarget]);
            setSelectedIds(prev => prev.filter(id => id !== deleteTarget));
        }
        setDeleteTarget(null);
    };

    const handleSingleIngest = (docId) => {
        onRunIngest([docId]);
        setOpenMenuId(null);
    };

    const handlePreview = (docId) => {
        onGetUrl(docId);
        setOpenMenuId(null);
    };

    const toggleMenu = (e, docId) => {
        e.stopPropagation();
        setOpenMenuId(prev => prev === docId ? null : docId);
    };

    const clearSelection = () => {
        setSelectedIds([]);
    };

    const getDeleteMessage = () => {
        if (deleteTarget === null) {
            return `Are you sure you want to delete ${selectedIds.length} document${selectedIds.length > 1 ? 's' : ''}? This action cannot be undone.`;
        }
        const doc = documents.find(d => d.document_id === deleteTarget);
        return `Are you sure you want to delete "${doc?.document_name}"? This action cannot be undone.`;
    };

    return (
        <div className="finder-container">
            <main className="finder-main">
                <header className="finder-toolbar">
                    <div className="toolbar-left">
                        <span className="current-folder-name">Knowledge Base</span>
                    </div>

                    <div className="toolbar-right">
                        <div className="mac-search-field">
                            <span className="search-icon-mac">
                                <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
                                    <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1.007 1.007 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0z" />
                                </svg>
                            </span>
                            <input
                                type="text"
                                placeholder="Search"
                                className="mac-input-clean"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <button className="mac-btn-primary" onClick={onUploadClick}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style={{ marginRight: '6px' }}>
                                <path d="M12 16V4M12 4L8 8M12 4L16 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                <path d="M4 17V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                            </svg>
                            Upload
                        </button>
                    </div>
                </header>

                <div className="finder-content-wrapper">
                    <table className="finder-table">
                        <thead>
                            <tr>
                                <th style={{ width: '40%' }}>Name</th>
                                <th style={{ width: '20%' }}>Date Modified</th>
                                <th style={{ width: '20%' }}>Status</th>
                                <th style={{ width: '20%', textAlign: 'right', paddingRight: '20px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredDocs.map(doc => (
                                <tr
                                    key={doc.document_id}
                                    className={selectedIds.includes(doc.document_id) ? 'selected' : ''}
                                    onClick={() => toggleSelect(doc.document_id)}
                                >
                                    <td className="file-name">
                                        <div className="file-name-wrapper">
                                            <span className="file-icon">
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                                                    <path d="M14 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V8L14 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                    <path d="M14 2V8H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                </svg>
                                            </span>
                                            {doc.document_name}
                                        </div>
                                    </td>
                                    <td className="file-date">
                                        {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : '-'}
                                    </td>
                                    <td>
                                        <span className={`status-pill ${doc.status || 'parsed'}`}>
                                            {doc.status === 'completed' ? 'Ready' : 
                                             doc.status === 'parsed' ? 'Uploaded' : 'Processing'}
                                        </span>
                                    </td>
                                    <td className="actions-cell">
                                        <div className="row-actions" ref={openMenuId === doc.document_id ? menuRef : null}>
                                            <button
                                                className="row-menu-btn"
                                                onClick={(e) => toggleMenu(e, doc.document_id)}
                                            >
                                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                                    <circle cx="8" cy="3" r="1.5" fill="currentColor"/>
                                                    <circle cx="8" cy="8" r="1.5" fill="currentColor"/>
                                                    <circle cx="8" cy="13" r="1.5" fill="currentColor"/>
                                                </svg>
                                            </button>
                                            
                                            {openMenuId === doc.document_id && (
                                                <div className="dropdown-menu">
                                                    {doc.status === 'parsed' && (
                                                        <button 
                                                            className="dropdown-item"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleSingleIngest(doc.document_id);
                                                            }}
                                                        >
                                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                                                <path d="M13 2L4.09344 12.6879C3.74463 13.1064 3.57023 13.3157 3.56756 13.4925C3.56524 13.6461 3.63372 13.7923 3.75324 13.8889C3.89073 14 4.16316 14 4.70802 14H12L11 22L19.9066 11.3121C20.2554 10.8936 20.4298 10.6843 20.4324 10.5075C20.4348 10.3539 20.3663 10.2077 20.2468 10.1111C20.1093 10 19.8368 10 19.292 10H12L13 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            </svg>
                                                            Process for Chat
                                                        </button>
                                                    )}
                                                    <button 
                                                        className="dropdown-item"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handlePreview(doc.document_id);
                                                        }}
                                                    >
                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                                            <path d="M2 12C2 12 5 5 12 5C19 5 22 12 22 12C22 12 19 19 12 19C5 19 2 12 2 12Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5"/>
                                                        </svg>
                                                        Preview
                                                    </button>
                                                    <div className="dropdown-divider"></div>
                                                    <button 
                                                        className="dropdown-item danger"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleSingleDelete(doc.document_id);
                                                        }}
                                                    >
                                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                                            <path d="M3 6H5H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                            <path d="M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                                        </svg>
                                                        Delete
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            <tr className="spacer-row">
                                <td colSpan="4"></td>
                            </tr>
                        </tbody>
                    </table>

                    {filteredDocs.length === 0 && (
                        <div className="finder-empty-overlay">
                            <div className="empty-icon">
                                <svg width="48" height="48" viewBox="0 0 24 24" fill="none">
                                    <path d="M14 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V8L14 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    <path d="M14 2V8H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                </svg>
                            </div>
                            <span>No Documents Found</span>
                            <p className="empty-hint">Upload your first document to get started</p>
                        </div>
                    )}
                </div>

                {selectedIds.length > 0 && (
                    <div className="floating-action-bar">
                        <div className="fab-content">
                            <div className="fab-selection-info">
                                <span className="fab-check-icon">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                        <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </span>
                                <span className="fab-count">{selectedIds.length} selected</span>
                            </div>
                            
                            <div className="fab-actions">
                                {selectedPendingIds.length > 0 && (
                                    <button 
                                        className="fab-btn process"
                                        onClick={handleBulkIngest}
                                        disabled={isIngesting}
                                    >
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                            <path d="M13 2L4.09344 12.6879C3.74463 13.1064 3.57023 13.3157 3.56756 13.4925C3.56524 13.6461 3.63372 13.7923 3.75324 13.8889C3.89073 14 4.16316 14 4.70802 14H12L11 22L19.9066 11.3121C20.2554 10.8936 20.4298 10.6843 20.4324 10.5075C20.4348 10.3539 20.3663 10.2077 20.2468 10.1111C20.1093 10 19.8368 10 19.292 10H12L13 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                        </svg>
                                        {isIngesting ? 'Processing...' : 'Process'}
                                    </button>
                                )}
                                <button 
                                    className="fab-btn delete"
                                    onClick={handleBulkDelete}
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                                        <path d="M3 6H5H21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                        <path d="M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                    Delete
                                </button>
                            </div>
                            
                            <button className="fab-clear" onClick={clearSelection}>
                                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                                    <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                )}

                <footer className="finder-status-bar">
                    {filteredDocs.length} items
                    {isIngesting && <span className="ingest-loader"> • Processing documents...</span>}
                </footer>
            </main>

            <ConfirmModal
                isOpen={deleteModalOpen}
                onClose={() => setDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                title="Delete Documents"
                message={getDeleteMessage()}
                confirmText="Delete"
                cancelText="Cancel"
                variant="danger"
            />
        </div>
    );
};

export default KnowledgeBasePage;