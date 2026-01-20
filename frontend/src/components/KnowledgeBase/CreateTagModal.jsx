// components/KnowledgeBase/CreateTagModal.jsx
import React, { useState } from 'react';
import './CreateTagModal.css';

const PRESET_COLORS = [
    '#007aff', // Blue
    '#34c759', // Green
    '#ff9500', // Orange
    '#ff3b30', // Red
    '#af52de', // Purple
    '#ff2d55', // Pink
    '#5856d6', // Indigo
    '#00c7be', // Teal
];

const CreateTagModal = ({ isOpen, onClose, onCreateTag }) => {
    const [tagName, setTagName] = useState('');
    const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (tagName.trim()) {
            onCreateTag({
                name: tagName.trim(),
                color: selectedColor,
            });
            setTagName('');
            setSelectedColor(PRESET_COLORS[0]);
            onClose();
        }
    };

    const handleOverlayClick = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    return (
        <div className="modal-overlay" onClick={handleOverlayClick}>
            <div className="modal-container tag-modal">
                <div className="modal-header">
                    <h3>New Tag</h3>
                    <button className="modal-close" onClick={onClose}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M1 1L13 13M1 13L13 1"/>
                        </svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        <div className="form-group">
                            <label>Name</label>
                            <input
                                type="text"
                                className="tag-name-input"
                                placeholder="Tag name"
                                value={tagName}
                                onChange={(e) => setTagName(e.target.value)}
                                autoFocus
                            />
                        </div>
                        
                        <div className="form-group">
                            <label>Color</label>
                            <div className="color-picker">
                                {PRESET_COLORS.map((color) => (
                                    <button
                                        key={color}
                                        type="button"
                                        className={`color-dot ${selectedColor === color ? 'selected' : ''}`}
                                        style={{ backgroundColor: color }}
                                        onClick={() => setSelectedColor(color)}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Preview */}
                        {tagName && (
                            <div className="tag-preview">
                                <span className="preview-label">Preview:</span>
                                <span 
                                    className="preview-tag"
                                    style={{ 
                                        backgroundColor: selectedColor + '20', 
                                        color: selectedColor 
                                    }}
                                >
                                    {tagName}
                                </span>
                            </div>
                        )}
                    </div>
                    
                    <div className="modal-footer">
                        <button type="button" className="btn-cancel" onClick={onClose}>
                            Cancel
                        </button>
                        <button 
                            type="submit" 
                            className="btn-create"
                            disabled={!tagName.trim()}
                        >
                            Create Tag
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateTagModal;