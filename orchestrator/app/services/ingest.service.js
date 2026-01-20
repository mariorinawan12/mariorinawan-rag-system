const axios = require('axios');
const path = require('path');
const FormData = require('form-data');
const { Pool } = require('pg');
const dbConfig = require('../config/database.config');
const { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } = require('@aws-sdk/client-s3');
const { s3Client } = require('../config/oss.config');
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

// Separate S3 client for presigned URLs with public endpoint
const publicS3Client = new S3Client({
    region: "auto",
    endpoint: process.env.R2_PUBLIC_URL || process.env.R2_URL,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
    forcePathStyle: true,
});
const chatService = require('./chat.service');


const pool = new Pool(dbConfig);

const getPythonUrl = (path) => {
    const baseUrl = (process.env.PYTHON_ENGINE_URL || 'http://localhost:5000').replace(/\/$/, "");
    return `${baseUrl}${path}`;
};

const PYTHON_INGEST_URL = getPythonUrl('/ingest');
const PYTHON_RUN_INGEST_URL = getPythonUrl('/ingest/run-ingest');
const PYTHON_DELETE_URL = getPythonUrl('/ingest');

const log = {
    info: (msg, data) => console.log(`ℹ️  ${msg}`, data || ''),
    warn: (msg, data) => console.warn(`⚠️  ${msg}`, data || ''),
    error: (msg, data) => console.error(`❌ ${msg}`, data || ''),
    success: (msg, data) => console.log(`✅ ${msg}`, data || '')
};



/**
 * 2. processUploadedFile - MODIFIED: Pass-Through Pattern (Node JS Book Path -> Python Upload)
 *  Added image detection - images go to standalone image handler
 */
