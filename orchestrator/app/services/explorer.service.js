// services/knowledge.service.js
const { Pool } = require('pg');
const dbConfig = require('../config/database.config');
const ingestService = require('./ingest.service')

const pool = new Pool(dbConfig);

// ============ TAGS ============

async function listTags(user_id) {
    const query = `
        SELECT 
            t.tag_id,
            t.name,
            t.color,
            t.created_at,
            COUNT(dt.document_id) AS item_count
        FROM tags t
        LEFT JOIN document_tags dt ON t.tag_id = dt.tag_id
        WHERE t.user_id = $1
        GROUP BY t.tag_id, t.name, t.color, t.created_at
        ORDER BY t.created_at ASC;
    `;

    try {
        const res = await pool.query(query, [user_id]);
        return res.rows;
    } catch (error) {
        console.error('Error listing tags:', error.message);
        throw error;
    }
}

async function createTag(user_id, name, color = '#007aff') {
    const query = `
        INSERT INTO tags (user_id, name, color)
        VALUES ($1, $2, $3)
        RETURNING tag_id, name, color, created_at;
    `;

    try {
        const res = await pool.query(query, [user_id, name, color]);
        return res.rows[0];
    } catch (error) {
        console.error('Error creating tag:', error.message);
        throw error;
    }
}

async function deleteTag(tag_id, user_id) {
    const query = `
        DELETE FROM tags
        WHERE tag_id = $1 AND user_id = $2
        RETURNING tag_id;
    `;

    try {
        const res = await pool.query(query, [tag_id, user_id]);
        return res.rowCount > 0;
    } catch (error) {
        console.error('Error deleting tag:', error.message);
        throw error;
    }
}

// ============ DOCUMENTS ============

async function listDocuments(user_id, filters = {}) {
    const { parent_id, tag_id, is_favorite, search } = filters;
    
    let query = `
        SELECT 
            d.document_id,
            d.document_name,
            d.type,
            d.parent_id,
            d.storage_path,
            d.file_size,
            d.status,
            d.chunks_count,
            d.is_favorite,
            d.created_at,
            COALESCE(
                json_agg(dt.tag_id) FILTER (WHERE dt.tag_id IS NOT NULL), 
                '[]'
            ) AS tags,
            CASE 
                WHEN d.type = 'folder' THEN (
                    SELECT COUNT(*) FROM documents 
                    WHERE parent_id = d.document_id
                )
                ELSE 0
            END AS children_count
        FROM documents d
        LEFT JOIN document_tags dt ON d.document_id = dt.document_id
        WHERE d.user_id = $1
    `;

    const params = [user_id];
    let paramIndex = 2;

    // Filter by parent_id (folder navigation)
    if (parent_id === null || parent_id === undefined) {
        // If not filtering by tag or favorites, show root level
        if (!tag_id && !is_favorite) {
            query += ` AND d.parent_id IS NULL`;
        }
    } else {
        query += ` AND d.parent_id = $${paramIndex}`;
        params.push(parent_id);
        paramIndex++;
    }

    // Filter by tag
    if (tag_id) {
        query += ` AND d.document_id IN (
            SELECT document_id FROM document_tags WHERE tag_id = $${paramIndex}
        )`;
        params.push(tag_id);
        paramIndex++;
    }

    // Filter by favorites
    if (is_favorite === true) {
        query += ` AND d.is_favorite = true`;
    }

    // Search
    if (search) {
        query += ` AND d.document_name ILIKE $${paramIndex}`;
        params.push(`%${search}%`);
        paramIndex++;
    }

    query += `
        GROUP BY d.document_id
        ORDER BY 
            CASE WHEN d.type = 'folder' THEN 0 ELSE 1 END,
            d.document_name ASC;
    `;

    try {
        // Get filtered documents
        const res = await pool.query(query, params);
        
        // NEW: Get global pending count (ALL pending files, regardless of filter)
        const pendingRes = await pool.query(
            `SELECT COUNT(*)::int as count 
             FROM documents 
             WHERE user_id = $1 AND type = 'file' AND status = 'parsed'`,
            [user_id]
        );
        
        // NEW: Return both documents and global pending count
        return {
            documents: res.rows,
            globalPendingCount: pendingRes.rows[0].count
        };
        
    } catch (error) {
        console.error('Error listing documents:', error.message);
        throw error;
    }
}

