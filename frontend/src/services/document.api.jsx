import apiClient from "./api";

/**
 * 1. GET ALL DOCUMENTS
 * Tetap sama, pastikan backend mengembalikan kolom 'status' 
 * (parsed / processing / completed) untuk kontrol UI
 */
export async function getDocuments() {
    try {
        const response = await apiClient.post(`/knowledge/list`, {}); 
        if (!response.data || !response.data.success) {
            return response.data.data || response.data; 
        }
        return response.data.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || "Gagal mengambil daftar dokumen.");
    }
}

/**
 * 2. UPLOAD FILES (Updated with Context Support)
 * @param {Array} files - File list dari input
 * @param {Object} options - { withIngest, parentId, tagIds, isFavorite, pipeline, isImage }
 */
export async function uploadFiles(files, options = {}) {
    const { 
        withIngest = false, 
        parentId = null, 
        tagIds = [], 
        isFavorite = false,
        pipeline = 'quality',
        isImage = false  // NEW: for standalone images (screenshots)
    } = options;

    const formData = new FormData();
    for (const file of files) {
        formData.append('documentFiles', file);
    }
    
    // Existing flag
    formData.append('with_ingest', withIngest);
    formData.append('pipeline', pipeline);
    formData.append('is_image', isImage);  // NEW: image flag
    
    // NEW: Context fields
    if (parentId) formData.append('parent_id', parentId);
    if (tagIds.length > 0) formData.append('tag_ids', JSON.stringify(tagIds));
    formData.append('is_favorite', isFavorite);

    try {
        const response = await apiClient.post(`/knowledge/upload`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        if (!response.data?.success) {
            throw new Error(response.data.error || "Upload file gagal.");
        }
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

/**
 * 3. RUN BULK INGEST (NEW!)
 * Digunakan untuk dokumen yang sudah terupload (status: parsed)
 * @param {Array} documentIds - Array UUID dokumen
 */
export async function runBulkIngest(documentIds) {
    try {
        // Endpoint baru di Node.js yang nembak Python /run-ingest
        const response = await apiClient.post(`/knowledge/run-ingest`, {
            document_ids: documentIds
        });
        
        if (!response.data?.success) {
            throw new Error(response.data.error || "Gagal menjalankan ingestion.");
        }
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

/**
 * 4. GET VIEW URL & DELETE MULTIPLE
 * Tetap sama seperti sebelumnya
 */
export async function getPresignedUrl(docId) {
    try {
        const response = await apiClient.post(`/get-presigned-url`, {
            document_id: String(docId)
        });
        if (!response.data?.success || !response.data?.url) {
            throw new Error(response.data.error || "Gagal mendapatkan URL dokumen.");
        }
        window.open(response.data.url, '_blank');
        return response.data.url;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

export async function deleteMultipleFiles(documentIds) {
    try {
        const response = await apiClient.post(`/knowledge/delete`, {
            document_ids: documentIds
        });
        if (!response.data?.success) {
            throw new Error(response.data.error || "Gagal menghapus dokumen.");
        }
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}