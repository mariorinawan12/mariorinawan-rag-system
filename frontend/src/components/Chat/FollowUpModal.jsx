// FollowUpModal/FollowUpModal.jsx
import React, { useState, useRef, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import './FollowUpModal.css';

const CloseIcon = () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
);

const ChevronIcon = ({ isExpanded }) => (
    <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
    >
        <polyline points="6 9 12 15 18 9" />
    </svg>
);

const SendIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="19" x2="12" y2="5" />
        <polyline points="5 12 12 5 19 12" />
    </svg>
);

export default function FollowUpModal({
    isOpen,
    onClose,
    originalMessage,
    onSendFollowUp
}) {
    const [followUpMessages, setFollowUpMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isOriginalExpanded, setIsOriginalExpanded] = useState(false);

    const inputRef = useRef(null);
    const messagesEndRef = useRef(null);

    // Focus input when modal opens
    useEffect(() => {
        if (isOpen && inputRef.current) {
            setTimeout(() => inputRef.current?.focus(), 100);
        }
        // Reset state when modal opens with new message
        if (isOpen) {
            setFollowUpMessages([]);
            setInput('');
            setIsOriginalExpanded(false);
        }
    }, [isOpen, originalMessage]);

    // Scroll to bottom when new messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [followUpMessages]);

    // Handle backdrop click
    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    // Handle send
    const handleSend = async () => {
        if (!input.trim() || isLoading) return;

        const question = input.trim();
        setInput('');

        // Add user question
        setFollowUpMessages(prev => [...prev, {
            type: 'user',
            text: question,
            timestamp: new Date().toISOString()
        }]);

        setIsLoading(true);

        try {
            if (onSendFollowUp) {
                const response = await onSendFollowUp(question, originalMessage);
                setFollowUpMessages(prev => [...prev, {
                    type: 'ai',
                    text: response,
                    timestamp: new Date().toISOString()
                }]);
            } else {
                // Mock response for prototype
                await new Promise(resolve => setTimeout(resolve, 1000));
                setFollowUpMessages(prev => [...prev, {
                    type: 'ai',
                    text: `Ini adalah jawaban mock untuk pertanyaan: "${question}"\n\nKarena ini masih prototype, backend belum terintegrasi.`,
                    timestamp: new Date().toISOString()
                }]);
            }
        } catch (error) {
            setFollowUpMessages(prev => [...prev, {
                type: 'ai',
                text: `Error: ${error.message}`,
                timestamp: new Date().toISOString()
            }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Truncate original message
    const truncateText = (text, maxLength = 150) => {
        if (!text || text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    };

    if (!isOpen) return null;

    return (
        <div className="followup-backdrop" onClick={handleBackdropClick}>
            <div className="followup-modal">
                {/* Header */}
                <div className="followup-header">
                    <span className="followup-title">Follow-up</span>
                    <button className="followup-close" onClick={onClose}>
                        <CloseIcon />
                    </button>
                </div>

                {/* Original Answer Preview */}
                <div className="followup-original">
                    <button
                        className="followup-original-toggle"
                        onClick={() => setIsOriginalExpanded(!isOriginalExpanded)}
                    >
                        <span className="followup-original-label">Original answer</span>
                        <ChevronIcon isExpanded={isOriginalExpanded} />
                    </button>
                    <div className={`followup-original-content ${isOriginalExpanded ? 'expanded' : ''}`}>
                        {isOriginalExpanded ? (
                            <div className="followup-original-full">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {originalMessage?.text || ''}
                                </ReactMarkdown>
                            </div>
                        ) : (
                            <p className="followup-original-preview">
                                {truncateText(originalMessage?.text)}
                            </p>
                        )}
                    </div>
                </div>

                {/* Follow-up Messages Area */}
                <div className="followup-messages">
                    {followUpMessages.length === 0 && (
                        <div className="followup-empty">
                            <p>Ask a follow-up question about this answer</p>
                        </div>
                    )}

                    {followUpMessages.map((msg, idx) => (
                        <div key={idx} className={`followup-bubble ${msg.type}`}>
                            {msg.type === 'ai' ? (
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                    {msg.text}
                                </ReactMarkdown>
                            ) : (
                                <span>{msg.text}</span>
                            )}
                        </div>
                    ))}

                    {isLoading && (
                        <div className="followup-bubble ai loading">
                            <span className="followup-typing">Thinking...</span>
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="followup-input-area">
                    <input
                        ref={inputRef}
                        type="text"
                        className="followup-input"
                        placeholder="Ask a follow-up..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={isLoading}
                    />
                    <button
                        className={`followup-send ${input.trim() ? 'active' : ''}`}
                        onClick={handleSend}
                        disabled={!input.trim() || isLoading}
                    >
                        <SendIcon />
                    </button>
                </div>
            </div>
        </div>
    );
}
