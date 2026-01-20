import React, { useState, useEffect,useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import KnowledgeBase from '../components/KnowledgeBase';
import UploadModal from '../components/UploadModal';
import ProcessToast from '../components/ProcessToast';
import { useDispatch, useSelector } from 'react-redux';
import { addPendingUploads, clearPendingUploads } from '../store/slices/uploadSlice';
import { selectUser } from '../store/slices/authSlice';


import { getDocuments, uploadFiles, deleteMultipleFiles, getPresignedUrl, runBulkIngest } from '../services/document.api';
import { getSessionsList, deleteSession } from '../services/chat.api';

function KnowledgeBasePage({ onLogout }) {
    const navigate = useNavigate();

    // --- STATE ---
    const [uploadContext, setUploadContext] = useState(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    // const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [sidebarSessions, setSidebarSessions] = useState([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(false);
    const [isIngesting, setIsIngesting] = useState(false);
    // const [pendingUploads, setPendingUploads] = useState([]);
    const dispatch = useDispatch();
    const pendingUploads = useSelector(state => state.upload.pendingUploads);
    const fileInputRef = useRef(null);
    const user = useSelector(selectUser);




    const [toastState, setToastState] = useState({
        isVisible: false,
        type: 'upload',
        itemCount: 0,
        status: 'processing',
        errorMessage: null
    });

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

    useEffect(() => {
        loadSessions();
    }, []);

    // --- UPLOAD HANDLERS ---
    const handleUploadClick = (context) => {
    setUploadContext(context);
    fileInputRef.current?.click();  // Langsung trigger file picker
};

const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    
    // Validate file type
    const allowedTypes = ['.pdf', '.txt', '.ppt', '.pptx', '.doc', '.docx', 'img', '.png', '.jpg', '.jpeg', '.webp', '.gif'];
    const invalidFiles = files.filter(f => 
        !allowedTypes.some(ext => f.name.toLowerCase().endsWith(ext))
    );
    
    if (invalidFiles.length > 0) {
        alert('Only PDF, TXT, DOC, DOCX, PPT, PPTX files are allowed');
        e.target.value = '';
        return;
    }
    
    // Upload with quality pipeline
    await handleUploadFiles(files, true);
    e.target.value = '';
};


    // const handleUploadClick = (context) => {
    //     let folderName = null;
    //     if (context?.folderId) {
    //         folderName = context.folderName || 'Folder';
    //     }

    //     setUploadContext({
    //         ...context,
    //         folderName: folderName,
    //         tagName: context.tagName || null,
    //         tagColor: context.tagColor || null
    //     });
    //     setIsUploadModalOpen(true);
    // };

    // const handleUploadFiles = async (files, withIngest) => {
    //     setToastState({
    //         isVisible: true,
    //         type: withIngest ? 'upload_ingest' : 'upload',
    //         itemCount: files.length,
    //         status: 'processing',
    //         errorMessage: null
    //     });

    //     setIsUploadModalOpen(false);

    //     try {
    //         await uploadFiles(files, {
    //             withIngest: withIngest,
    //             parentId: uploadContext?.folderId || null,
    //             tagIds: uploadContext?.tagId ? [uploadContext.tagId] : [],
    //             isFavorite: uploadContext?.isFavorite || false,
    //             pipeline : 'quality'
    //         });

    //         setToastState(prev => ({ ...prev, status: 'complete' }));
    //         setRefreshTrigger(prev => prev + 1);
    //     } catch (err) {
    //         setToastState(prev => ({
    //             ...prev,
    //             status: 'error',
    //             errorMessage: err.message
    //         }));
    //     } finally {
    //         setUploadContext(null);
    //     }
    // };

    const handleUploadFiles = async (files, withIngest) => {
        // Create ghost rows immediately
        const ghosts = Array.from(files).map((file, idx) => ({
            item_id: `uploading-${Date.now()}-${idx}`,
            name: file.name,
            type: 'file',
            created_at: new Date().toISOString(),
            file_size: file.size,
            status: 'uploading',
            isUploading: true,
            tags: []
        }));

        // setPendingUploads(ghosts);
        dispatch(addPendingUploads(ghosts));

        // setToastState({
        //     isVisible: true,
        //     type: withIngest ? 'upload_ingest' : 'upload',
        //     itemCount: files.length,
        //     status: 'processing',
        //     errorMessage: null
        // });

        //setIsUploadModalOpen(false);

        try {
            await uploadFiles(files, {
                withIngest: withIngest,
                parentId: uploadContext?.folderId || null,
                tagIds: uploadContext?.tagId ? [uploadContext.tagId] : [],
                isFavorite: uploadContext?.isFavorite || false,
                pipeline: 'quality'
            });

            // setToastState(prev => ({ ...prev, status: 'complete' }));
            setRefreshTrigger(prev => prev + 1);
            dispatch(clearPendingUploads());
        } catch (err) {
            dispatch(clearPendingUploads());
            setToastState({
                isVisible: true,
                type: 'upload',
                itemCount: files.length,
                status: 'error',
                errorMessage: err.message
            });
        } finally {
            dispatch(clearPendingUploads());
            setUploadContext(null);
        }
    };


    const handleDeleteDocs = async (ids) => {
        try {
            await deleteMultipleFiles(ids);
            setRefreshTrigger(prev => prev + 1);
        } catch (err) {
            alert("Gagal hapus dokumen");
        }
    };

    const handleRunIngest = async (ids) => {
        if (!ids || ids.length === 0) return;

        setToastState({
            isVisible: true,
            type: 'ingest',
            itemCount: ids.length,
            status: 'processing',
            errorMessage: null
        });

        try {
            await runBulkIngest(ids);
            setToastState(prev => ({ ...prev, status: 'complete' }));
            setRefreshTrigger(prev => prev + 1);
        } catch (err) {
            setToastState(prev => ({
                ...prev,
                status: 'error',
                errorMessage: err.message
            }));
        }
    };

    const handleToastDismiss = () => {
        setToastState(prev => ({ ...prev, isVisible: false }));
    };

    const handleDeleteSession = async (id, name) => {
        if (window.confirm(`Hapus sesi "${name}"?`)) {
            try {
                await deleteSession(id);
                await loadSessions();
            } catch (err) {
                alert("Gagal hapus sesi");
            }
        }
    };

    return (
        <div className={`app-layout ${isSidebarCollapsed ? 'collapsed' : ''}`}>
            <Sidebar
                onViewChange={(view) => {
                    if (view === 'chat') navigate('/chat');
                }}
                onNewChatRequest={() => navigate('/chat')}
                sidebarSessions={sidebarSessions}
                onSessionClick={(id) => navigate(`/chat/${id}`)}
                currentSessionId={null}
                isLoading={isLoadingSessions}
                onDeleteSession={handleDeleteSession}
                onLogout={onLogout}
                isCollapsed={isSidebarCollapsed}
                setIsCollapsed={setIsSidebarCollapsed}
                user={user}
            />

            <main className="main-content">
                <div className="main-content-scrollable">
                    <KnowledgeBase
                        refreshTrigger={refreshTrigger}
                        // pendingUploads={pendingUploads}
                        onUploadClick={handleUploadClick}
                        onDeleteFiles={handleDeleteDocs}
                        onGetUrl={getPresignedUrl}
                        onRunIngest={handleRunIngest}
                        isIngesting={isIngesting}
                    />
                </div>
            </main>

            {/* <UploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onUpload={handleUploadFiles}
                uploadContext={uploadContext}
            /> */}

            <ProcessToast
                isVisible={toastState.isVisible}
                type={toastState.type}
                itemCount={toastState.itemCount}
                status={toastState.status}
                errorMessage={toastState.errorMessage}
                onDismiss={handleToastDismiss}
            />

            <input
    type="file"
    ref={fileInputRef}
    style={{ display: 'none' }}
    accept="'.pdf', '.txt', '.ppt', '.pptx', '.doc', '.docx', 'img', '.png', '.jpg', '.jpeg', '.webp', '.gif'"
    onChange={handleFileChange}
/>

        </div>
    );
}

export default KnowledgeBasePage;
