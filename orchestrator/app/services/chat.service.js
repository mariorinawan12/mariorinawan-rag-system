const {Pool} = require('pg');
const dbConfig = require('../config/database.config');
const axios = require('axios');
const PYTHON_ENGINE_URL = process.env.PYTHON_ENGINE_URL;

const pool = new Pool(dbConfig);

async function createChatSession(session_name, user_id) {
    
    if (!session_name) {
        throw new Error("session_name is required to create a chat session.");
    }
    const query = `
        INSERT INTO chat_sessions(session_name, user_id)
        VALUES ($1, $2)
        RETURNING session_id;
    `;
    try {
        const result = await pool.query(query, [session_name, user_id]);
        console.log(`Session created with ID: ${result.rows[0].session_id} for User ID: ${user_id}`);
        return result.rows[0].session_id;
    }
    catch (error) {
        console.error('Error creating chat session:', error.message);
        throw error;
    }
}

async function saveChatMessage(session_id, sender, message, sources = null) { 
    const timestamp = new Date().toISOString();
    console.log('SAVING WITH TIMESTAMP:', timestamp);
    const sourceData = sources ? JSON.stringify(sources) : null;
  
    
    const query = `
        INSERT INTO chat_messages(session_id, sender, message_text, sources, timestamp)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING message_id;
    `;
    
    try {
        const result = await pool.query(query, [session_id, sender, message, sourceData, timestamp]);
        console.log('DB INSERT RESULT:', result.rows);
        const messageId = result.rows[0].message_id;
        const time = result.rows[0].timestamp;
        console.log(`Message saved for Session ID: ${session_id}, Message ID: ${messageId}`);
        return messageId;  // ← RETURN message_id
    } catch (error) {
        console.error('Error saving chat message:', error.message);
        throw error;
    }
}

async function getSessions(user_id) {
    const query = `
        SELECT
            session_id,
            session_name,
            created_at
        FROM
            chat_sessions
        WHERE user_id = $1
        ORDER BY created_at DESC;
    `;

    try {
        const result = await pool.query(query, [user_id]);
        return result.rows;
    } catch (error) {
        console.error('Error fetching chat sessions:', error.message);
        throw error;
    }
}

async function getSessionMessages(session_id, limit = 50, offset = 0) {
    const query = `
        SELECT
            message_id,
            sender,
            message_text,
            sources,
            timestamp
        FROM
            chat_messages
        WHERE
            session_id = $1
        ORDER BY timestamp DESC
        LIMIT $2 OFFSET $3;
    `;
    
    const countQuery = `
        SELECT COUNT(*) as total
        FROM chat_messages
        WHERE session_id = $1;
    `;
    
    // Get session info including active_document_ids
    const sessionQuery = `
        SELECT active_document_ids
        FROM chat_sessions
        WHERE session_id = $1;
    `;
    
    try {
        const [messagesResult, countResult, sessionResult] = await Promise.all([
            pool.query(query, [session_id, limit, offset]),
            pool.query(countQuery, [session_id]),
            pool.query(sessionQuery, [session_id])
        ]);
        
        const messages = messagesResult.rows.reverse();
        const total = parseInt(countResult.rows[0].total);
        
        // Parse active_document_ids - JSONB returns as array already
        let activeDocumentIds = [];
        if (sessionResult.rows[0]?.active_document_ids) {
            const rawValue = sessionResult.rows[0].active_document_ids;
            
            // JSONB column returns as parsed array, not string
            if (Array.isArray(rawValue)) {
                activeDocumentIds = rawValue;
            } else if (typeof rawValue === 'string') {
                // Fallback for TEXT columns
                try {
                    activeDocumentIds = JSON.parse(rawValue);
                } catch (e) {
                    console.error('❌ Error parsing active_document_ids:', e.message);
                    activeDocumentIds = [];
                }
            } else {
                console.warn('⚠️ Unexpected type for active_document_ids:', typeof rawValue);
                activeDocumentIds = [];
            }
        }
        
        return {
            messages,
            total,
            has_more: offset + messages.length < total,
            active_document_ids: activeDocumentIds
        };
    } catch (error) {
        console.error('Error fetching chat messages:', error.message);
        throw error;
    }
}

async function countSessionMessages(session_id) {
    const query = `
        SELECT COUNT(*) AS message_count
        FROM chat_messages
        WHERE session_id = $1;
    `;
    try {
        const result = await pool.query(query, [session_id]);
        return parseInt(result.rows[0].message_count, 10);
    } catch (error) {
        console.error('Error counting chat messages:', error.message);
        throw error;
    }
}

