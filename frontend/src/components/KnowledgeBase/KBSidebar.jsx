// components/KnowledgeBase/KBSidebar.jsx
import React from 'react';
import './KBSidebar.css';

const KBSidebar = ({
    tags = [],
    activeFilter,
    selectedTagId,
    onFilterChange,
    isCollapsed,
    onToggleCollapse,
    onCreateTagClick,
    onDeleteTag
}) => {
    return (
        <aside className={`kb-sidebar ${isCollapsed ? 'collapsed' : ''}`}>
            <div className="kb-sidebar-header">
                {!isCollapsed && <span className="kb-sidebar-title">Library</span>}
                <button className="kb-sidebar-toggle" onClick={onToggleCollapse}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d={isCollapsed ? "M9 18L15 12L9 6" : "M15 18L9 12L15 6"} strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>
            </div>

            <div className="kb-sidebar-content">
                {/* Quick Access */}
                <div className="kb-sidebar-section">
                    <div
                        className={`kb-sidebar-item ${activeFilter === 'favorites' ? 'active' : ''}`}
                        onClick={() => onFilterChange('favorites')}
                        title="Favorites"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill={activeFilter === 'favorites' ? '#FFD60A' : 'none'} stroke="#FFD60A" strokeWidth="1.5">
                            <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                        </svg>
                        {!isCollapsed && <span>Favorites</span>}
                    </div>

                    <div
                        className={`kb-sidebar-item ${activeFilter === 'all' ? 'active' : ''}`}
                        onClick={() => onFilterChange('all')}
                        title="All Documents"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z" />
                        </svg>
                        {!isCollapsed && <span>All Documents</span>}
                    </div>

                    <div
                        className={`kb-sidebar-item ${activeFilter === 'recent' ? 'active' : ''}`}
                        onClick={() => onFilterChange('recent')}
                        title="Recent"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 6V12L16 14" />
                        </svg>
                        {!isCollapsed && <span>Recent</span>}
                    </div>
                </div>

                {/* Tags Section */}
                {!isCollapsed && (
                    <div className="kb-sidebar-section">
                        <div className="kb-sidebar-section-header">
                            <span>Tags</span>
                            <button className="kb-add-btn" title="Add Tag" onClick={onCreateTagClick}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M12 5V19M5 12H19" />
                                </svg>
                            </button>
                        </div>

                        {tags.map(tag => (
                            <button
                                key={tag.tag_id}
                                className={`kb-sidebar-item ${selectedTagId === tag.tag_id ? 'active' : ''}`}
                                onClick={() => onFilterChange('tag', tag.tag_id)}
                            >
                                <span className="kb-tag-dot" style={{ backgroundColor: tag.color }}></span>
                                <span className="sidebar-item-label">{tag.name}</span>
                                <span className="sidebar-item-count">{tag.item_count || 0}</span>

                                {/* Delete button - muncul saat hover */}
                                <button
                                    className="kb-tag-delete-btn"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDeleteTag?.(tag.tag_id);
                                    }}
                                    title="Delete tag"
                                >
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                        <path d="M18 6L6 18M6 6L18 18" />
                                    </svg>
                                </button>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </aside>
    );
};

export default KBSidebar;