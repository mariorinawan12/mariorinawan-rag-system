// components/Chat/ChatInputBox.jsx
import { useEffect, useRef, useState } from 'react';
import './ChatInputBox.css';

// Helper: check if file is image
const isImageFile = (file) => {
    const imageExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();
    return imageExts.includes(ext) || file.type.startsWith('image/');
};

// Helper: generate readable filename for screenshots
const generateScreenshotName = () => {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const timeStr = now.toTimeString().slice(0, 5).replace(':', '-');
    return `Screenshot ${dateStr} ${timeStr}.png`;
};

// Helper: convert file to base64 for preview
const fileToBase64 = (file) => {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
    });
};

const ChatInputBox = ({
    input,
    setInput,
    onSend,
    isLoading,
    onUploadClick,
    onKBPickerClick,
    selectedDocCount = 0,
    placeholder = "Ask anything about your documents...",
    pipelineMode = "rag",
    onPipelineModeChange,
    showModeToggle = false
}) => {
    const textareaRef = useRef(null);
    const fileInputRef = useRef(null);
    
    // Pending files state: { id, file, name, isImage, preview? }
    const [pendingFiles, setPendingFiles] = useState([]);

    // Auto-resize textarea
    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            const scrollHeight = textarea.scrollHeight;
            const maxHeight = 200;

            if (scrollHeight > maxHeight) {
                textarea.style.overflowY = 'auto';
                textarea.style.height = maxHeight + 'px';
            } else {
                textarea.style.overflowY = 'hidden';
                textarea.style.height = scrollHeight + 'px';
            }
        }
    }, [input]);

    // Handle paste event for images
    const handlePaste = async (e) => {
        const items = e.clipboardData?.items;
        if (!items) return;

        for (const item of items) {
            if (item.type.startsWith('image/')) {
                e.preventDefault();
                const file = item.getAsFile();
                if (!file) continue;

                const preview = await fileToBase64(file);
                const name = generateScreenshotName();
                
                // Create a new file with readable name
                const renamedFile = new File([file], name, { type: file.type });
                
                setPendingFiles(prev => [...prev, {
                    id: Date.now(),
                    file: renamedFile,
                    name,
                    isImage: true,
                    preview
                }]);
                break;
            }
        }
    };

    // Handle file selection from picker
    const handleFileSelect = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        const allowedTypes = ['.pdf', '.txt', '.ppt', '.pptx', '.doc', '.docx', '.png', '.jpg', '.jpeg', '.gif', '.webp'];
        
        for (const file of files) {
            const ext = '.' + file.name.split('.').pop().toLowerCase();
            if (!allowedTypes.includes(ext)) {
                continue; // Skip unsupported files
            }

            const isImage = isImageFile(file);
            let preview = null;
            
            if (isImage) {
                preview = await fileToBase64(file);
            }

            setPendingFiles(prev => [...prev, {
                id: Date.now() + Math.random(),
                file,
                name: file.name,
                isImage,
                preview
            }]);
        }

        e.target.value = ''; // Reset input
    };

    // Remove pending file
    const removePendingFile = (id) => {
        setPendingFiles(prev => prev.filter(f => f.id !== id));
    };

    // Handle upload button click
    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if ((input.trim() || pendingFiles.length > 0) && !isLoading) {
                handleSubmit(e);
            }
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if ((input.trim() || pendingFiles.length > 0) && !isLoading) {
            // Pass pending files to parent for upload
            onSend(e, pendingFiles);
            setPendingFiles([]); // Clear after send
        }
    };

    const hasContent = input.trim().length > 0 || pendingFiles.length > 0;
    const hasImages = pendingFiles.some(f => f.isImage);
    const hasDocs = pendingFiles.some(f => !f.isImage);

    return (
        <div className="chat-input-container">
            <form onSubmit={handleSubmit} className="chat-input-box">
                {/* Pending Files Preview */}
                {pendingFiles.length > 0 && (
                    <div className="pending-files-container">
                        {pendingFiles.map(pf => (
                            pf.isImage ? (
                                // Image preview
                                <div key={pf.id} className="pending-image-preview">
                                    <img src={pf.preview} alt={pf.name} />
                                    <button 
                                        type="button" 
                                        className="remove-pending-file"
                                        onClick={() => removePendingFile(pf.id)}
                                        title="Remove"
                                    >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="18" y1="6" x2="6" y2="18"/>
                                            <line x1="6" y1="6" x2="18" y2="18"/>
                                        </svg>
                                    </button>
                                </div>
                            ) : (
                                // Document chip
                                <div key={pf.id} className="pending-file-chip">
                                    <div className="pending-file-icon">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                                            <polyline points="14 2 14 8 20 8" />
                                        </svg>
                                    </div>
                                    <span className="pending-file-name">{pf.name}</span>
                                    <button 
                                        type="button" 
                                        className="remove-pending-file-btn"
                                        onClick={() => removePendingFile(pf.id)}
                                    >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="18" y1="6" x2="6" y2="18"/>
                                            <line x1="6" y1="6" x2="18" y2="18"/>
                                        </svg>
                                    </button>
                                </div>
                            )
                        ))}
                    </div>
                )}

                {/* Textarea */}
                <textarea
                    ref={textareaRef}
                    rows="1"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder={hasImages ? "Ask about these images..." : (hasDocs ? "Ask about these files..." : placeholder)}
                    disabled={isLoading}
                    className="chat-input-textarea"
                />

                {/* Bottom Actions Row */}
                <div className="chat-input-actions">
                    {/* Left: Upload */}
                    <button
                        type="button"
                        className="chat-action-btn"
                        onClick={handleUploadClick}
                        disabled={isLoading}
                        title="Attach file or image"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                        </svg>
                        <span>Attach</span>
                    </button>

                    {/* Right: Mode Toggle + KB Picker + Send */}
                    <div className="chat-input-right">
                        {/* Web Search Toggle */}
                        {showModeToggle && (
                            <button
                                type="button"
                                className={`chat-action-btn web-search-toggle ${pipelineMode === 'hybrid' ? 'active' : ''}`}
                                onClick={() => onPipelineModeChange?.(pipelineMode === 'rag' ? 'hybrid' : 'rag')}
                                disabled={isLoading}
                                title={pipelineMode === 'hybrid' ? 'Web search enabled' : 'Enable web search'}
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10"/>
                                    <line x1="2" y1="12" x2="22" y2="12"/>
                                    <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
                                </svg>
                                <span>Web</span>
                            </button>
                        )}

                        {/* KB Picker */}
                        <button
                            type="button"
                            className="chat-action-btn kb-picker-btn"
                            onClick={onKBPickerClick}
                            disabled={isLoading}
                            title="Select knowledge sources"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 19.5A2.5 2.5 0 016.5 17H20" />
                                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" />
                            </svg>
                            <span>All docs</span>
                            {selectedDocCount > 0 && (
                                <span className="kb-badge">{selectedDocCount}</span>
                            )}
                        </button>

                        {/* Send Button */}
                        <button
                            type="submit"
                            className={`chat-send-btn ${hasContent ? 'active' : ''}`}
                            disabled={!hasContent || isLoading}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="12" y1="19" x2="12" y2="5" />
                                <polyline points="5 12 12 5 19 12" />
                            </svg>
                        </button>
                    </div>
                </div>
            </form>

            {/* Hidden file input */}
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept=".pdf,.txt,.ppt,.pptx,.doc,.docx,.png,.jpg,.jpeg,.gif,.webp"
                multiple
                style={{ display: 'none' }}
            />
        </div>
    );
};

export default ChatInputBox;
