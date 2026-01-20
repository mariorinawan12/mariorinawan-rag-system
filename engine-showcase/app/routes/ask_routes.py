"""
Ask Routes - Query Processing API Endpoints
============================================

1 MAIN ENDPOINT:
POST /ask/stream - Unified streaming query endpoint

2 PIPELINE MODES:
- "rag": Strict RAG (documents only)
- "hybrid": Documents + Web Search combined

FLOW:
1. Node.js sends query + doc_ids + conversation_history
2. Python routes to appropriate pipeline
3. Returns streaming response (SSE)
"""
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import List, Optional, Literal

router = APIRouter(prefix="/ask", tags=["Ask"])


# ============================================================================
# MODELS
# ============================================================================

class ConversationMessage(BaseModel):
    """Single message in conversation history."""
    role: Literal["user", "assistant"]
    content: str


class AskRequest(BaseModel):
    """
    Unified request for /ask/stream endpoint.
    
    SIMPLIFIED 1-HIT ARCHITECTURE:
    - Node.js sends single request with all context
    - Python handles all logic internally
    - No more separate /query/process endpoint needed
    """
    # Pipeline mode
    pipeline: Literal["rag", "hybrid"] = "rag"
    
    # User's question
    query: str
    
    # Documents to search (optional)
    doc_ids: Optional[List[str]] = None
    
    # Conversation history (optional)
    conversation_history: Optional[List[ConversationMessage]] = None
    
    def has_docs(self) -> bool:
        """Check if documents are available."""
        return bool(self.doc_ids and len(self.doc_ids) > 0)
    
    def has_history(self) -> bool:
        """Check if conversation history exists."""
        return bool(self.conversation_history and len(self.conversation_history) > 0)
    
    def compute_answer_source(self) -> str:
        """
        Compute answer_source for RAG pipeline routing.
        
        LOGIC:
        - doc_ids + history → "both" (retrieve from docs + use history context)
        - doc_ids only → "document" (retrieve from docs only)
        - history only → "history" (answer from conversation)
        - neither → "chat" (pure LLM knowledge)
        """
        has_docs = self.has_docs()
        has_history = self.has_history()
        
        if has_docs and has_history:
            return "both"
        elif has_docs:
            return "document"
        elif has_history:
            return "history"
        else:
            return "chat"


# ============================================================================
# ENDPOINT
# ============================================================================

@router.post("/stream")
async def ask_stream(request: AskRequest):
    """
    Unified streaming query endpoint (STREAMING ONLY).
    
    PIPELINE MODES:
    
    1. RAG (default)
       - Documents only, no web search
       - Deterministic routing based on answer_source
       - 4 cases handled internally:
         a. doc_ids + history → Retrieve from docs + use history context
         b. doc_ids only → Retrieve from docs only
         c. history only → Answer from conversation
         d. neither → Pure LLM knowledge
    
    2. HYBRID - Documents + Web Search
       - Retrieves from documents first
       - Falls back to web search if no results
       - Combines both sources in generation
       - Uses Serper API + Jina Reader
    
    REQUEST BODY:
        {
            "pipeline": "rag" | "hybrid",
            "query": "What is the main finding?",
            "doc_ids": ["uuid-1", "uuid-2"],  // optional
            "conversation_history": [  // optional
                {"role": "user", "content": "Previous question"},
                {"role": "assistant", "content": "Previous answer"}
            ]
        }
    
    RESPONSE (SSE Stream):
        data: {"type": "status", "content": "Retrieving documents..."}
        data: {"type": "chunk", "content": "The main"}
        data: {"type": "chunk", "content": " finding"}
        data: {"type": "chunk", "content": " is..."}
        data: {"type": "sources", "content": {"chunk_ids": ["uuid-1", "uuid-2"]}}
        data: {"type": "done"}
    
    USAGE EXAMPLES:
    
    1. Document Query (with docs):
       {
           "pipeline": "rag",
           "query": "What is the methodology?",
           "doc_ids": ["uuid-1", "uuid-2"]
       }
       → Retrieves from documents → Generates answer
    
    2. Follow-up Question (with history):
       {
           "pipeline": "rag",
           "query": "Can you explain more?",
           "doc_ids": ["uuid-1"],
           "conversation_history": [
               {"role": "user", "content": "What is the methodology?"},
               {"role": "assistant", "content": "The methodology is..."}
           ]
       }
       → Retrieves with context-aware query → Generates with history
    
    3. Conversation-only (no docs):
       {
           "pipeline": "rag",
           "query": "What did you just say?",
           "conversation_history": [...]
       }
       → Answers from conversation history only
    
    4. Pure LLM (no docs, no history):
       {
           "pipeline": "rag",
           "query": "What is machine learning?"
       }
       → Pure LLM knowledge (no retrieval)
    
    5. Hybrid (docs + web):
       {
           "pipeline": "hybrid",
           "query": "Latest research on transformers",
           "doc_ids": ["uuid-1"]
       }
       → Retrieves from docs → Falls back to web if needed
    """
    from app.controllers.ask_controller import process_request
    
    # PSEUDOCODE:
    
    # 1. Route to appropriate pipeline
    #    if request.pipeline == "hybrid":
    #        from app.pipelines.hybrid_pipeline import run_hybrid_pipeline_stream
    #        generator = run_hybrid_pipeline_stream(request)
    #    else:  # rag (default)
    #        from app.pipelines.rag_pipeline import run_rag_pipeline_stream
    #        generator = run_rag_pipeline_stream(request)
    
    # 2. Return streaming response
    #    return StreamingResponse(
    #        generator,
    #        media_type="application/x-ndjson",
    #        headers={
    #            "Cache-Control": "no-cache",
    #            "Connection": "keep-alive",
    #            "X-Accel-Buffering": "no"
    #        }
    #    )
    
    pass