async function processUploadedFile(file, userId, withIngest = false, context = {}) {
    const { parentId = null, tagIds = [], isFavorite = false, pipeline = 'quality' } = context;

    const client = await pool.connect();
    let docId;

    const imageExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp'];
    const fileExt = path.extname(file.originalname).toLowerCase();
    const isImage = imageExtensions.includes(fileExt);

    // Ambil nama tanpa ekstensi (contoh: "Proposal Skripsi.docx" -> "Proposal Skripsi")
    const originalNameWithoutExt = path.parse(file.originalname).name;

    //  Keep original extension for images, .pdf for docs
    const finalFileName = isImage ? file.originalname : `${originalNameWithoutExt}.pdf`;

    // TENTUKAN PATH STORAGE
    const r2Key = `${userId}/docs/${Date.now()}-${finalFileName}`;

    try {
        log.info(`📄 Processing file: ${file.originalname} -> Storing as: ${finalFileName}${isImage ? ' (IMAGE)' : ''}`);

        await client.query('BEGIN');

        // Step 2: Create document record 
        const docRes = await client.query(
            `INSERT INTO documents (user_id, document_name, storage_path, status, type, parent_id, is_favorite, file_size)
             VALUES ($1, $2, $3, 'parsed', 'file', $4, $5, $6) 
             RETURNING document_id`,
            [
                userId,
                finalFileName,
                r2Key,
                parentId,
                isFavorite,
                file.size
            ]
        );
        docId = docRes.rows[0].document_id;

        // Step 3: Add tags if provided
        if (tagIds.length > 0) {
            for (const tagId of tagIds) {
                await client.query(
                    `INSERT INTO document_tags (document_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
                    [docId, tagId]
                );
            }
        }
        console.log('DEBUG file:', {
    hasBuffer: !!file.buffer,
    bufferLength: file.buffer?.length,
    originalname: file.originalname,
    mimetype: file.mimetype
});

        // Step 4: Build FormData for Python
        const form = new FormData();
        form.append('file', file.buffer, {
            filename: file.originalname,
            contentType: file.mimetype
        });
        form.append('doc_id', docId);
        form.append('with_ingest', withIngest.toString());
        form.append('target_oss_path', r2Key);
        form.append('pipeline', pipeline);
        
        //  Pass is_image flag to Python
        form.append('is_image', isImage.toString());

        // Step 5: Send to Python
        log.info(`Sending to Python Engine: ${PYTHON_INGEST_URL}`);
        const pyRes = await axios.post(PYTHON_INGEST_URL, form, {
            headers: form.getHeaders(),
            maxBodyLength: Infinity,
            timeout: 600000 
        });

        const pyStatus = pyRes.data?.status;
        if (pyStatus !== 'success' && pyStatus !== 'parsed' && pyStatus !== 'fast_ready') {
            throw new Error(pyRes.data?.message || "Python engine failure");
        }

        // Step 6: Update status if ingest
        if (withIngest && pyStatus === 'success') {
            await client.query(`UPDATE documents SET status='completed' WHERE document_id=$1`, [docId]);
        }

        await client.query('COMMIT');

        return {
            success: true,
            document_id: docId,
            filename: finalFileName,
            page_count: pyRes.data?.page_count || 0,  // Pass page count for quota
            status: withIngest ? 'completed' : 'parsed'
        };

    } catch (e) {
        if (client) await client.query('ROLLBACK');
        log.error(`Process failed for ${file.originalname}:`, e.message);
        throw e;
    } finally {
        if (client) client.release();
    }
}


async function runBulkIngest(docIds) {
    try {
        log.info(`Requesting Bulk Ingest to: ${PYTHON_RUN_INGEST_URL}`);

        const pyRes = await axios.post(PYTHON_RUN_INGEST_URL, {
            document_ids: docIds
        });

        if (pyRes.data?.status === 'success') {
            await pool.query(
                `UPDATE documents SET status='completed' WHERE document_id = ANY($1::uuid[])`,
                [docIds]
            );
            return { success: true, message: pyRes.data.message };
        } else {
            throw new Error(pyRes.data?.message || "Bulk ingest rejected by Python");
        }
    } catch (error) {
        log.error("Bulk Ingest Error:", error.message);
        throw new Error(`Python Bulk Ingest Error: ${error.message}`);
    }
}

/**
 * 1. processMultipleFiles - Add context parameter
 */
async function processMultipleFiles(files, userId, withIngest = false, context = {}) {
    const results = [];
    for (const file of files) {
        try {
            const res = await processUploadedFile(file, userId, withIngest, context);
            results.push(res);
        } catch (e) {
            results.push({ filename: file.originalname, success: false, error: e.message });
        }
    }
    return {
        processedCount: results.filter(r => r?.success).length,
        totalCount: files.length,
        results
    };
}
/**
 * Delete document 
 */
async function deleteDocument(docId, userId) {
    // Get document info
    const docRes = await pool.query(
        `SELECT storage_path FROM documents WHERE document_id=$1 AND user_id=$2`,
        [docId, userId]
    );

    if (!docRes.rows.length) {
        throw new Error('Document not found');
    }

    // Delete from PostgreSQL via Python
    try {
        await axios.delete(`${PYTHON_DELETE_URL}/${docId}`);
        log.info('Deleted from postgres');
    } catch (e) {
        log.warn('Deleted from postgres', e.message);
    }

    // Delete from R2
    try {
        await s3Client.send(new DeleteObjectCommand({
            Bucket: process.env.R2_BUCKET_NAME,
            Key: docRes.rows[0].storage_path
        }));
        log.info('Deleted from R2');
    } catch (e) {
        log.warn('R2 delete failed:', e.message);
    }

    // Delete from PostgreSQL
    await pool.query(
        `DELETE FROM documents WHERE document_id=$1 AND user_id=$2`,
        [docId, userId]
    );

    return { success: true, document_id: docId };
}

/**
 * Delete multiple files
 */
async function deleteMultipleFiles(docIds, userId) {
    if (!docIds?.length) return { deletedCount: 0 };

    const results = [];
    for (const docId of docIds) {
        try {
            await deleteDocument(docId, userId);
            results.push({ document_id: docId, success: true });
        } catch (e) {
            results.push({ document_id: docId, success: false, error: e.message });
        }
    }

    const deletedIds = results.filter(r => r.success).map(r => r.document_id);
    if (deletedIds.length > 0){
        await chatService.removeDocumentFromAllSessions(deletedIds)
    }

    return {
        deletedCount: results.filter(r => r.success).length,
        results
    };
}

/**
 * Get storage path by document ID
 */
async function getStoragePathById(docId) {
    const res = await pool.query(
        `SELECT storage_path, document_name FROM documents WHERE document_id=$1`,
        [docId]
    );
    if (!res.rows.length) throw new Error("Document not found");
    return res.rows[0];
}

/**
 * Generate presigned URL for document access
 */
async function generatePresignedUrl(doc) {
    const key = typeof doc === 'object' ? doc.storage_path : doc;
    return getSignedUrl(
        publicS3Client,  // Use public client for presigned URLs
        new GetObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: key }),
        { expiresIn: 3600 }
    );
}

/**
 * Mengambil daftar semua dokumen milik user
 */
async function listUserDocuments(userId) {
    const res = await pool.query(
        `SELECT document_id, document_name, status, created_at, storage_path 
         FROM documents 
         WHERE user_id = $1 
         ORDER BY created_at DESC`,
        [userId]
    );
    return res.rows;
}

async function getDocumentNames(sourceIds) {
    // Pastikan sourceIds adalah array UUID murni, bukan array of objects
    const cleanIds = sourceIds.map(s => typeof s === 'object' ? s.document_id : s);
    
    const query = `
        SELECT document_id, document_name 
        FROM documents 
        WHERE document_id = ANY($1::uuid[])
    `;
    const res = await pool.query(query, [cleanIds]);
    return res.rows;
}


module.exports = {
    processUploadedFile,
    processMultipleFiles,
    deleteDocument,
    deleteMultipleFiles,
    getStoragePathById,
    generatePresignedUrl,
    listUserDocuments,
    runBulkIngest,
    getDocumentNames
};