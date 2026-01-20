import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { getPresignedUrl } from '../services/agent.api';
import './PdfViewerModal.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const Icons = {
    document: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
    ),
    ai: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
        </svg>
    ),
    pages: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    ),
    close: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
    ),
    zoomIn: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="11" y1="8" x2="11" y2="14" />
            <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
    ),
    zoomOut: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
            <line x1="8" y1="11" x2="14" y2="11" />
        </svg>
    ),
    chevronLeft: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
        </svg>
    ),
    chevronRight: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
        </svg>
    ),
    target: (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
  </svg>
)
,
};

export default function PdfViewerModal({
    isOpen,
    onClose,
    source,
    llmResponse,
    chunkMap,
    onCitationSwitch
}) {
    const [pdfUrl, setPdfUrl] = useState(null);
    const [numPages, setNumPages] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [scale, setScale] = useState(1.2);
    const [isLoading, setIsLoading] = useState(true);
    const [pageReady, setPageReady] = useState(false);
    const [isImageDoc, setIsImageDoc] = useState(false);

    const [showAllHighlights, setShowAllHighlights] = useState(true);
    const [activeCitationNum, setActiveCitationNum] = useState(null);

    const [leftPanelWidth, setLeftPanelWidth] = useState(450);
    const isResizing = useRef(false);
    const containerRef = useRef(null);

    const urlCache = useRef(new Map());
    const URL_TTL = 50 * 60 * 1000; // 50 minutes (URL expires in 60, refresh early)

    const getCachedUrl = (docId) => {
        const cached = urlCache.current.get(docId);
        if (cached && Date.now() - cached.timestamp < URL_TTL) {
            return cached.url;
        }
        urlCache.current.delete(docId); // expired, remove
        return null;
    };

    const setCachedUrl = (docId, url) => {
        urlCache.current.set(docId, { url, timestamp: Date.now() });
    };

    const getDocumentName = () => {
        if (!source?.document_name) return 'Document';
        if (typeof source.document_name === 'string') return source.document_name;
        if (typeof source.document_name === 'object') return source.document_name.document_name || 'Document';
        return 'Document';
    };

    useEffect(() => {
        if (isOpen && source) {
            // Reset states when document changes - set isImageDoc FIRST before loading URL
            setIsImageDoc(source.is_image_doc || false);
            setPdfUrl(null);
            setNumPages(null);
            setPageReady(false);
            setIsLoading(true);
            setShowAllHighlights(source.showAllOnOpen ?? true);
            setActiveCitationNum(source.activeCitationNum || null);
            setCurrentPage(source.targetPage || 1);
            loadData();
        }

        if (!isOpen) {
            setPdfUrl(null);
            setNumPages(null);
            setCurrentPage(1);
            setPageReady(false);
            setShowAllHighlights(true);
            setActiveCitationNum(null);
            setIsImageDoc(false);
        }
    }, [isOpen, source?.document_id, source?.is_image_doc]);

    const loadData = async () => {
        if (!source?.document_id) return;

        setIsLoading(true);
        try {
            const cachedUrl = getCachedUrl(source.document_id);
            if (cachedUrl) {
                setPdfUrl(cachedUrl);
            } else {
                const url = await getPresignedUrl(source.document_id);
                setCachedUrl(source.document_id, url);
                setPdfUrl(url);
            }
        } catch (error) {
            console.error('Error loading PDF:', error);
        }
        setIsLoading(false);
    };

    const handleMouseDown = () => {
        isResizing.current = true;
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    };

    const handleMouseMove = useCallback((e) => {
        if (!isResizing.current || !containerRef.current) return;
        const containerRect = containerRef.current.getBoundingClientRect();
        const newWidth = e.clientX - containerRect.left;
        setLeftPanelWidth(Math.max(300, Math.min(containerRect.width * 0.6, newWidth)));
    }, []);

    const handleMouseUp = useCallback(() => {
        isResizing.current = false;
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
    }, [handleMouseMove]);

    useEffect(() => {
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
        };
    }, [handleMouseMove, handleMouseUp]);

    const allHighlights = useMemo(() => source?.highlights || [], [source?.highlights]);

    const pagesWithHighlights = useMemo(() => {
        const pages = new Set();
        allHighlights.forEach(h => h.page_no && pages.add(h.page_no));
        return Array.from(pages).sort((a, b) => a - b);
    }, [allHighlights]);

    const currentPageHighlights = useMemo(() => {
        const pageHighlights = allHighlights.filter(h => h.page_no === currentPage);

        if (showAllHighlights) {
            return pageHighlights;
        } else if (activeCitationNum) {
            return pageHighlights.filter(h => h.citation_number === activeCitationNum);
        }

        return [];
    }, [allHighlights, currentPage, showAllHighlights, activeCitationNum]);

    const displayHighlightCount = useMemo(() => {
        if (showAllHighlights) {
            return allHighlights.length;
        } else if (activeCitationNum) {
            return allHighlights.filter(h => h.citation_number === activeCitationNum).length;
        }
        return 0;
    }, [allHighlights, showAllHighlights, activeCitationNum]);

    const handleToggleShowAll = (checked) => {
        setShowAllHighlights(checked);
        if (!checked && !activeCitationNum && currentPageHighlights.length > 0) {
            setActiveCitationNum(currentPageHighlights[0].citation_number);
        }
    };

    const handleCitationInModal = (citationNum) => {
        const chunk = chunkMap?.[citationNum];
        if (!chunk) return;

        // Check if citation is from current document
        if (chunk.document_id !== source.document_id) {
            // Different document - trigger switch via parent
            if (onCitationSwitch) {
                onCitationSwitch(citationNum);
            }
            return;
        }

        // Same document - just navigate
        setShowAllHighlights(false);
        setActiveCitationNum(citationNum);

        if (chunk.page && chunk.page !== currentPage) {
            setCurrentPage(chunk.page);
        }
    };

    const onDocumentLoadSuccess = ({ numPages }) => setNumPages(numPages);
    const onPageRenderSuccess = useCallback(() => setPageReady(true), []);

    useEffect(() => {
        setPageReady(false);
    }, [currentPage]);

    const renderHighlightOverlays = () => {
        if (!pageReady || currentPageHighlights.length === 0) return null;

        return currentPageHighlights.map((highlight, idx) => {
            const bbox = highlight.bbox;
            if (!bbox) return null;

            const isActive = !showAllHighlights && highlight.citation_number === activeCitationNum;

            return (
                <div
                    key={`highlight-${highlight.citation_number}-${idx}`}
                    className={`bbox-highlight ${isActive ? 'active' : ''}`}
                    style={{
                        left: `${bbox.left * scale}px`,
                        top: `${bbox.top * scale}px`,
                        width: `${bbox.width * scale}px`,
                        height: `${bbox.height * scale}px`,
                    }}
                    title={`Citation ${highlight.citation_number}`}
                />
            );
        });
    };

    // ========== UPDATED renderAIResponse - preserves markdown structure ==========
    const renderAIResponse = () => {
        if (!llmResponse) return <span>No response available</span>;

        // Process text to replace [S-X], [IMG-X], and [W-X] with citation components
        const processText = (text) => {
            if (typeof text !== 'string' || (!text.includes('[S-') && !text.includes('[IMG-') && !text.includes('[W-'))) return text;

            // Match [S-X], [IMG-X], and [W-X] patterns
            const parts = text.split(/(\[S-\d+\]|\[IMG-\d+\]|\[W-\d+\])/g);
            return parts.map((part, idx) => {
                // Check for [S-X] pattern
                const sMatch = part.match(/^\[S-(\d+)\]$/);
                if (sMatch) {
                    const num = sMatch[1];
                    const chunk = chunkMap?.[num];
                    const isActive = !showAllHighlights && num === activeCitationNum;
                    const isDifferentDoc = chunk && chunk.document_id !== source?.document_id;

                    return (
                        <span
                            key={idx}
                            className={`modal-citation-link ${isActive ? 'active' : ''} ${isDifferentDoc ? 'different-doc' : ''}`}
                            onClick={() => handleCitationInModal(num)}
                            title={chunk ? `${chunk.document_name} - Page ${chunk.page}` : 'Source'}
                        >
                            {num}
                        </span>
                    );
                }
                
                // Check for [IMG-X] pattern
                const imgMatch = part.match(/^\[IMG-(\d+)\]$/);
                if (imgMatch) {
                    const num = imgMatch[1];
                    const imgKey = `IMG-${num}`;
                    const chunk = chunkMap?.[imgKey];
                    const isDifferentDoc = chunk && chunk.document_id !== source?.document_id;
                    
                    return (
                        <span
                            key={idx}
                            className={`modal-citation-link img-citation ${isDifferentDoc ? 'different-doc' : ''}`}
                            onClick={() => handleCitationInModal(imgKey)}
                            title={chunk?.document_name || 'Image source'}
                        >
                            I{num}
                        </span>
                    );
                }
                
                // Check for [W-X] pattern (web sources)
                const webMatch = part.match(/^\[W-(\d+)\]$/);
                if (webMatch) {
                    const num = webMatch[1];
                    const webKey = `W-${num}`;
                    const chunk = chunkMap?.[webKey];
                    
                    return (
                        <span
                            key={idx}
                            className="modal-citation-link web-citation"
                            onClick={() => {
                                if (chunk?.url) {
                                    window.open(chunk.url, '_blank', 'noopener,noreferrer');
                                }
                            }}
                            title={chunk?.document_name || chunk?.url || 'Web source'}
                        >
                            W{num}
                        </span>
                    );
                }
                
                return <span key={idx}>{part}</span>;
            });
        };

        // Recursive processor - handle nested elements like MessageArea does
        const processChildren = (children) => {
            return React.Children.map(children, child => {
                if (typeof child === 'string') {
                    return processText(child);
                }
                if (React.isValidElement(child) && child.props?.children) {
                    return React.cloneElement(child, {
                        ...child.props,
                        children: processChildren(child.props.children)
                    });
                }
                return child;
            });
        };

        // Custom components for ReactMarkdown - intercept text nodes
        const components = {
            p: ({ children, ...props }) => <p {...props}>{processChildren(children)}</p>,
            li: ({ children, ...props }) => <li {...props}>{processChildren(children)}</li>,
            td: ({ children, ...props }) => <td {...props}>{processChildren(children)}</td>,
            th: ({ children, ...props }) => <th {...props}>{processChildren(children)}</th>,
            strong: ({ children, ...props }) => <strong {...props}>{processChildren(children)}</strong>,
            em: ({ children, ...props }) => <em {...props}>{processChildren(children)}</em>,
            h1: ({ children, ...props }) => <h1 {...props}>{processChildren(children)}</h1>,
            h2: ({ children, ...props }) => <h2 {...props}>{processChildren(children)}</h2>,
            h3: ({ children, ...props }) => <h3 {...props}>{processChildren(children)}</h3>,
            h4: ({ children, ...props }) => <h4 {...props}>{processChildren(children)}</h4>,
        };

        return (
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                {llmResponse}
            </ReactMarkdown>
        );
    };
    // ========== END UPDATED renderAIResponse ==========

    if (!isOpen) return null;

    return (
        <div className="pdf-modal-overlay" onClick={onClose}>
            <div className="pdf-modal-content" onClick={(e) => e.stopPropagation()}>

                <div className="pdf-modal-header">
                    <div className="header-left">
                        <span className="header-icon">{Icons.document}</span>
                        <h2>{getDocumentName()}</h2>
                        <span className="divider">|</span>
                        <label className="hl-toggle" onClick={e => e.stopPropagation()}>
                            <input
                                type="checkbox"
                                checked={showAllHighlights}
                                onChange={e => handleToggleShowAll(e.target.checked)}
                            />
                            <span className="toggle-switch"></span>
                            <span className="toggle-label">Show all</span>
                            <span className="toggle-count">{displayHighlightCount}</span>
                        </label>
                    </div>
                    <div className="header-center">
                        <div className="zoom-controls">
                            <button onClick={() => setScale(s => Math.max(0.5, s - 0.2))} title="Zoom Out">
                                {Icons.zoomOut}
                            </button>
                            <span className="zoom-level">{Math.round(scale * 100)}%</span>
                            <button onClick={() => setScale(s => Math.min(2.5, s + 0.2))} title="Zoom In">
                                {Icons.zoomIn}
                            </button>
                        </div>
                    </div>
                    <button className="close-btn" onClick={onClose} title="Close">
                        {Icons.close}
                    </button>
                </div>

                <div className="pdf-modal-body" ref={containerRef}>

                    <div className="pdf-panel left-panel" style={{ width: leftPanelWidth, minWidth: leftPanelWidth }}>
                        <div className="panel-header">
                            <span className="panel-icon">{Icons.ai}</span>
                            <span>AI Response</span>
                        </div>
                        <div className="panel-content">
                            <div className="ai-response-card">
                                {renderAIResponse()}
                            </div>

                            {pagesWithHighlights.length > 0 && (
                                <div className="highlight-nav-section">
                                    <div className="nav-header">
                                        <span className="nav-icon">{Icons.pages}</span>
                                        <span>Referenced Pages</span>
                                        <span className="highlight-badge">{displayHighlightCount}</span>
                                    </div>
                                    <div className="page-chips">
                                        {pagesWithHighlights.map(pageNum => (
                                            <button
                                                key={pageNum}
                                                className={`page-chip ${pageNum === currentPage ? 'active' : ''}`}
                                                onClick={() => setCurrentPage(pageNum)}
                                            >
                                                {pageNum}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="resize-divider" onMouseDown={handleMouseDown}>
                        <div className="resize-handle" />
                    </div>

                    <div className="pdf-panel right-panel">
                        <div className="panel-header dark">
                            <div className="panel-header-left">
                                <span className="panel-icon">{Icons.document}</span>
                                <span>Document</span>
                                {currentPageHighlights.length > 0 && (
                                    <span className="highlight-count">
                                        {Icons.target}
                                        <span>{currentPageHighlights.length}</span>
                                    </span>
                                )}
                            </div>

                            {numPages && (
                                <div className="page-nav">
                                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage <= 1}>
                                        {Icons.chevronLeft}
                                    </button>
                                    <span className="page-indicator">{currentPage} / {numPages}</span>
                                    <button onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))} disabled={currentPage >= numPages}>
                                        {Icons.chevronRight}
                                    </button>
                                </div>
                            )}
                        </div>


                        <div className="pdf-container" key={`${source?.document_id}-${isImageDoc}`}>
                            {isLoading ? (
                                <div className="loading-state">
                                    <div className="spinner"></div>
                                    <span>Loading document...</span>
                                </div>
                            ) : !pdfUrl ? (
                                <div className="error-state">
                                    <span>Failed to load document</span>
                                </div>
                            ) : isImageDoc ? (
                                // Render image instead of PDF
                                <div className="image-viewer-wrapper">
                                    <img 
                                        src={pdfUrl} 
                                        alt={getDocumentName()}
                                        style={{ 
                                            maxWidth: '100%', 
                                            maxHeight: '100%',
                                            objectFit: 'contain',
                                            transform: `scale(${scale})`
                                        }}
                                    />
                                </div>
                            ) : (
                                <Document
                                    file={pdfUrl}
                                    onLoadSuccess={onDocumentLoadSuccess}
                                    loading={<div className="loading-state"><div className="spinner"></div></div>}
                                    error={<div className="error-state"><span>Failed to load PDF</span></div>}
                                >
                                    <div className="pdf-page-wrapper">
                                        <Page
                                            pageNumber={currentPage}
                                            scale={scale}
                                            renderTextLayer={true}
                                            renderAnnotationLayer={false}
                                            onRenderSuccess={onPageRenderSuccess}
                                        />
                                        <div className="highlight-overlay-container">
                                            {renderHighlightOverlays()}
                                        </div>
                                    </div>
                                </Document>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}