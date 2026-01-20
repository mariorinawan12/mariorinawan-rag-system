// app/controllers/knowledge.controller.js

const knowledgeService = require('../services/knowledge.service');
const chatService = require('../services/chat.service');
const { checkAndIncrementWebSearch, getWebSearchQuota } = require('../middleware/quota.middleware');



// ============================================================================
// Streaming handler
// ============================================================================

async function handleGenerateStream(req, res) {
    const { prompt, session_id, document_ids = [], pipeline = 'rag' } = req.body;

    console.log(`[STREAM] Received prompt for Session ${session_id}`);
    console.log(`[STREAM] Document IDs: ${document_ids.length}`);
    console.log(`[STREAM] Pipeline: ${pipeline}`);


    if (!prompt) return res.status(400).json({ error: "Prompt harus disertakan." });
    if (!session_id) return res.status(400).json({ error: "Session ID harus disertakan." });

    // ============================================================
    // WEB SEARCH QUOTA CHECK (only for hybrid pipeline)
    // ============================================================
    if (pipeline === 'hybrid') {
        const userId = req.user?.user_id;
        
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Check and increment web search quota atomically
        const allowed = await checkAndIncrementWebSearch(userId);
        
        if (!allowed) {
            // Get current quota for error message
            const quota = await getWebSearchQuota(userId);
            const errorMsg = quota.max_web_searches_per_day === 0
                ? 'Web search access disabled for this account.'
                : `Daily web search limit reached (${quota.max_web_searches_per_day}/day). Please try again tomorrow.`;
            
            console.log(`Web search blocked for user ${userId}:`, errorMsg);
            
            // Return SSE error format
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            res.write(`data: ${JSON.stringify({ type: 'error', data: errorMsg })}\n\n`);
            return res.end();
        }
        
        console.log(`✅ Web search quota OK for user ${userId}`);
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    let fullAnswer = '';
    let sourcesWithNames = [];
    let sourcesReceived = false;
    let doneReceived = false;

    const trySave = async () => {
        if (sourcesReceived && doneReceived && fullAnswer) {
            console.log(`[SAVE] Both sources and done received, saving...`);
            console.log(`[SAVE] sources count: ${sourcesWithNames.length}`);

            try {
                const agentMessageId = await chatService.saveChatMessage(
                    session_id,
                    'agent',
                    fullAnswer,
                    sourcesWithNames
                );
                console.log(`[STREAM] Agent response saved, ID: ${agentMessageId}`);

                const messageCount = await chatService.countSessionMessages(session_id);
                if (messageCount === 2) {
                    const newSessionName = prompt.slice(0, 30) + (prompt.length > 30 ? '...' : '');
                    await chatService.updateSessionName(session_id, newSessionName);
                    console.log(`[STREAM] Session name updated to: ${newSessionName}`);
                }
            } catch (saveError) {
                console.error(`[STREAM] Failed to save:`, saveError.message);
            }
        }
    };

    try {
        console.log('CURRENT SERVER TIME:', new Date().toISOString());
        console.log('LOCAL TIME:', new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }));
        const userMessageId = await chatService.saveChatMessage(session_id, 'user', prompt, null);
        console.log(`[STREAM] User message saved`);

        res.write(`data: ${JSON.stringify({
            type: 'user_saved',
            message_id: userMessageId
        })}\n\n`);

        await knowledgeService.getResponseStream(
            prompt,
            document_ids,
            session_id,
            async (chunk) => {
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);

                if (chunk.type === 'token' && chunk.data) {
                    fullAnswer += chunk.data;
                }

                if (chunk.type === 'sources') {
                    sourcesWithNames = chunk.sourcesWithNames || chunk.data || [];
                    sourcesReceived = true;
                    console.log(`[STREAM] Sources received: ${sourcesWithNames.length}`);
                    await trySave();
                }

                if (chunk.type === 'done') {
                    doneReceived = true;
                    console.log(`[STREAM] Done received`);
                    await trySave();
                }
            },
            pipeline
        );

        res.end();

    } catch (error) {
        console.error('[STREAM ERROR]:', error.message);
        res.write(`data: ${JSON.stringify({ type: 'error', data: error.message })}\n\n`);
        res.end();
    }
}

module.exports = {
    handleGenerateStream
};