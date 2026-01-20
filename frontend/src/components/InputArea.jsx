import React, { useEffect, useRef } from 'react';
import './InputArea.css';

const InputArea = ({ input, setInput, handleSend, isLoading, onUploadClick }) => {
    const textareaRef = useRef(null);

    // Logika Auto-Resize (User provided logic)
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

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend(e);
        }
    };

    return (
        <form onSubmit={handleSend} className="input-area">
            {/* iOS Style Plus Button (Upload) */}
            <button type="button" className="btn-ios-plus" onClick={onUploadClick} title="Upload File" disabled={isLoading}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
            </button>

            {/* Input Pill */}
            <div className="input-wrapper-ios">
                <textarea
                    ref={textareaRef}
                    rows="1"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type a message"
                    disabled={isLoading}
                    className="imessage-textarea"
                />
            </div>

            {/* iOS Style Send Button */}
            <button type="submit" className="btn-ios-send" disabled={!input.trim() || isLoading}>
                <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                    <circle cx="16" cy="16" r="16" fill={input.trim() ? "#007aff" : "#e5e5e5"} />
                    <path d="M16 10L16 22M16 10L11 15M16 10L21 15" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" transform="translate(0, -1)" />
                </svg>
            </button>
        </form>
    );
};

export default InputArea;
