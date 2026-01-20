// components/KnowledgeBase/KBEmptyState.jsx
import React from 'react';

const KBEmptyState = ({ activeFilter, onUploadClick }) => {
    const getMessage = () => {
        switch (activeFilter) {
            case 'favorites':
                return { title: 'No Favorites', subtitle: 'Star items to see them here' };
            case 'recent':
                return { title: 'No Recent Items', subtitle: 'Items you open will appear here' };
            case 'tag':
                return { title: 'No Items with This Tag', subtitle: 'Add this tag to items to see them here' };
            default:
                return { title: 'No Documents', subtitle: 'Upload files or create notes to get started' };
        }
    };

    const { title, subtitle } = getMessage();

    return (
        <div className="kb-empty-state">
            <div className="kb-empty-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#c7c7cc" strokeWidth="1">
                    <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z"/>
                </svg>
            </div>
            <h3 className="kb-empty-title">{title}</h3>
            <p className="kb-empty-subtitle">{subtitle}</p>
            {activeFilter === 'all' && (
                <button className="kb-empty-btn" onClick={() => onUploadClick()}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 16V4M12 4L8 8M12 4L16 8"/>
                        <path d="M4 17V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V17"/>
                    </svg>
                    Upload Files
                </button>
            )}
        </div>
    );
};

export default KBEmptyState;