async function createFolder(user_id, data) {
    const { name, parent_id, tag_ids, is_favorite } = data;

    const query = `
        INSERT INTO documents (user_id, document_name, type, parent_id, is_favorite)
        VALUES ($1, $2, 'folder', $3, $4)
        RETURNING document_id, document_name, type, parent_id, is_favorite, created_at;
    `;

    try {
        const res = await pool.query(query, [user_id, name, parent_id, is_favorite]);
        const folder = res.rows[0];

        if (tag_ids && tag_ids.length > 0) {
            for (const tag_id of tag_ids) {
                await addTagToDocument(folder.document_id, tag_id, user_id);
            }
        }

        return folder;
    } catch (error) {
        console.error('Error creating folder:', error.message);
        throw error;
    }
}

async function updateDocument(document_id, user_id, updates) {
    const { is_favorite, name } = updates;
    
    const setClauses = [];
    const params = [document_id, user_id];
    let paramIndex = 3;

    if (is_favorite !== undefined) {
        setClauses.push(`is_favorite = $${paramIndex}`);
        params.push(is_favorite);
        paramIndex++;
    }

    if (name !== undefined) {
        setClauses.push(`document_name = $${paramIndex}`);
        params.push(name);
        paramIndex++;
    }

    if (setClauses.length === 0) {
        return null;
    }

    const query = `
        UPDATE documents
        SET ${setClauses.join(', ')}
        WHERE document_id = $1 AND user_id = $2
        RETURNING document_id, document_name, is_favorite;
    `;

    try {
        const res = await pool.query(query, params);
        return res.rows[0] || null;
    } catch (error) {
        console.error('Error updating document:', error.message);
        throw error;
    }
}

async function deleteDocuments(document_ids, user_id) {
    try {
        const result = await ingestService.deleteMultipleFiles(document_ids, user_id);
        
        return {
            deletedCount: result.deletedCount,
            deletedIds: result.results
                .filter(r => r.success)
                .map(r => r.document_id)
        };
    } catch (error) {
        console.error('Error in deleteDocuments:', error.message);
        throw error;
    }
}

// ============ DOCUMENT TAGS ============

async function addTagToDocument(document_id, tag_id, user_id) {
    const verifyQuery = `
        SELECT 1 FROM documents d
        JOIN tags t ON t.tag_id = $2
        WHERE d.document_id = $1 AND d.user_id = $3 AND t.user_id = $3;
    `;

    const insertQuery = `
        INSERT INTO document_tags (document_id, tag_id)
        VALUES ($1, $2)
        ON CONFLICT (document_id, tag_id) DO NOTHING;
    `;

    try {
        const verify = await pool.query(verifyQuery, [document_id, tag_id, user_id]);
        if (verify.rowCount === 0) {
            throw new Error('Document or tag not found');
        }

        await pool.query(insertQuery, [document_id, tag_id]);
        return true;
    } catch (error) {
        console.error('Error adding tag to document:', error.message);
        throw error;
    }
}

async function removeTagFromDocument(document_id, tag_id, user_id) {
    const query = `
        DELETE FROM document_tags
        WHERE document_id = $1 
          AND tag_id = $2
          AND document_id IN (SELECT document_id FROM documents WHERE user_id = $3);
    `;

    try {
        await pool.query(query, [document_id, tag_id, user_id]);
        return true;
    } catch (error) {
        console.error('Error removing tag from document:', error.message);
        throw error;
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