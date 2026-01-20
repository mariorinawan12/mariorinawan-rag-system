// controllers/knowledge.controller.js
const knowledgeService = require('../services/explorer.service');


async function listTags(req, res) {
    const { user_id } = req.user;

    try {
        const tags = await knowledgeService.listTags(user_id);
        res.json({ success: true, data: tags });
    } catch (error) {
        console.error('Error listing tags:', error.message);
        res.status(500).json({ success: false, error: 'Failed to list tags' });
    }
}

async function createTag(req, res) {
    const { name, color } = req.body;
    const { user_id } = req.user;

    if (!name) {
        return res.status(400).json({ success: false, error: 'Tag name is required' });
    }

    try {
        const tag = await knowledgeService.createTag(user_id, name, color);
        res.status(201).json({ success: true, data: tag });
    } catch (error) {
        console.error('Error creating tag:', error.message);
        res.status(500).json({ success: false, error: 'Failed to create tag' });
    }
}

async function deleteTag(req, res) {
    const { tag_id } = req.body;
    const { user_id } = req.user;

    if (!tag_id) {
        return res.status(400).json({ success: false, error: 'tag_id is required' });
    }

    try {
        const deleted = await knowledgeService.deleteTag(tag_id, user_id);
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Tag not found' });
        }
        res.json({ success: true, message: 'Tag deleted' });
    } catch (error) {
        console.error('Error deleting tag:', error.message);
        res.status(500).json({ success: false, error: 'Failed to delete tag' });
    }
}

const listDocuments = async (req, res) => {
    try {
        const { user_id } = req.user;
        const { parent_id, tag_id, is_favorite, search } = req.body;
        
        const result = await knowledgeService.listDocuments(user_id, {
            parent_id, tag_id, is_favorite, search
        });
        
        res.json({
            success: true,
            documents: result.documents,
            globalPendingCount: result.globalPendingCount
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

async function createFolder(req, res) {
    const { name, parent_id, tag_ids, is_favorite } = req.body;
    const { user_id } = req.user;

    if (!name) {
        return res.status(400).json({ success: false, error: 'Folder name is required' });
    }

    try {
        const folder = await knowledgeService.createFolder(user_id, {
            name,
            parent_id: parent_id || null,
            tag_ids: tag_ids || [],
            is_favorite: is_favorite || false
        });
        res.status(201).json({ success: true, data: folder });
    } catch (error) {
        console.error('Error creating folder:', error.message);
        res.status(500).json({ success: false, error: 'Failed to create folder' });
    }
}

async function updateDocument(req, res) {
    const { document_id, is_favorite, name } = req.body;
    const { user_id } = req.user;

    if (!document_id) {
        return res.status(400).json({ success: false, error: 'document_id is required' });
    }

    try {
        const updated = await knowledgeService.updateDocument(document_id, user_id, {
            is_favorite,
            name
        });
        
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Document not found' });
        }
        
        res.json({ success: true, data: updated });
    } catch (error) {
        console.error('Error updating document:', error.message);
        res.status(500).json({ success: false, error: 'Failed to update document' });
    }
}

async function deleteDocuments(req, res) {
    const { document_ids } = req.body;
    const { user_id } = req.user;

    if (!document_ids || !Array.isArray(document_ids) || document_ids.length === 0) {
        return res.status(400).json({ success: false, error: 'document_ids array is required' });
    }

    try {
        const result = await knowledgeService.deleteDocuments(document_ids, user_id);
        res.json({ 
            success: true, 
            message: `${result.deletedCount} document(s) deleted`,
            data: result.deletedIds
        });
    } catch (error) {
        console.error('Error deleting documents:', error.message);
        res.status(500).json({ success: false, error: 'Failed to delete documents' });
    }
}

async function addTagToDocument(req, res) {
    const { document_id, tag_id } = req.body;
    const { user_id } = req.user;

    if (!document_id || !tag_id) {
        return res.status(400).json({ success: false, error: 'document_id and tag_id are required' });
    }

    try {
        await knowledgeService.addTagToDocument(document_id, tag_id, user_id);
        res.json({ success: true, message: 'Tag added to document' });
    } catch (error) {
        console.error('Error adding tag:', error.message);
        res.status(500).json({ success: false, error: 'Failed to add tag' });
    }
}

async function removeTagFromDocument(req, res) {
    const { document_id, tag_id } = req.body;
    const { user_id } = req.user;

    if (!document_id || !tag_id) {
        return res.status(400).json({ success: false, error: 'document_id and tag_id are required' });
    }

    try {
        await knowledgeService.removeTagFromDocument(document_id, tag_id, user_id);
        res.json({ success: true, message: 'Tag removed from document' });
    } catch (error) {
        console.error('Error removing tag:', error.message);
        res.status(500).json({ success: false, error: 'Failed to remove tag' });
    }
}

module.exports = {
    listTags,
    createTag,
    deleteTag,
    listDocuments,
    createFolder,
    updateDocument,
    deleteDocuments,
    addTagToDocument,
    removeTagFromDocument
};