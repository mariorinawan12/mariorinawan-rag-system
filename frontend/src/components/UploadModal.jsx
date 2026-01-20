import React, { useRef, useState } from 'react';
import './UploadModal.css';

const UploadModal = ({ 
    isOpen, 
    onClose, 
    onUpload,
    uploadContext  // { folderName, tagName, tagColor, isFavorite }
}) => {
    const fileInputRef = useRef(null);
    const [selectedFiles, setSelectedFiles] = useState([]);
    const [isDragging, setIsDragging] = useState(false);

    if (!isOpen) return null;

    const handleOverlayClick = (e) => {
        if (e.target === e.currentTarget) {
            handleClose();
        }
    };

    const handleClose = () => {
        setSelectedFiles([]);
        onClose();
    };

  const handleFileSelect = (files) => {
    const fileArray = Array.from(files);
    
    // Validate file types
    const allowedTypes = ['.pdf', '.txt', '.ppt', '.pptx', '.doc', '.docx', 'img', '.png', '.jpg', '.jpeg', '.webp', '.gif'];
    const validFiles = fileArray.filter(file => {
        const ext = '.' + file.name.split('.').pop().toLowerCase();
        return allowedTypes.includes(ext);
    });

    if (validFiles.length === 0 && fileArray.length > 0) {
        alert('File is not supported. Only accept PDF, TXT, PPT, PPTX, DOC, DOCX, and Images.');
        return;
    }

    if (validFiles.length < fileArray.length) {
        alert('Some files skipped because not supported.');
    }

    setSelectedFiles(validFiles);
};


    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const files = e.dataTransfer.files;
        handleFileSelect(files);
    };

    const handleUploadOption = (withIngest) => {
        if (selectedFiles.length > 0) {
            onUpload(selectedFiles, withIngest);
            handleClose();
        }
    };

    const handleBrowseClick = () => {
        fileInputRef.current?.click();
    };

    // Check if we have any context to show
    const hasContext = uploadContext?.folderName || uploadContext?.tagName || uploadContext?.isFavorite;

    return (
        <div className="upload-modal-overlay" onClick={handleOverlayClick}>
            <div className="upload-modal">
                <div className="upload-modal-header">
                    <h3 className="upload-modal-title">Upload Documents</h3>
                    <button className="upload-modal-close" onClick={handleClose}>
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                            <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                    </button>
                </div>

                <div className="upload-modal-body">
                    {/* Upload Location Info */}
                    {hasContext && (
                        <div className="upload-location-info">
                            {uploadContext.folderName && (
                                <div className="upload-location-item">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#5AC8FA" stroke="none">
                                        <path d="M3 7C3 5.89543 3.89543 5 5 5H9.58579C9.851 5 10.1054 5.10536 10.2929 5.29289L12 7H19C20.1046 7 21 7.89543 21 9V17C21 18.1046 20.1046 19 19 19H5C3.89543 19 3 18.1046 3 17V7Z"/>
                                    </svg>
                                    <span>Uploading to: <strong>{uploadContext.folderName}</strong></span>
                                </div>
                            )}
                            {uploadContext.tagName && (
                                <div className="upload-location-item">
                                    <span 
                                        className="upload-tag-dot" 
                                        style={{ backgroundColor: uploadContext.tagColor || '#007aff' }}
                                    ></span>
                                    <span>Tagged: <strong>{uploadContext.tagName}</strong></span>
                                </div>
                            )}
                            {uploadContext.isFavorite && (
                                <div className="upload-location-item">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#FFD60A" stroke="#FFD60A" strokeWidth="1.5">
                                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
                                    </svg>
                                    <span>Will be added to <strong>Favorites</strong></span>
                                </div>
                            )}
                        </div>
                    )}

                    <div 
                        className={`upload-dropzone ${isDragging ? 'dragging' : ''} ${selectedFiles.length > 0 ? 'has-files' : ''}`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={handleBrowseClick}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept=".pdf,.txt,.ppt,.pptx,.doc,.docx,.png,.jpg,.jpeg,.webp,.gif"
                            onChange={(e) => handleFileSelect(e.target.files)}
                            style={{ display: 'none' }}
                        />
                        
                        {selectedFiles.length === 0 ? (
                            <>
                                <div className="dropzone-icon">
                                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                                        <path d="M12 16V4M12 4L8 8M12 4L16 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                        <path d="M4 17V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                                    </svg>
                                </div>
                                <p className="dropzone-text">Drag & drop files here</p>
                                <p className="dropzone-subtext">or click to browse</p>
                            </>
                        ) : (
                            <div className="selected-files">
                                <div className="files-icon">
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                        <path d="M14 2H6C4.89543 2 4 2.89543 4 4V20C4 21.1046 4.89543 22 6 22H18C19.1046 22 20 21.1046 20 20V8L14 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                        <path d="M14 2V8H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </div>
                                <p className="files-count">
                                    {selectedFiles.length} file{selectedFiles.length > 1 ? 's' : ''} selected
                                </p>
                                <p className="files-names">
                                    {selectedFiles.map(f => f.name).slice(0, 3).join(', ')}
                                    {selectedFiles.length > 3 && ` +${selectedFiles.length - 3} more`}
                                </p>
                            </div>
                        )}
                    </div>

                    {selectedFiles.length > 0 && (
                        <div className="upload-options">
                            <p className="options-label">Choose how to process your files:</p>
                            
                            <button 
                                className="upload-option-card"
                                onClick={() => handleUploadOption(false)}
                            >
                                <div className="option-icon cloud">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                        <path d="M19.5 10.5C19.5 7.46243 17.0376 5 14 5C11.4262 5 9.27119 6.77822 8.66465 9.16465M8.66465 9.16465C8.23264 9.05841 7.78158 9 7.31818 9C4.90909 9 3 10.9091 3 13.3182C3 15.5 4.52727 17.2727 6.54545 17.5909M8.66465 9.16465C9.10119 9.05679 9.55702 9 10.0256 9C13.8718 9 17 12.1282 17 15.9744C17 16.3153 16.9757 16.6506 16.9286 16.9786M16.9286 16.9786C17.7857 17.2679 18.5 17.8929 19 18.6786M16.9286 16.9786C16.5 17.0654 16.0536 17.1111 15.5946 17.1111" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                                    </svg>
                                </div>
                                <div className="option-content">
                                    <span className="option-title">Upload Only</span>
                                    <span className="option-desc">Store files without AI processing. You can process them later.</span>
                                </div>
                                <div className="option-arrow">
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                        <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </div>
                            </button>

                            <button 
                                className="upload-option-card recommended"
                                onClick={() => handleUploadOption(true)}
                            >
                                <div className="option-icon bolt">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                                        <path d="M13 2L4.09344 12.6879C3.74463 13.1064 3.57023 13.3157 3.56756 13.4925C3.56524 13.6461 3.63372 13.7923 3.75324 13.8889C3.89073 14 4.16316 14 4.70802 14H12L11 22L19.9066 11.3121C20.2554 10.8936 20.4298 10.6843 20.4324 10.5075C20.4348 10.3539 20.3663 10.2077 20.2468 10.1111C20.1093 10 19.8368 10 19.292 10H12L13 2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </div>
                                <div className="option-content">
                                    <span className="option-title">Upload & Process</span>
                                    <span className="option-desc">Process files immediately for AI-powered chat.</span>
                                </div>
                                <span className="recommended-badge">Recommended</span>
                                <div className="option-arrow">
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                        <path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                                    </svg>
                                </div>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UploadModal;