async function updateSessionName(session_id, new_name) {
    const query = `
        UPDATE chat_sessions
        SET session_name = $1
        WHERE session_id = $2;
    `;
    try {
        await pool.query(query, [new_name, session_id]);
        console.log(`Session ID: ${session_id} renamed to ${new_name}`);
    } catch (error) {
        console.error('Error updating session name:', error.message);
        throw error;
    }
}

async function deleteSession(session_id) {
    const query = `
        DELETE FROM chat_sessions
        WHERE session_id = $1;
    `;
    try {
        await pool.query(query, [session_id]);
        console.log(`Session ID: ${session_id} deleted successfully.`);
    } catch (error) {
        console.error('Error deleting chat session:', error.message);
        throw error;
    }
}

async function getChunkTexts(chunkIds) {
    try {
        const response = await axios.post(`${PYTHON_ENGINE_URL}/ingest/chunks/texts`, {
            chunk_ids: chunkIds
        });
        return response.data;
    } catch (error) {
        console.error('Error getting chunk texts:', error.message);
        throw error;
    }
}

async function getChunkHighlights(chunk_ids) {
    try {
        const response = await fetch(`${PYTHON_ENGINE_URL}/ingest/chunks/highlights`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ chunk_ids })
        });

        if (!response.ok) {
            throw new Error(`Python RAG error: ${response.status}`);
        }

        const result = await response.json();
        console.log(`📍 Fetched ${result.stats?.total_highlights || 0} highlights for ${chunk_ids.length} chunks`);
        return result;

    } catch (error) {
        console.error('❌ getChunkHighlights failed:', error.message);
        return {
            success: false,
            data: [],
            stats: {},
            error: error.message
        };
    }
}

async function updateSessionDocuments(session_id, active_document_ids, user_id) {
    const query = `
        UPDATE chat_sessions
        SET active_document_ids = $1::jsonb
        WHERE session_id = $2 AND user_id = $3
        RETURNING session_id, active_document_ids;
    `;

    try {
        // For JSONB, we need to stringify then cast to jsonb
        const result = await pool.query(query, [
            JSON.stringify(active_document_ids),  // Stringify for JSONB
            session_id,
            user_id
        ]);

        if (result.rowCount === 0) {
            throw new Error('Session not found or unauthorized.');
        }

        console.log(`Session ${session_id} updated with ${active_document_ids.length} active documents`);
        return result.rows[0];
    } catch (error) {
        console.error('Error updating session documents:', error.message);
        throw error;
    }
}

async function removeDocumentFromAllSessions(documentIds) {
    const query = `
        UPDATE chat_sessions
        SET active_document_ids = (
            SELECT COALESCE(jsonb_agg(elem), '[]'::jsonb)
            FROM jsonb_array_elements(active_document_ids) elem
            WHERE NOT elem #>> '{}' = ANY($1::text[])
        )
        WHERE active_document_ids ?| $1::text[];
    `;
    try{
        const result = await pool.query(query, [documentIds]);
        console.log(`Cleaned orphaned refs from ${result.rowCount} sessions`)
        return result.rowCount;
    } catch (error) {
        console.error("Error cleaning orphaned document refs:", error.message)
    }
}

async function deleteMessage(sessionId, messageId, userId) {
    // 1. Get message & validate it's a USER message
    const msg = await pool.query(
        `SELECT message_id, timestamp, sender FROM chat_messages 
         WHERE session_id = $1 AND message_id = $2`,
        [sessionId, messageId]
    );
    
    if (msg.rows.length === 0) throw new Error('Message not found');
    if (msg.rows[0].sender !== 'user') throw new Error('Can only delete user messages');
    
    const { timestamp } = msg.rows[0];
    let idsToDelete = [messageId];
    
    // 2. Check if next message is AI/Agent response
    const next = await pool.query(
        `SELECT message_id, sender FROM chat_messages 
         WHERE session_id = $1 AND timestamp > $2
         ORDER BY timestamp ASC LIMIT 1`,
        [sessionId, timestamp]
    );
    
    // 3. If next exists and is NOT user, include it
    if (next.rows.length > 0 && next.rows[0].sender !== 'user') {
        idsToDelete.push(next.rows[0].message_id);
    }
    
    // 4. Delete
    const result = await pool.query(
        `DELETE FROM chat_messages WHERE message_id = ANY($1::uuid[])`,
        [idsToDelete]
    );
    
    return result.rowCount;
}

module.exports = {
    createChatSession,
    saveChatMessage,
    getSessions,
    getSessionMessages,
    countSessionMessages,
    updateSessionName,
    deleteSession,
    getChunkTexts,
    getChunkHighlights,
    updateSessionDocuments,
    removeDocumentFromAllSessions,
    deleteMessage
};