// services/explorer.api.js
import apiClient from "./api";

// ============ TAGS ============

export async function getTags() {
    try {
        const response = await apiClient.post('/explorer/tags/list');
        return response.data.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

export async function createTag(name, color) {
    try {
        const response = await apiClient.post('/explorer/tags/create', {
            name,
            color
        });
        return response.data.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

export async function deleteTag(tagId) {
    try {
        const response = await apiClient.post('/explorer/tags/delete', {
            tag_id: tagId
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

// ============ DOCUMENTS ============

export async function getDocuments(filters = {}) {
    try {
        const response = await apiClient.post('/explorer/documents/list', {
            parent_id: filters.parentId || null,
            tag_id: filters.tagId || null,
            is_favorite: filters.isFavorite || null,
            search: filters.search || null
        });
        
        // Return both documents and globalPendingCount
        return {
            documents: response.data.documents,
            globalPendingCount: response.data.globalPendingCount || 0
        };
        
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}
export async function createFolder(name, options = {}) {
    try {
        const response = await apiClient.post('/explorer/documents/create-folder', {
            name,
            parent_id: options.parentId || null,
            tag_ids: options.tagIds || [],
            is_favorite: options.isFavorite || false
        });
        return response.data.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

export async function updateDocument(documentId, updates) {
    try {
        const response = await apiClient.post('/explorer/documents/update', {
            document_id: documentId,
            is_favorite: updates.isFavorite,
            name: updates.name
        });
        return response.data.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

export async function deleteDocuments(documentIds) {
    try {
        const response = await apiClient.post('/explorer/documents/delete', {
            document_ids: documentIds
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

// ============ DOCUMENT TAGS ============

export async function addTagToDocument(documentId, tagId) {
    try {
        const response = await apiClient.post('/explorer/documents/tags/add', {
            document_id: documentId,
            tag_id: tagId
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

export async function removeTagFromDocument(documentId, tagId) {
    try {
        const response = await apiClient.post('/explorer/documents/tags/remove', {
            document_id: documentId,
            tag_id: tagId
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}