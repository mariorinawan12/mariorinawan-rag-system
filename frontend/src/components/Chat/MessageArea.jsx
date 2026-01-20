import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import PdfViewerModal from '../PdfViewerModals';
import FollowUpModal from './FollowUpModal';
import './MessageArea.css';

const DocumentIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
);

const ExternalLinkIcon = () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        <polyline points="15 3 21 3 21 9" />
        <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
);

const WebIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
        <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
    </svg>
);

function formatTimestamp(isoString) {
    if (!isoString) return '';
    
    // Force UTC parsing - tambahin Z kalo belum ada
    let utcString = isoString;
    if (!isoString.endsWith('Z') && !isoString.includes('+')) {
        utcString = isoString.replace(' ', 'T') + 'Z';
    }
    
    const date = new Date(utcString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const timeString = hours + ':' + minutes;
    
    if (isToday) return timeString;
    
    const day = date.getDate();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const month = months[date.getMonth()];
    return day + ' ' + month + ', ' + timeString;
}




// ========== FIXED: Support both doc_id AND document_id ==========

function buildChunkMapFromSources(sources) {
    const chunkMap = {};
    if (!sources || !Array.isArray(sources)) return chunkMap;

    sources.forEach(src => {
        if (!src.citation_number) return;

        const citationNum = String(src.citation_number);
        const firstBbox = src.bboxes?.[0];
        const docId = src.document_id || src.doc_id;

        // Check if this is an image source (IMG-X format or is_image_doc flag)
        const isImageDoc = src.is_image_doc || citationNum.startsWith('IMG-');
        
        // Check if this is a web source (W-X format or is_web flag)
        const isWeb = src.is_web || citationNum.startsWith('W-');

        chunkMap[citationNum] = {
            chunk_id: src.chunk_id,
            document_id: docId,
            document_name: src.document_name || src.title,
            page: firstBbox?.page || 1,
            bboxes: src.bboxes || [],
            is_image_doc: isImageDoc,
            is_web: isWeb,
            url: src.url,
            content: src.content
        };
    });

    return chunkMap;
}

function buildAllHighlights(sources, documentId) {
    const allHighlights = [];
    if (!sources || !Array.isArray(sources) || !documentId) return allHighlights;

    sources.forEach(src => {
        const srcDocId = src.document_id || src.doc_id;  // ← FIXED
        if (srcDocId !== documentId) return;

        const citationNum = String(src.citation_number);
        (src.bboxes || []).forEach(b => {
            if (!b.bbox || !b.page) return;

            allHighlights.push({
                page_no: b.page,
                bbox: b.bbox,
                chunk_id: src.chunk_id,
                citation_number: citationNum,
                document_id: srcDocId
            });
        });
    });

    return allHighlights;
}

function getUniqueDocuments(sources) {
    if (!sources || !Array.isArray(sources)) return [];
    const seen = new Map();
    sources.forEach(src => {
        const docId = src.document_id || src.doc_id;
        const isWeb = src.is_web || String(src.citation_number || '').startsWith('W-');
        
        // For web sources, use URL as unique key
        const key = isWeb ? src.url : docId;
        
        if (key && !seen.has(key)) {
            seen.set(key, {
                document_id: docId,
                document_name: typeof src.document_name === 'string'
                    ? src.document_name
                    : src.document_name?.document_name || src.title || 'Document',
                is_image_doc: src.is_image_doc || false,
                is_web: isWeb,
                url: src.url,
                content: src.content
            });
        }
    });
    return Array.from(seen.values());
}

// ========== END FIXES ==========

function TextWithCitations({ text, chunkMap, onCitationClick, onWebCitationClick }) {
    if (!text) return null;
    // Support [S-X], [IMG-X], and [W-X] citations
    const parts = text.split(/(\[S-\d+\]|\[IMG-\d+\]|\[W-\d+\])/g);

    return (
        <>
            {parts.map((part, idx) => {
                // Check for [S-X] pattern
                const sMatch = part.match(/^\[S-(\d+)\]$/);
                if (sMatch) {
                    const num = sMatch[1];
                    const data = chunkMap?.[num];
                    return (
                        <span
                            key={idx}
                            className="citation-link"
                            onClick={(e) => {
                                e.stopPropagation();
                                onCitationClick(num, data);
                            }}
                            title={data ? `Page ${data.page}` : 'View source'}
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
                    const data = chunkMap?.[imgKey];
                    return (
                        <span
                            key={idx}
                            className="citation-link img-citation"
                            onClick={(e) => {
                                e.stopPropagation();
                                onCitationClick(imgKey, data);
                            }}
                            title={data?.document_name || 'View image'}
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
                    const data = chunkMap?.[webKey];
                    return (
                        <span
                            key={idx}
                            className="citation-link web-citation"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (data?.url) {
                                    window.open(data.url, '_blank', 'noopener,noreferrer');
                                }
                            }}
                            title={data?.document_name || data?.url || 'Web source'}
                        >
                            W{num}
                        </span>
                    );
                }
                
                return <span key={idx}>{part}</span>;
            })}
        </>
    );
}

function createMarkdownComponents(chunkMap, onCitationClick) {
    const processText = (text) => {
        if (typeof text !== 'string' || (!text.includes('[S-') && !text.includes('[IMG-') && !text.includes('[W-'))) return text;
        return <TextWithCitations text={text} chunkMap={chunkMap} onCitationClick={onCitationClick} />;
    };

    // Recursive processor - bisa handle nested elements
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

    return {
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
}


export default function MessageArea({
    messages,
    isLoading,
    streamingMessage,
    hasMore,
    isLoadingMore,
    onLoadMore,
    onDeleteMessage,
    scrollContainerRef  // ← Pass from parent
}) {
    const endOfMessagesRef = useRef(null);
    const chatViewRef = useRef(null);
    const prevScrollHeight = useRef(0);
    const isFirstLoad = useRef(true);

    // Use passed scrollContainerRef or fallback to chatViewRef
    const getScrollContainer = () => scrollContainerRef?.current || chatViewRef.current?.parentElement;

    const [modalOpen, setModalOpen] = useState(false);
    const [selectedSource, setSelectedSource] = useState(null);
    const [selectedLlmResponse, setSelectedLlmResponse] = useState('');
    const [selectedChunkMap, setSelectedChunkMap] = useState({});
    const [allSources, setAllSources] = useState([]);

    // Follow-up modal state
    const [isFollowUpOpen, setIsFollowUpOpen] = useState(false);
    const [followUpMessage, setFollowUpMessage] = useState(null);
    
    // Track if we just loaded more (to prevent auto-scroll to bottom)
    const justLoadedMore = useRef(false);

    useEffect(() => {
        if (messages.length > 0 || streamingMessage?.text) {
            // Skip auto-scroll if we just loaded more messages
            if (justLoadedMore.current) {
                return;
            }
            
            if (isFirstLoad.current) {
                endOfMessagesRef.current?.scrollIntoView({ behavior: 'instant' });
                isFirstLoad.current = false;
            } else if (!isLoadingMore) {
                endOfMessagesRef.current?.scrollIntoView({ behavior: 'instant' });
            }
        }
    }, [messages.length, streamingMessage?.text, isLoadingMore]);

    useEffect(() => {
        if (messages.length === 0) isFirstLoad.current = true;
    }, [messages.length]);

    // Restore scroll position after loading more
    useEffect(() => {
        const container = getScrollContainer();
        if (container && prevScrollHeight.current > 0 && justLoadedMore.current) {
            const newScrollTop = container.scrollHeight - prevScrollHeight.current;
            container.scrollTop = newScrollTop;
            prevScrollHeight.current = 0;
            justLoadedMore.current = false;
        }
    }, [messages]);

    const handleLoadMore = () => {
        if (isLoadingMore || !hasMore) return;
        const container = getScrollContainer();
        prevScrollHeight.current = container?.scrollHeight || 0;
        justLoadedMore.current = true;
        onLoadMore();
    };

    const openModalWithCitation = (citationNum, sources, llmResponse) => {
        const chunkMap = buildChunkMapFromSources(sources);
        const citationData = chunkMap[citationNum];

        if (!citationData) return;

        const allHighlights = buildAllHighlights(sources, citationData.document_id);

        setSelectedSource({
            document_id: citationData.document_id,
            document_name: citationData.document_name,
            highlights: allHighlights,
            targetPage: citationData.page || 1,
            showAllOnOpen: false,
            activeCitationNum: citationNum,
            is_image_doc: citationData.is_image_doc || false
        });
        setSelectedLlmResponse(llmResponse);
        setSelectedChunkMap(chunkMap);
        setAllSources(sources);
        setModalOpen(true);
    };

    const openModalShowAll = (doc, sources, llmResponse) => {
        const chunkMap = buildChunkMapFromSources(sources);
        const allHighlights = buildAllHighlights(sources, doc.document_id);

        setSelectedSource({
            document_id: doc.document_id,
            document_name: doc.document_name,
            highlights: allHighlights,
            targetPage: 1,
            showAllOnOpen: true,
            activeCitationNum: null,
            is_image_doc: doc.is_image_doc || false
        });
        setSelectedLlmResponse(llmResponse);
        setSelectedChunkMap(chunkMap);
        setAllSources(sources);
        setModalOpen(true);
    };

    const handleModalCitationSwitch = (citationNum) => {
        const citationData = selectedChunkMap[citationNum];
        if (!citationData) return;

        if (citationData.document_id !== selectedSource.document_id) {
            const allHighlights = buildAllHighlights(allSources, citationData.document_id);

            setSelectedSource({
                document_id: citationData.document_id,
                document_name: citationData.document_name,
                highlights: allHighlights,
                targetPage: citationData.page || 1,
                showAllOnOpen: false,
                activeCitationNum: citationNum,
                is_image_doc: citationData.is_image_doc || false
            });
        } else {
            setSelectedSource(prev => ({
                ...prev,
                targetPage: citationData.page || 1,
                showAllOnOpen: false,
                activeCitationNum: citationNum
            }));
        }
    };

    const renderAIMessage = (text, sources, llmResponse) => {
        if (!text) return null;
        const chunkMap = buildChunkMapFromSources(sources);

        const onCitationClick = (num) => {
            openModalWithCitation(num, sources, llmResponse);
        };

        const components = createMarkdownComponents(chunkMap, onCitationClick);

        return (
            <div className="markdown-content">
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                    {text}
                </ReactMarkdown>
            </div>
        );
    };

    const renderSources = (sources, llmResponse) => {
        const uniqueDocs = getUniqueDocuments(sources);
        if (uniqueDocs.length === 0) return null;
        
        // Separate doc sources and web sources
        const docSources = uniqueDocs.filter(d => !d.is_web);
        const webSources = uniqueDocs.filter(d => d.is_web);

        return (
            <div className="sources-section">
                {docSources.length > 0 && (
                    <>
                        <div className="sources-label">Documents</div>
                        <div className="sources-list">
                            {docSources.map((doc) => (
                                <button
                                    key={doc.document_id}
                                    className="source-card"
                                    onClick={() => openModalShowAll(doc, sources, llmResponse)}
                                >
                                    <span className="source-icon">
                                        <DocumentIcon />
                                    </span>
                                    <span className="source-name">{doc.document_name}</span>
                                    <span className="source-arrow">
                                        <ExternalLinkIcon />
                                    </span>
                                </button>
                            ))}
                        </div>
                    </>
                )}
                {webSources.length > 0 && (
                    <>
                        <div className="sources-label">Web Sources</div>
                        <div className="sources-list web-sources">
                            {webSources.map((web, idx) => (
                                <a
                                    key={web.url || idx}
                                    className="source-card web-source"
                                    href={web.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <span className="source-icon web">
                                        <WebIcon />
                                    </span>
                                    <span className="source-name">{web.document_name}</span>
                                    <span className="source-arrow">
                                        <ExternalLinkIcon />
                                    </span>
                                </a>
                            ))}
                        </div>
                    </>
                )}
            </div>
        );
    };

    return (
        <>
            <div className="chat-view" ref={chatViewRef}>
                {hasMore && (
                    <button className="load-more-btn" onClick={handleLoadMore} disabled={isLoadingMore}>
                        {isLoadingMore ? 'Loading...' : 'Load earlier messages'}
                    </button>
                )}

                {messages.map((m, i) => {
                    const messageText = m.text || m.message_text;
                    const isAI = m.sender === 'ai' || m.sender === 'agent';

                    // USER MESSAGE
                    if (!isAI) {
                        return (
                            <div key={m.message_id || i} className="user-message-wrapper">
                                <div className="message-bubble user">
                                    <span>{messageText}</span>
                                    {m.timestamp && <div className="timestamp">{formatTimestamp(m.timestamp)}</div>}
                                </div>
                                {onDeleteMessage && (
                                    <div className="message-actions">
                                        <button
                                            className="action-btn"
                                            onClick={() => {
                                                if (window.confirm('Hapus pesan ini beserta pasangannya?')) {
                                                    onDeleteMessage(m.message_id);
                                                }
                                            }}
                                            title="Hapus"
                                        >
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                                            </svg>
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    }

                    // AI MESSAGE
                    return (
                        <div key={m.message_id || i} className="message-bubble ai">
                            {renderAIMessage(messageText, m.sources, messageText)}
                            {renderSources(m.sources, messageText)}
                            {m.timestamp && <div className="timestamp">{formatTimestamp(m.timestamp)}</div>}
                        </div>
                    );
                })}



                {streamingMessage && (
                    <div className="message-bubble ai streaming">
                        {streamingMessage.status && !streamingMessage.text && (
                            <div className="streaming-status">{streamingMessage.status}</div>
                        )}
                        {streamingMessage.text && renderAIMessage(
                            streamingMessage.text,
                            streamingMessage.sources,
                            streamingMessage.text
                        )}
                        {streamingMessage.sources && renderSources(
                            streamingMessage.sources,
                            streamingMessage.text
                        )}
                        {streamingMessage.isStreaming && streamingMessage.text && (
                            <span className="cursor-blink">|</span>
                        )}
                    </div>
                )}

                {isLoading && !streamingMessage && <div className="message-bubble ai thinking">Thinking</div>}

                <div ref={endOfMessagesRef} />
            </div>

            <PdfViewerModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                source={selectedSource}
                llmResponse={selectedLlmResponse}
                chunkMap={selectedChunkMap}
                onCitationSwitch={handleModalCitationSwitch}
            />

            {/* <FollowUpModal
                isOpen={isFollowUpOpen}
                onClose={() => setIsFollowUpOpen(false)}
                originalMessage={followUpMessage}
            /> */}
        </>
    );
}
