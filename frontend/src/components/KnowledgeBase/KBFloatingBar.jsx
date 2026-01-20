// components/KnowledgeBase/KBFloatingBar.jsx
import React from 'react';
import './KBFloatingBar.css';

const KBFloatingBar = ({
    selectedCount,
    onProcess,
    onDelete,
    onClear,
    canProcess,
    isProcessing
}) => {
    if (selectedCount === 0) return null;

    return (
        <div className="kb-floating-bar">
            <div className="kb-fab-content">
                <div className="kb-fab-info">
                    <span className="kb-fab-check">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                            <path d="M20 6L9 17L4 12"/>
                        </svg>
                    </span>
                    <span>{selectedCount} selected</span>
                </div>

                <div className="kb-fab-actions">
                    {canProcess && (
                        <button 
                            className="kb-fab-btn process"
                            onClick={onProcess}
                            disabled={isProcessing}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M13 2L4.09344 12.6879C3.74463 13.1064 3.57023 13.3157 3.56756 13.4925C3.56524 13.6461 3.63372 13.7923 3.75324 13.8889C3.89073 14 4.16316 14 4.70802 14H12L11 22L19.9066 11.3121C20.2554 10.8936 20.4298 10.6843 20.4324 10.5075C20.4348 10.3539 20.3663 10.2077 20.2468 10.1111C20.1093 10 19.8368 10 19.292 10H12L13 2Z"/>
                            </svg>
                            {isProcessing ? 'Processing...' : 'Process'}
                        </button>
                    )}
                    <button className="kb-fab-btn delete" onClick={onDelete}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M3 6H5H21"/>
                            <path d="M8 6V4C8 3.44772 8.44772 3 9 3H15C15.5523 3 16 3.44772 16 4V6M19 6V20C19 20.5523 18.5523 21 18 21H6C5.44772 21 5 20.5523 5 20V6H19Z"/>
                        </svg>
                        Delete
                    </button>
                </div>

                <button className="kb-fab-clear" onClick={onClear}>
                    <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 1L13 13M1 13L13 1"/>
                    </svg>
                </button>
            </div>
        </div>
    );
};

export default KBFloatingBar;