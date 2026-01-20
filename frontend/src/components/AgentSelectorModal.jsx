import React, { useState, useEffect } from 'react';
import './AgentSelectorModal.css';
import { DEFAULT_AGENT_ID, DEFAULT_AGENT_NAME } from '../services/chat.api';

const AgentSelectorModal = ({ isOpen, onClose, onAgentSelect, agents }) => {
    const [selectedMode, setSelectedMode] = useState('pure');
    const [selectedAgentId, setSelectedAgentId] = useState(null);

    const ragAgents = agents.filter(agent => agent.id !== DEFAULT_AGENT_ID);

    useEffect(() => {
        if (ragAgents.length > 0 && !selectedAgentId) {
            setSelectedAgentId(ragAgents[0].id);
        }
    }, [ragAgents, selectedAgentId]);

    const handleConfirm = () => {
        if (selectedMode === 'pure') {
            onAgentSelect(DEFAULT_AGENT_ID);
        } else if (selectedMode === 'rag' && selectedAgentId) {
            onAgentSelect(selectedAgentId);
        }
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <h2 className="modal-title">Pilih Mode Chat</h2>
                
                <p className="modal-description">
                    Pilih antara Obrolan Umum (AI dasar) atau Chat Agent (menggunakan Knowledge Base).
                </p>

                {/* Mode Toggle */}
                <div className="mode-toggle">
                    <button
                        className={`toggle-btn ${selectedMode === 'pure' ? 'active' : ''}`}
                        onClick={() => setSelectedMode('pure')}
                    >
                        Obrolan Umum
                    </button>
                    <button
                        className={`toggle-btn ${selectedMode === 'rag' ? 'active' : ''}`}
                        onClick={() => setSelectedMode('rag')}
                        disabled={ragAgents.length === 0}
                    >
                        Chat Agent
                    </button>
                </div>

                {/* Pure Mode Info */}
                {selectedMode === 'pure' && (
                    <div className="info-box">
                        Anda akan memulai sesi Obrolan Umum (AI Dasar) tanpa akses ke dokumen kustom.
                    </div>
                )}

                {/* RAG Mode - Agent Cards */}
                {selectedMode === 'rag' && (
                    <div className="agent-list">
                        <label className="select-label">Pilih Agent</label>
                        {ragAgents.length > 0 ? (
                            <div className="agent-cards">
                                {ragAgents.map(agent => (
                                    <div
                                        key={agent.id}
                                        className={`agent-card ${selectedAgentId === agent.id ? 'selected' : ''}`}
                                        onClick={() => setSelectedAgentId(agent.id)}
                                    >
                                        <span className="agent-name">{agent.name}</span>
                                        {agent.docs > 0 && (
                                            <span className="agent-docs">{agent.docs} dokumen</span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="warning-box">
                                Tidak ada Agent tersedia.
                            </div>
                        )}
                    </div>
                )}

                {/* Actions */}
                <div className="modal-actions">
                    <button className="btn-cancel" onClick={onClose}>Batal</button>
                    <button
                        className="btn-confirm"
                        onClick={handleConfirm}
                        disabled={selectedMode === 'rag' && !selectedAgentId}
                    >
                        Mulai Chat
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AgentSelectorModal;