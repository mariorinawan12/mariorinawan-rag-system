const chatService = require('../services/chat.service');


async function createChatSession(req, res) {
    const { session_name } = req.body;
    const { user_id } = req.user;
    if (!session_name) {
        return res.status(400).json({ 
            success: false, 
            error: 'session_name is required.' 
        });
    }
    try {
        const session_id = await chatService.createChatSession(session_name, user_id);
        res.status(201).json({ success: true, session_id });
    } catch (error) {
        console.error('Error in Chat Controller (create session):', error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Gagal membuat sesi chat. Cek log server.' 
        });
    }
}

async function getSessions(req, res) {
    const { user_id } = req.user;
    try {
        const data = await chatService.getSessions(user_id); 
        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error('Error in Chat Controller (get sessions):', error.message);
        res.status(500).json({
            success: false,
            error: 'Error retrieving sessions'
        });
    }
}

async function getSessionMessages(req, res) {
    const { session_id, limit = 50, offset = 0 } = req.body;
    
    if (!session_id) {
        return res.status(400).json({ 
            success: false, 
            error: 'session_id is required.' 
        });
    }
    
    try {
        const result = await chatService.getSessionMessages(
            session_id, 
            parseInt(limit), 
            parseInt(offset)
        );
        
        res.status(200).json({ 
            success: true, 
            data: result.messages,
            total: result.total,
            has_more: result.has_more,
            active_document_ids: result.active_document_ids
        });
    } catch (error) {
        console.error('Error in Chat Controller (get messages):', error.message);
        res.status(500).json({
            success: false,
            error: 'Gagal mendapatkan pesan chat. Cek log server.'
        });
    }
}

async function deleteSession(req, res) {
    const { session_id } = req.body;
    if (!session_id) {
        return res.status(400).json({
            success: false,
            error: 'session_id is required.'
        });
    }
    try {
        await chatService.deleteSession(session_id);
        res.status(200).json({ success: true, message: 'Chat session deleted successfully.' });
    } catch (error) {
        console.error('Error in Chat Controller (delete session):', error.message);
        res.status(500).json({
            success: false,
            error: 'Gagal menghapus sesi chat. Cek log server.'
        });
    }
}

async function getChunkTexts(req, res) {
    const { chunk_ids } = req.body;
    
    if (!chunk_ids || !Array.isArray(chunk_ids) || chunk_ids.length === 0) {
        return res.status(400).json({ 
            success: false, 
            error: 'chunk_ids array is required.' 
        });
    }
    
    try {
        const result = await chatService.getChunkTexts(chunk_ids);
        res.status(200).json(result);
    } catch (error) {
        console.error('Error in Chat Controller (get chunk texts):', error.message);
        res.status(500).json({
            success: false,
            error: 'Gagal mendapatkan chunk texts.'
        });
    }
}

async function getChunkHighlights(req, res) {
    const { chunk_ids } = req.body;
    
    if (!chunk_ids || !Array.isArray(chunk_ids) || chunk_ids.length === 0) {
        return res.status(400).json({ 
            success: false, 
            error: 'chunk_ids array is required.' 
        });
    }
    
    try {
        const result = await chatService.getChunkHighlights(chunk_ids);
        res.status(200).json(result);
    } catch (error) {
        console.error('Error in Chat Controller (get chunk highlights):', error.message);
        res.status(500).json({
            success: false,
            error: 'Gagal mendapatkan chunk highlights.'
        });
    }
}

async function updateSessionDocuments(req, res) {
    const { session_id, active_document_ids } = req.body;
    const { user_id } = req.user;

    if (!session_id) {
        return res.status(400).json({ 
            success: false, 
            error: 'session_id is required.' 
        });
    }

    if (!Array.isArray(active_document_ids)) {
        return res.status(400).json({ 
            success: false, 
            error: 'active_document_ids must be an array.' 
        });
    }

    try {
        await chatService.updateSessionDocuments(session_id, active_document_ids, user_id);
        res.status(200).json({ 
            success: true, 
            message: 'Active documents updated successfully.',
            active_document_ids 
        });
    } catch (error) {
        console.error('Error in Chat Controller (update session documents):', error.message);
        res.status(500).json({ 
            success: false, 
            error: 'Gagal mengupdate active documents. Cek log server.' 
        });
    }
}

async function deleteMessage(req, res) {
    const { session_id, message_id } = req.body;
    const { user_id } = req.user;
    
    try {
        const count = await chatService.deleteMessage(session_id, message_id, user_id);
        res.json({ success: true, deleted_count: count });
    } catch (error) {
        console.error('Delete message error:', error.message);
        res.status(500).json({ success: false, error: error.message });
    }
}

module.exports = {
    createChatSession,
    getSessions,
    getSessionMessages,
    deleteSession,
    getChunkTexts,
    getChunkHighlights,
    updateSessionDocuments,
    deleteMessage
};
