const multer = require('multer');
const fs = require('fs');
const ingestService = require('../services/ingest.service.js');
const { incrementPageCount } = require('../middleware/quota.middleware');

const UPLOADS_DIR = 'uploads';
if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR);
}

const uploadMiddleware = multer({ storage: multer.memoryStorage() });

/**
 * 1. HANDLE FILE UPLOAD
 */
const handleFileUpload = (req, res) => {
    uploadMiddleware.array('documentFiles')(req, res, async (err) => {
        if (err) return res.status(500).json({ success: false, message: 'File upload error.' });
        const files = req.files;
        const { user_id } = req.user;
        
        // Existing
        const withIngest = req.body.with_ingest === 'true'; 
        
        // NEW: Context fields
        const parentId = req.body.parent_id || null;
        const tagIds = req.body.tag_ids ? JSON.parse(req.body.tag_ids) : [];
        const isFavorite = req.body.is_favorite === 'true';
        const pipelineMode = req.body.pipeline || 'quality';
        try {
            const result = await ingestService.processMultipleFiles(
                files, 
                user_id, 
                withIngest,
                { parentId, tagIds, isFavorite, pipeline: pipelineMode}
            );
            
            console.log('📦 Upload result:', JSON.stringify(result, null, 2));
            
            // Increment page count using actual page counts from Python
            let totalPages = 0;
            for (const fileResult of result.results) {
                console.log('📄 File result:', JSON.stringify(fileResult, null, 2));
                if (fileResult.success && fileResult.page_count) {
                    totalPages += fileResult.page_count;
                }
            }
            
            console.log('📊 Total pages to increment:', totalPages);
            
            if (totalPages > 0) {
                console.log('📊 Incrementing page count for user:', user_id, 'pages:', totalPages);
                await incrementPageCount(user_id, totalPages);
                console.log('✅ Page count incremented');
            } else {
                console.log('⚠️ No pages to increment (totalPages = 0)');
            }
            
            res.status(200).json({ success: true, data: result });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });
};

const handleBulkIngest = async (req, res) => {
    const { document_ids } = req.body; // Array of IDs
    if (!document_ids || document_ids.length === 0) {
        return res.status(400).json({ success: false, message: 'No IDs provided' });
    }

    try {
        const result = await ingestService.runBulkIngest(document_ids);
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};


async function deleteMultipleFiles(req, res) {
    const { document_ids } = req.body; 
    const { user_id } = req.user;

    if (!document_ids || !Array.isArray(document_ids) || document_ids.length === 0) {
        return res.status(400).json({ 
            success: false, 
            message: "Daftar ID dokumen untuk dihapus harus disediakan." 
        });
    }

    try {
        // Service sekarang butuh user_id untuk validasi kepemilikan
        const result = await ingestService.deleteMultipleFiles(document_ids, user_id);

        if (result.deletedCount === 0) {
             return res.status(404).json({ 
                success: false, 
                message: "Tidak ada dokumen yang ditemukan atau Anda tidak memiliki akses."
            });
        }

        return res.status(200).json({
            success: true,
            message: `${result.deletedCount} dokumen berhasil dihapus.`,
            data: result.results 
        });

    } catch (error) {
        console.error("Gagal menghapus dokumen:", error.message);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error: Gagal menghapus dokumen."
        });
    }
}

/**
 * 3. GET DOCUMENT URL (PRE-SIGNED)
 */
async function getDocumentUrl(req, res) {
    try {
        const { document_id } = req.body;
            
        const document = await ingestService.getStoragePathById(document_id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Dokumen tidak ditemukan."
            });
        }
             
        const downloadUrl = await ingestService.generatePresignedUrl(document);
        
        return res.status(200).json({
            success: true,
            document_name: document.document_name,
            url: downloadUrl
        });

    } catch (error) {
        console.error("Error in getDocumentUrl Controller:", error.message);
        return res.status(error.message.includes("not found") ? 404 : 500).json({
            success: false,
            message: error.message
        });
    }
}

async function listUserDocuments(req,res){
    try {
        // Ambil userId dari req.user yang sudah diproses middleware auth
        const { user_id } = req.user

        
        // Panggil service tanpa perlu agentId
        const documents = await ingestService.listUserDocuments(user_id);

        console.log(documents)
        
        return res.status(200).json(documents);
    } catch (error) {
        console.error("Error Get Docs:", error);
        return res.status(500).json({ message: "Gagal mengambil dokumen" });
    }
}

module.exports = { 
    handleFileUpload,
    handleBulkIngest, 
    deleteMultipleFiles, 
    getDocumentUrl,
    listUserDocuments
};