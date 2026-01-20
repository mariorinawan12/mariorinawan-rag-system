// components/ProcessToast.jsx
import React, { useEffect } from 'react';
import './ProcessToast.css';

const TOAST_CONFIG = {
    upload: {
        processingTitle: (n) => `Uploading ${n} file${n > 1 ? 's' : ''}...`,
        processingSubtitle: 'Storing files',
        completeTitle: (n) => `${n} file${n > 1 ? 's' : ''} uploaded`,
        completeSubtitle: 'Ready to process',
        icon: '📤'
    },
    upload_ingest: {
        processingTitle: (n) => `Processing ${n} file${n > 1 ? 's' : ''}...`,
        processingSubtitle: 'Upload & AI processing',
        completeTitle: (n) => `${n} file${n > 1 ? 's' : ''} ready`,
        completeSubtitle: 'AI processing complete',
        icon: '⚡'
    },
    ingest: {
        processingTitle: (n) => `Processing ${n} document${n > 1 ? 's' : ''}...`,
        processingSubtitle: 'AI embedding',
        completeTitle: (n) => `${n} document${n > 1 ? 's' : ''} ready`,
        completeSubtitle: 'Available for chat',
        icon: '🧠'
    }
};

const ProcessToast = ({
    isVisible,
    type = 'upload',  // 'upload' | 'upload_ingest' | 'ingest'
    itemCount = 1,
    status = 'processing',  // 'processing' | 'complete' | 'error'
    errorMessage,
    onDismiss
}) => {
    const config = TOAST_CONFIG[type] || TOAST_CONFIG.upload;

    // Auto-dismiss after 3 seconds when complete
    useEffect(() => {
        if (status === 'complete' && isVisible) {
            const timer = setTimeout(() => {
                onDismiss?.();
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [status, isVisible, onDismiss]);

    if (!isVisible) return null;

    return (
        <div className={`process-toast ${status}`}>
            <div className="process-toast-content">
                {status === 'processing' && (
                    <>
                        <div className="process-toast-spinner"></div>
                        <div className="process-toast-text">
                            <span className="process-toast-title">
                                {config.processingTitle(itemCount)}
                            </span>
                            <span className="process-toast-subtitle">
                                {config.processingSubtitle}
                            </span>
                        </div>
                    </>
                )}
                
                {status === 'complete' && (
                    <>
                        <div className="process-toast-check">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#34C759" strokeWidth="2">
                                <path d="M20 6L9 17L4 12" strokeLinecap="round" strokeLinejoin="round"/>
                            </svg>
                        </div>
                        <div className="process-toast-text">
                            <span className="process-toast-title">
                                {config.completeTitle(itemCount)}
                            </span>
                            <span className="process-toast-subtitle">
                                {config.completeSubtitle}
                            </span>
                        </div>
                    </>
                )}
                
                {status === 'error' && (
                    <>
                        <div className="process-toast-error">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF3B30" strokeWidth="2">
                                <circle cx="12" cy="12" r="10"/>
                                <path d="M12 8V12M12 16H12.01"/>
                            </svg>
                        </div>
                        <div className="process-toast-text">
                            <span className="process-toast-title">Error</span>
                            <span className="process-toast-subtitle">
                                {errorMessage || 'Something went wrong'}
                            </span>
                        </div>
                    </>
                )}
                
                <button className="process-toast-dismiss" onClick={onDismiss}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M18 6L6 18M6 6L18 18" strokeLinecap="round"/>
                    </svg>
                </button>
            </div>
            
            {status === 'processing' && <div className="process-toast-progress"></div>}
        </div>
    );
};

export default ProcessToast;