import React from 'react';
import './AgentContextHeader.css';

const AgentContextHeader = ({ agentName, onOpenDocPicker, selectedDocCount = 0 }) => {
    return (
        <div className="agent-header">
            <div className="agent-info">
                <div className="agent-avatar-placeholder">
                    {agentName ? agentName.charAt(0).toUpperCase() : 'A'}
                </div>
                <div className="agent-text-container">
                    <span className="agent-name">{agentName}</span>
                </div>
            </div>

            <button className="btn-header-action" onClick={onOpenDocPicker}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="16" y1="13" x2="8" y2="13"></line>
                    <line x1="16" y1="17" x2="8" y2="17"></line>
                    <polyline points="10 9 9 9 8 9"></polyline>
                </svg>
                {selectedDocCount > 0 && (
                    <span className="doc-count-badge">{selectedDocCount}</span>
                )}
            </button>
        </div>
    );
};

export default AgentContextHeader;