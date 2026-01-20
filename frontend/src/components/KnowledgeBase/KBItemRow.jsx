import React, { useState, useEffect, useRef } from 'react';

const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
};

const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const getItemIcon = (type) => {
    if (type === 'folder') {
        return (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#5AC8FA" stroke="none">
                <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z" />
            </svg>
        );
    }
    if (type === 'note') {
        return (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF9500" strokeWidth="1.5">
                <path d="M14 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V8L14 2Z" />
                <path d="M14 2V8H20" />
                <path d="M8 13H16M8 17H12" />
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

const KBItemRow = ({
    item,
    isSelected,
    onSelect,
    onDoubleClick,
    onMenuToggle,
    isMenuOpen,
    menuRef,
    onPreview,
    onProcess,
    onDelete,
    onToggleFavorite,
    onToggleTag,
    onRename,  // NEW prop
    tags = [],
    allTags = []
}) => {
    const [showTagSubmenu, setShowTagSubmenu] = useState(false);
    const [isEditing, setIsEditing] = useState(false);  // NEW
    const [editName, setEditName] = useState(item.name);  // NEW
    const inputRef = useRef(null);  // NEW
    
    const itemTags = item.tags?.map(tagId => tags.find(t => t.tag_id === tagId)).filter(Boolean) || [];

    // Reset submenu when menu closes
    useEffect(() => {
        if (!isMenuOpen) {
            setShowTagSubmenu(false);
        }
    }, [isMenuOpen]);

    // Focus input when editing starts
    useEffect(() => {
        if (isEditing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [isEditing]);

    // Sync editName with item.name when item changes
    useEffect(() => {
        setEditName(item.name);
    }, [item.name]);

    // Handle save
    const handleSave = () => {
        const trimmedName = editName.trim();
        if (trimmedName && trimmedName !== item.name) {
            onRename?.(item.item_id, trimmedName);
        } else {
            setEditName(item.name); // Reset if empty or unchanged
        }
        setIsEditing(false);
    };

    // Handle key press
    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleSave();
        } else if (e.key === 'Escape') {
            setEditName(item.name);
            setIsEditing(false);
        }
    };

    // Start editing
    const startRename = (e) => {
        e.stopPropagation();
        setIsEditing(true);
        onMenuToggle(null); // Close menu
    };

    return (
        // <tr
        //     className={`kb-item-row ${isSelected ? 'selected' : ''}`}
        //     onClick={onSelect}
        //     onDoubleClick={() => !isEditing && onDoubleClick(item)}
        // >

        <tr
    className={`kb-item-row ${isSelected ? 'selected' : ''} ${item.isUploading ? 'uploading' : ''}`}
    onClick={item.isUploading ? undefined : onSelect}
    onDoubleClick={() => !isEditing && !item.isUploading && onDoubleClick(item)}
>

            <td className="kb-cell-name">
                <div className="kb-name-wrapper">
                    <span className="kb-item-icon">{getItemIcon(item.type)}</span>
                    
                    {/* Editable name */}
                    {isEditing ? (
                        <input
                            ref={inputRef}
                            type="text"
                            className="kb-rename-input"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onBlur={handleSave}
                            onKeyDown={handleKeyDown}
                            onClick={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                        />
                    ) : (
                        <span className="kb-item-name">{item.name}</span>
                    )}
                    
                    <button
                        className={`kb-favorite-btn ${item.is_favorite ? 'active' : ''}`}
                        onClick={(e) => onToggleFavorite(item.item_id, e)}
                        title={item.is_favorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24"
                            fill={item.is_favorite ? '#FFD60A' : 'none'}
                            stroke={item.is_favorite ? '#FFD60A' : '#c7c7cc'}
                            strokeWidth="1.5"
                        >
                            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                        </svg>
                    </button>

                    {item.type === 'folder' && (
                        <button
                            className="kb-open-folder-btn"
                            onClick={(e) => { e.stopPropagation(); onDoubleClick(item); }}
                            title="Open folder"
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M9 18L15 12L9 6" />
                            </svg>
                        </button>
                    )}
                </div>
            </td>
            <td className="kb-cell-tags">
                <div className="kb-tags-wrapper">
                    {itemTags.slice(0, 2).map(tag => (
                        <span
                            key={tag.tag_id}
                            className="kb-tag-badge"
                            style={{ backgroundColor: tag.color + '20', color: tag.color }}
                        >
                            {tag.name}
                        </span>
                    ))}
                    {itemTags.length > 2 && (
                        <span className="kb-tag-more">+{itemTags.length - 2}</span>
                    )}
                </div>
            </td>
            <td className="kb-cell-date">{formatDate(item.created_at)}</td>
            <td className="kb-cell-size">
                {item.type === 'folder' ? `${item.children_count} items` : formatFileSize(item.file_size)}
            </td>
            <td className="kb-cell-status">
                {/* {item.type !== 'folder' && (
                    <span className={`kb-status-pill ${item.status || 'parsed'}`}>
                        {item.status === 'completed' ? 'Ready' : item.status === 'parsed' ? 'Pending' : 'Processing'}
                    </span>
                )} */}
                {item.type !== 'folder' && (
    <span className={`kb-status-pill ${item.isUploading ? 'uploading' : (item.status || 'parsed')}`}>
        {item.isUploading ? 'Uploading...' :
         item.status === 'completed' ? 'Ready' : 
         item.status === 'parsed' ? 'Pending' : 'Processing'}
    </span>
)}

            </td>
            <td className="kb-cell-actions">
                <div className="kb-row-actions" ref={isMenuOpen ? menuRef : null}>
                    <button className="kb-menu-btn" onClick={(e) => { e.stopPropagation(); onMenuToggle(item.item_id); setShowTagSubmenu(false); }}>
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <circle cx="8" cy="3" r="1.5" fill="currentColor" />
                            <circle cx="8" cy="8" r="1.5" fill="currentColor" />
                            <circle cx="8" cy="13" r="1.5" fill="currentColor" />
                        </svg>
                    </button>

                    {isMenuOpen && (
                        <div className="kb-dropdown-menu">
                            {/* RENAME BUTTON - NEW */}
                            <button className="kb-dropdown-item" onClick={startRename}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>
                                </svg>
                                Rename
                            </button>

                            {/* Tags Submenu */}
                            <div
                                className={`kb-dropdown-item has-submenu ${showTagSubmenu ? 'active' : ''}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowTagSubmenu(!showTagSubmenu);
                                }}
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M20.59 13.41L13.42 20.58C13.2343 20.766 13.0137 20.9135 12.7709 21.0141C12.5281 21.1148 12.2678 21.1666 12.005 21.1666C11.7422 21.1666 11.4819 21.1148 11.2391 21.0141C10.9963 20.9135 10.7757 20.766 10.59 20.58L2 12V2H12L20.59 10.59C20.9625 10.9647 21.1716 11.4716 21.1716 12C21.1716 12.5284 20.9625 13.0353 20.59 13.41Z" />
                                    <circle cx="7" cy="7" r="1.5" />
                                </svg>
                                <span>Tags</span>
                                <svg className="submenu-arrow" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M9 18L15 12L9 6" />
                                </svg>

                                {showTagSubmenu && (
                                    <div className="kb-submenu" onClick={(e) => e.stopPropagation()}>
                                        {tags.length === 0 ? (
                                            <div className="kb-submenu-empty">No tags yet</div>
                                        ) : (
                                            tags.map(tag => {
                                                const isAssigned = item.tags?.includes(tag.tag_id);
                                                return (
                                                    <button
                                                        key={tag.tag_id}
                                                        className={`kb-submenu-item ${isAssigned ? 'checked' : ''}`}
                                                        onClick={(e) => { 
                                                            e.stopPropagation(); 
                                                            onToggleTag(item.item_id, tag.tag_id, e); 
                                                        }}
                                                    >
                                                        <span className="tag-dot" style={{ backgroundColor: tag.color }}></span>
                                                        <span>{tag.name}</span>
                                                        {isAssigned && (
                                                            <svg className="check-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                                <path d="M20 6L9 17L4 12" />
                                                            </svg>
                                                        )}
                                                    </button>
                                                );
                                            })
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="kb-dropdown-divider"></div>

                            {item.type !== 'folder' && (
                                <>
                                    <button className="kb-dropdown-item" onClick={(e) => { e.stopPropagation(); onPreview(item.item_id); }}>
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                            <path d="M2 12C2 12 5 5 12 5C19 5 22 12 22 12C22 12 19 19 12 19C5 19 2 12 2 12Z" />
                                            <circle cx="12" cy="12" r="3" />
                                        </svg>
                                        Preview
                                    </button>
                                    {item.status === 'parsed' && (
                                        <button className="kb-dropdown-item" onClick={(e) => { e.stopPropagation(); onProcess(item.item_id); }}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                                <path d="M13 2L4.09344 12.6879C3.74463 13.1064 3.57023 13.3157 3.56756 13.4925C3.56524 13.6461 3.63372 13.7923 3.75324 13.8889C3.89073 14 4.16316 14 4.70802 14H12L11 22L19.9066 11.3121C20.2554 10.8936 20.4298 10.6843 20.4324 10.5075C20.4348 10.3539 20.3663 10.2077 20.2468 10.1111C20.1093 10 19.8368 10 19.292 10H12L13 2Z" />
                                            </svg>
                                            Process
                                        </button>
                                    )}
                                    <div className="kb-dropdown-divider"></div>
                                </>
                            )}

                            <button className="kb-dropdown-item danger" onClick={(e) => { e.stopPropagation(); onDelete(item.item_id); }}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                    <path d="M3 6H5H21" />
                                    <path d="M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z" />
                                </svg>
                                Delete
                            </button>
                        </div>
                    )}
                </div>
            </td>
        </tr>
    );
};

export default KBItemRow;