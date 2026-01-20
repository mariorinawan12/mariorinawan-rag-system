/**
 * Knowledge Service 
 */

const axios = require('axios');
const ingestService = require('./ingest.service');
const chatService = require('./chat.service');
const { Pool } = require('pg');
const dbConfig = require('../config/database.config');

const pool = new Pool(dbConfig);

// Python Engine Base URL
const PYTHON_BASE_URL = (process.env.PYTHON_ENGINE_URL || 'http://localhost:5000').replace(/\/$/, '');
const PYTHON_ASK_URL = `${PYTHON_BASE_URL}/ask`;
const PYTHON_STREAM_URL = `${PYTHON_BASE_URL}/ask/stream`;


// ============================================================================
// BUILD CONVERSATION HISTORY - FIXED: PREVENT CURRENT QUERY LEAK
// ============================================================================
async function buildConversationHistory(sessionId, currentQueryText = "", maxPairs = 2) {
  console.log(`   📨 [getSessionMessages] sessionId=${sessionId}, limit=${maxPairs * 2}`);
  
  const result = await chatService.getSessionMessages(sessionId, (maxPairs * 2) + 1);
  const messages = result?.messages || [];
  
  console.log(`   📨 [getSessionMessages] Got ${messages.length} messages raw`);
  
  if (messages.length === 0) {
    return [];
  }

  // --- FIX: Filter Current Query ---
  const lastMessage = messages[messages.length - 1];
  if (lastMessage) {
    const dbContent = (lastMessage.message_text || "").trim();
    const currentContent = (currentQueryText || "").trim();
    const isSenderUser = (lastMessage.sender_type || '').toLowerCase() === 'user';
    
    if (dbContent === currentContent || isSenderUser) {
      console.log(`   ✂️ [History] Removing last message (matches current query or is user)`);
      messages.pop();
    }
  }

  // Return as array of {role, content}
  const history = [];
  for (const msg of messages) {
    const sender = (msg.sender_type || '').toLowerCase();
    const role = sender === 'user' ? 'user' : 'assistant';
    history.push({
      role: role,
      content: msg.message_text
    });
  }

  // Limit to maxPairs
  const limitMessages = maxPairs * 2;
  if (history.length > limitMessages) {
    return history.slice(history.length - limitMessages);
  }
  
  return history;
}

// ============================================================================
// GET RESPONSE STREAM 
// ============================================================================
async function getResponseStream(userQuery, documentIds, sessionId, onChunk, pipelineMode = "rag") {
  const startTime = Date.now();
  
  console.log(`[STREAM] Pipeline: ${pipelineMode}, Docs: ${documentIds.length}`);

  // Step 1: Get conversation history
  const conversationHistory = await buildConversationHistory(sessionId, userQuery, 2);

  // Step 2: V2 Simplified request - Python handles everything
  const requestBody = {
    pipeline: pipelineMode,  // "rag" or "explore"
    query: userQuery,
    doc_ids: documentIds.length > 0 ? documentIds : [],
    conversation_history: conversationHistory
  };

  console.log(`\n${'='.repeat(60)}`);
  console.log(`[ASK STREAM] REQUEST (pipeline=${pipelineMode})`);
  console.log(`${'='.repeat(60)}`);
  console.log(JSON.stringify(requestBody, null, 2));
  console.log(`${'='.repeat(60)}\n`);

  // Step 3: Stream request to Python
  const response = await axios({
    method: 'post',
    url: PYTHON_STREAM_URL,
    data: requestBody,
    responseType: 'stream',
    timeout: 120000
  });

  // Step 4: Process stream
  return new Promise((resolve, reject) => {
    let buffer = '';
    let processing = false;
    const queue = [];

    const processQueue = async () => {
      if (processing) return;
      processing = true;

      while (queue.length > 0) {
        const line = queue.shift();
        if (!line.trim()) continue;

        try {
          const parsed = JSON.parse(line);

          // Enrich sources with document names
          if (parsed.type === 'sources' && parsed.data) {
            const sourcesWithNames = [];
            const docIds = [...new Set(parsed.data.map(s => s.doc_id).filter(Boolean))];
            let docNameMap = {};

            try {
              const names = await ingestService.getDocumentNames(docIds);
              docIds.forEach((id, idx) => {
                const nameData = names[idx];
                if (typeof nameData === 'object' && nameData !== null) {
                  docNameMap[id] = nameData.document_name || null;
                } else {
                  docNameMap[id] = nameData || null;
                }
              });
            } catch (e) {
              console.error('Failed to get doc names:', e);
            }

            for (const source of parsed.data) {
              sourcesWithNames.push({
                citation_number: source.citation_number,
                chunk_id: source.chunk_id,
                document_id: source.doc_id,
                document_name: docNameMap[source.doc_id] || source.title || null,
                bboxes: source.bboxes,
                score: source.score,
                section: source.section,
                text_preview: source.text_preview,
                is_image_doc: source.is_image_doc || false,
                // Web source fields
                is_web: source.is_web || false,
                url: source.url || null,
                title: source.title || null,
                content: source.content || null
              });
            }

            parsed.sourcesWithNames = sourcesWithNames;
            console.log('[STREAM] Sources:', sourcesWithNames.length, 'citations');
          }

          await onChunk(parsed);

        } catch (e) {
          console.error('[STREAM] Parse error:', e.message, 'Line:', line);
        }
      }

      processing = false;
    };

    response.data.on('data', (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop();
      queue.push(...lines);
      processQueue();
    });

    response.data.on('end', async () => {
      while (queue.length > 0 || processing) {
        await processQueue();
        if (processing) {
          await new Promise(r => setTimeout(r, 10));
        }
      }
      console.log(`[STREAM] Completed in ${Date.now() - startTime}ms`);
      resolve();
    });

    response.data.on('error', (err) => {
      console.error('[STREAM] Error:', err.message);
      reject(err);
    });
  });
}

// ============================================================================
// EXPORTS
// ============================================================================
module.exports = {
  getResponseStream,
  buildConversationHistory
};
