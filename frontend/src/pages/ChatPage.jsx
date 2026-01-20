import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Chat from '../components/Chat';
import UploadModal from '../components/UploadModal';
import DocumentPickerModal from '../components/DocumentPickerModal';
import ProcessToast from '../components/ProcessToast';
import { useSelector } from 'react-redux';
import { selectUser } from '../store/slices/authSlice';


import { getDocuments, uploadFiles, getPresignedUrl } from '../services/document.api';
import {
    createNewSession,
    getSessionsList,
    getSessionHistory,
    getAgentResponseStream,
    deleteSession,
    updateSessionDocuments,
    deleteMessage
} from '../services/chat.api';

function ChatPage({ onLogout }) {
    const { sessionId } = useParams();
    const navigate = useNavigate();

    // --- STATE ---
    const [uploadContext, setUploadContext] = useState(null);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [documents, setDocuments] = useState([]);
    const [isDocPickerOpen, setIsDocPickerOpen] = useState(false);
    const [selectedDocIds, setSelectedDocIds] = useState([]);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [streamingMessage, setStreamingMessage] = useState(null);
    const [hasMoreMessages, setHasMoreMessages] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [currentSessionId, setCurrentSessionId] = useState(null);
    const [sidebarSessions, setSidebarSessions] = useState([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

    const [toastState, setToastState] = useState({
        isVisible: false,
        type: 'upload',
        itemCount: 0,
        status: 'processing',
        errorMessage: null
    });

    // Pipeline mode state
    const [pipelineMode, setPipelineMode] = useState('rag');

    // --- REFS ---
    const streamFinalizedRef = useRef(false);
    const streamingTextRef = useRef('');
    const streamingSourcesRef = useRef([]);
    const isSendingRef = useRef(false);

    const user = useSelector(selectUser);


    // --- LOAD SESSIONS ---
    const loadSessions = async () => {
        setIsLoadingSessions(true);
        try {
            const sessions = await getSessionsList();
            setSidebarSessions(sessions);
        } catch (error) {
            console.error("Gagal memuat sesi chat:", error);
        } finally {
            setIsLoadingSessions(false);
        }
    };

    // --- LOAD SESSION FROM URL ---
    const handleLoadSession = async (sid) => {
        setIsLoading(true);
        setCurrentSessionId(sid);
        setHasMoreMessages(false);
        setStreamingMessage(null);

        try {
            const result = await getSessionHistory(sid, 20, 0);
            setMessages(result.messages.map(msg => ({
                message_id: msg.message_id,
                text: msg.message_text,
                sender: msg.sender === 'agent' ? 'ai' : 'user',
                sources: msg.sources || [],
                timestamp: msg.timestamp
            })));
            setHasMoreMessages(result.hasMore);

            // Load selected docs from history response
            if (result.active_document_ids) {
                setSelectedDocIds(result.active_document_ids);
            } else {
                setSelectedDocIds([]);
            }
        } catch (error) {
            console.error("Gagal memuat riwayat sesi:", error);
            // If session not found, redirect to new chat
            navigate('/chat', { replace: true });
        } finally {
            setIsLoading(false);
        }
    };

    // --- LOAD MORE MESSAGES (Pagination) ---
    const handleLoadMore = async () => {
        if (!currentSessionId || isLoadingMore || !hasMoreMessages) return;
        
        setIsLoadingMore(true);
        try {
            const offset = messages.length;
            const result = await getSessionHistory(currentSessionId, 20, offset);
            
            // Prepend older messages to the beginning
            const olderMessages = result.messages.map(msg => ({
                message_id: msg.message_id,
                text: msg.message_text,
                sender: msg.sender === 'agent' ? 'ai' : 'user',
                sources: msg.sources || [],
                timestamp: msg.timestamp
            }));
            
            setMessages(prev => [...olderMessages, ...prev]);
            setHasMoreMessages(result.hasMore);
        } catch (error) {
            console.error("Gagal memuat pesan lama:", error);
        } finally {
            setIsLoadingMore(false);
        }
    };

    // --- EFFECT: Load sessions on mount ---
    useEffect(() => {
        loadSessions();
    }, []);

    useEffect(() => {
        if (sessionId) {
            // Only skip if we're currently streaming to THIS session
            if (isSendingRef.current && currentSessionId === sessionId) {
                return;
            }
            handleLoadSession(sessionId);
        } else {
            setCurrentSessionId(null);
            setMessages([]);
            setSelectedDocIds([]);
        }
    }, [sessionId]);



    // --- SEND MESSAGE ---
    const handleSend = async (e, pendingFiles = []) => {
        if (e) e.preventDefault();
        if (isSendingRef.current) return;

        const promptToSend = input.trim();
        if (!promptToSend && pendingFiles.length === 0) return;

        isSendingRef.current = true;
        
        // Separate images and documents
        const imageFiles = pendingFiles.filter(pf => pf.isImage);
        const docFiles = pendingFiles.filter(pf => !pf.isImage);
        
        // Show user message with image previews
        const userMessage = { 
            text: promptToSend || (imageFiles.length > 0 ? "Analyze this image" : "Process these files"), 
            sender: 'user', 
            timestamp: new Date().toISOString(),
            images: imageFiles.map(f => f.preview),  // Show images in chat
            files: docFiles.map(f => f.name)  // Show file names
        };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        setStreamingMessage(null);

        streamFinalizedRef.current = false;
        streamingTextRef.current = '';
        streamingSourcesRef.current = [];

        try {
            let sessionIdToSend = currentSessionId;
            if (sessionIdToSend === null) {
                const sessionData = await createNewSession("Obrolan Baru");
                sessionIdToSend = sessionData.session_id;
                setCurrentSessionId(sessionIdToSend);

                if (selectedDocIds.length > 0) {
                    await updateSessionDocuments(sessionIdToSend, selectedDocIds);
                }

                await loadSessions();
                navigate(`/chat/${sessionIdToSend}`, { replace: true });
            }

            // Upload all pending files
            let docIdsToSend = [...selectedDocIds];
            
            // Upload images as standalone images
            for (const imgFile of imageFiles) {
                try {
                    const uploadResult = await uploadFiles([imgFile.file], { 
                        withIngest: true, 
                        pipeline: 'dual',
                        isImage: true 
                    });
                    const newDocId = uploadResult.data?.results?.[0]?.document_id;
                    if (newDocId) {
                        docIdsToSend.push(newDocId);
                    }
                } catch (uploadErr) {
                    console.error("Failed to upload image:", uploadErr);
                    // Show error to user
                    setMessages(prev => [...prev, {
                        sender: 'ai',
                        text: ` Failed to upload image: ${uploadErr.message}`,
                        sources: [],
                        timestamp: new Date().toISOString(),
                        isError: true
                    }]);
                    setIsLoading(false);
                    isSendingRef.current = false;
                    return; // Stop processing
                }
            }
            
            // Upload documents
            for (const docFile of docFiles) {
                try {
                    const uploadResult = await uploadFiles([docFile.file], { 
                        withIngest: true, 
                        pipeline: 'dual'
                    });
                    const newDocId = uploadResult.data?.results?.[0]?.document_id;
                    if (newDocId) {
                        docIdsToSend.push(newDocId);
                    }
                } catch (uploadErr) {
                    console.error("Failed to upload document:", uploadErr);
                    // Show error to user
                    setMessages(prev => [...prev, {
                        sender: 'ai',
                        text: `Failed to upload document: ${uploadErr.message}`,
                        sources: [],
                        timestamp: new Date().toISOString(),
                        isError: true
                    }]);
                    setIsLoading(false);
                    isSendingRef.current = false;
                    return; // Stop processing
                }
            }
            
            // Update session docs if we uploaded anything
            if (docIdsToSend.length > selectedDocIds.length) {
                setSelectedDocIds(docIdsToSend);
                if (sessionIdToSend) {
                    await updateSessionDocuments(sessionIdToSend, docIdsToSend);
                }
            }

            await getAgentResponseStream(
                promptToSend || (imageFiles.length > 0 ? "Analyze this image" : "Summarize these documents"),
                docIdsToSend,
                sessionIdToSend,
                (chunk) => {
                    if (streamFinalizedRef.current) return;
                    switch (chunk.type) {
                        case 'token':
                            streamingTextRef.current += chunk.data;
                            setStreamingMessage(prev => ({
                                text: streamingTextRef.current,
                                sources: prev?.sources || [],
                                status: null,
                                isStreaming: true
                            }));
                            break;
                        case 'sources':
                            streamingSourcesRef.current = chunk.sourcesWithNames || chunk.data || [];
                            setStreamingMessage(prev => ({
                                ...prev,
                                sources: [...streamingSourcesRef.current]
                            }));
                            break;
                        case 'error':
                            streamFinalizedRef.current = true;
                            setMessages(prev => [...prev, {
                                sender: 'ai',
                                text: `${chunk.data}`,
                                sources: [],
                                timestamp: new Date().toISOString(),
                                isError: true
                            }]);
                            setStreamingMessage(null);
                            break;
                        case 'user_saved':
                            setMessages(prev => {
                                const updated = [...prev];
                                for (let i = updated.length - 1; i >= 0; i--) {
                                    if (updated[i].sender === 'user' && !updated[i].message_id) {
                                        updated[i].message_id = chunk.message_id;
                                        break;
                                    }
                                }
                                return updated;
                            });
                            break;

                        case 'done':
                            streamFinalizedRef.current = true;
                            const finalSources = streamingSourcesRef.current.length > 0
                                ? streamingSourcesRef.current
                                : (chunk.sources || []);
                            setMessages(prev => [...prev, {
                                sender: 'ai',
                                text: streamingTextRef.current,
                                sources: finalSources,
                                timestamp: new Date().toISOString()
                            }]);
                            setStreamingMessage(null);
                            break;

                    }
                },
                pipelineMode
            );
        } catch (error) {
            console.error("Streaming Error:", error);
            setStreamingMessage(null);
        } finally {
            setIsLoading(false);
            isSendingRef.current = false;
        }
    };

    // --- DELETE SESSION ---
    const handleDeleteSession = async (id, name) => {
        if (window.confirm(`Hapus sesi "${name}"?`)) {
            try {
                await deleteSession(id);
                await loadSessions();
                if (currentSessionId === id) {
                    navigate('/chat');
                }
            } catch (err) {
                alert("Gagal hapus sesi");
            }
        }
    };

    // --- UPLOAD HANDLERS ---
    const handleUploadClick = () => {
        // Now handled by ChatInputBox internally
    };



    const handleUploadFiles = async (files, withIngest) => {
        setToastState({
            isVisible: true,
            type: withIngest ? 'upload_ingest' : 'upload',
            itemCount: files.length,
            status: 'processing',
            errorMessage: null
        });

        setIsUploadModalOpen(false);
        try {
            // 1. Upload with DUAL pipeline
            const result = await uploadFiles(files, {
                withIngest: true,  // Always ingest for chat uploads
                parentId: uploadContext?.folderId || null,
                tagIds: uploadContext?.tagId ? [uploadContext.tagId] : [],
                isFavorite: uploadContext?.isFavorite || false,
                pipeline: 'dual'  // ← ADD THIS
            });

            console.log("doc-id:", result.data.results[0].document_id)

            // 2. Auto-attach uploaded docs to session
            const newDocIds = result.data.results
                .filter(r => r.success)
                .map(r => r.document_id);

            if (newDocIds.length > 0) {
                const mergedIds = [...new Set([...selectedDocIds, ...newDocIds])];
                setSelectedDocIds(mergedIds);  // ← ALWAYS update local state

                // Only update DB if session already exists
                if (currentSessionId) {
                    await updateSessionDocuments(currentSessionId, mergedIds);
                }
                // If no session yet, docs will be attached when session is created (in handleSend)
            }

            setToastState(prev => ({ ...prev, status: 'complete' }));
        }

        catch (err) {
            setToastState(prev => ({
                ...prev,
                status: 'error',
                errorMessage: err.message
            }));
        } finally {
            setUploadContext(null);
        }
    };

    const handleToastDismiss = () => {
        setToastState(prev => ({ ...prev, isVisible: false }));
    };

    // --- DELETE MESSAGE ---
    const handleDeleteMessage = async (messageId) => {
        if (!currentSessionId) return;

        try {
            await deleteMessage(currentSessionId, messageId);
            // Reload messages setelah delete
            await handleLoadSession(currentSessionId);
        } catch (error) {
            console.error("Gagal hapus pesan:", error);
            alert("Gagal menghapus pesan");
        }
    };


    return (
        <div className={`app-layout ${isSidebarCollapsed ? 'collapsed' : ''}`}>
            <Sidebar
                onViewChange={(view) => {
                    if (view === 'knowledge_base') navigate('/knowledge-base');
                }}
                onNewChatRequest={() => navigate('/chat')}
                sidebarSessions={sidebarSessions}
                onSessionClick={(id) => navigate(`/chat/${id}`)}
                currentSessionId={currentSessionId}
                isLoading={isLoadingSessions}
                onDeleteSession={handleDeleteSession}
                onLogout={onLogout}
                isCollapsed={isSidebarCollapsed}
                setIsCollapsed={setIsSidebarCollapsed}
                user={user}
            />

            <main className="main-content">
                <Chat
                    sessionName={sidebarSessions.find(s => s.session_id === currentSessionId)?.session_name}
                    messages={messages}
                    isLoading={isLoading}
                    streamingMessage={streamingMessage}
                    hasMoreMessages={hasMoreMessages}
                    isLoadingMore={isLoadingMore}
                    onLoadMore={handleLoadMore}
                    input={input}
                    setInput={setInput}
                    onSend={handleSend}
                    onUploadClick={handleUploadClick}
                    onKBPickerClick={() => setIsDocPickerOpen(true)}
                    selectedDocCount={selectedDocIds.length}
                    onDeleteMessage={handleDeleteMessage}
                    pipelineMode={pipelineMode}
                    onPipelineModeChange={setPipelineMode}
                />
            </main>

            <UploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onUpload={handleUploadFiles}
                uploadContext={uploadContext}
            />

            <DocumentPickerModal
                isOpen={isDocPickerOpen}
                onClose={() => setIsDocPickerOpen(false)}
                documents={documents}
                selectedIds={selectedDocIds}
                onSave={async (docIds) => {
                    setSelectedDocIds(docIds);
                    if (currentSessionId) {
                        await updateSessionDocuments(currentSessionId, docIds);
                    }
                }}
            />

            <ProcessToast
                isVisible={toastState.isVisible}
                type={toastState.type}
                itemCount={toastState.itemCount}
                status={toastState.status}
                errorMessage={toastState.errorMessage}
                onDismiss={handleToastDismiss}
            />
        </div>
    );
}

export default ChatPage;
