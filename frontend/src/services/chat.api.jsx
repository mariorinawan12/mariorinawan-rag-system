import apiClient from './api';

// Use environment variable or fallback to localhost for development
const API_BASE_URL = import.meta.env.VITE_API_URL ;

// Import store to get accessToken for streaming
import store from '../store';
import { logout } from '../store/slices/authSlice';

const getToken = () => {
    const state = store.getState();
    return state.auth.accessToken;
};

/**
 * Buat Sesi Chat Baru
 */
export async function createNewSession(sessionName) {
    try {
        const response = await apiClient.post(`/session/create`, {
            session_name: sessionName
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

/**
 * STREAMING CHAT (Simplified - No refresh token)
 */
export async function getAgentResponseStream(prompt, documentIds, sessionId, onChunk, pipelineMode = 'rag') {
    const token = getToken();
    
    if (!token) {
        throw new Error('No authentication token available. Please login.');
    }
    
    const response = await fetch(`${API_BASE_URL}/generate/stream`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'ngrok-skip-browser-warning': 'true',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            prompt: prompt,
            document_ids: documentIds,
            session_id: String(sessionId),
            pipeline: pipelineMode
        })
    });

    // Handle 401 - token expired, logout user
    if (response.status === 401) {
        store.dispatch(logout());
        throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
        const errorText = await response.text();
        console.error("Stream Error Body:", errorText); 
        throw new Error(`HTTP ${response.status}: ${errorText}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (!line.trim() || !line.startsWith('data: ')) continue;
                try {
                    const chunk = JSON.parse(line.slice(6)); 
                    onChunk(chunk);
                } catch (e) { console.error('SSE Parse error:', e); }
            }
        }
    } finally {
        reader.releaseLock();
    }
}

export async function getSessionsList() {
    const response = await apiClient.post(`/session/list`);
    return response.data.data;
}

export async function getSessionHistory(sessionId, limit = 20, offset = 0) {
    const response = await apiClient.post(`/session/history`, {
        session_id: String(sessionId),
        limit,
        offset
    });
    return {
        messages: response.data.data,
        hasMore: response.data.has_more,
        active_document_ids: response.data.active_document_ids || []
    };
}

export async function deleteSession(sessionId) {
    const response = await apiClient.post(`/session/delete`, {
        session_id: String(sessionId)
    });
    return response.data;
}

export async function updateSessionDocuments(sessionId, documentIds) {
    try {
        const response = await apiClient.post(`/session/update-documents`, {
            session_id: String(sessionId),
            active_document_ids: documentIds
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

export async function deleteMessage(sessionId, messageId) {
    try {
        const response = await apiClient.post('/session/delete-message', {
            session_id: String(sessionId),
            message_id: String(messageId)
        });
        return response.data;
    } catch (error) {
        throw new Error(error.response?.data?.error || error.message);
    }
}

