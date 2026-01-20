// components/KnowledgeBase/KBToolbar.jsx
import React from 'react';
import './KBToolbar.css';

const KBToolbar = ({
    breadcrumb = [],
    onBreadcrumbClick,
    search,
    onSearchChange,
    onUploadClick,
    onNewFolderClick,
    pendingCount = 0,
    onProcessAll
}) => {
    return (
        <header className="kb-toolbar">
            <div className="kb-toolbar-left">
                {/* Breadcrumb */}
                <nav className="kb-breadcrumb">
                    {breadcrumb.map((crumb, index) => (
                        <React.Fragment key={crumb.id || 'root'}>
                            {index > 0 && <span className="kb-breadcrumb-sep">/</span>}
                            <button 
                                className={`kb-breadcrumb-item ${index === breadcrumb.length - 1 ? 'current' : ''}`}
                                onClick={() => onBreadcrumbClick(index)}
                            >
                                {crumb.name}
                            </button>
                        </React.Fragment>
                    ))}
                </nav>
            </div>

            <div className="kb-toolbar-right">
                {/* Search */}
                <input
                    type="text"
                    placeholder="Search"
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="kb-search-input"
                />

                {/* Process All Button - only show if pending > 0 */}
                {pendingCount > 0 && (
                    <button 
                        className="kb-toolbar-btn process-all" 
                        onClick={onProcessAll}
                        title={`Process ${pendingCount} pending documents`}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M13 2L4.09344 12.6879C3.74463 13.1064 3.57023 13.3157 3.56756 13.4925C3.56524 13.6461 3.63372 13.7923 3.75324 13.8889C3.89073 14 4.16316 14 4.70802 14H12L11 22L19.9066 11.3121C20.2554 10.8936 20.4298 10.6843 20.4324 10.5075C20.4348 10.3539 20.3663 10.2077 20.2468 10.1111C20.1093 10 19.8368 10 19.292 10H12L13 2Z"/>
                        </svg>
                        Process All ({pendingCount})
                    </button>
                )}

                {/* New Folder Button */}
                <button className="kb-toolbar-btn" onClick={onNewFolderClick} title="New Folder">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M12 10V16M9 13H15"/>
                        <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z"/>
                    </svg>
                </button>

                {/* Upload Button */}
                <button className="kb-toolbar-btn primary" onClick={onUploadClick}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 16V4M12 4L8 8M12 4L16 8"/>
                        <path d="M4 17V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V17"/>
                    </svg>
                    Upload
                </button>
            </div>
        </header>
    );
};

export default KBToolbar;