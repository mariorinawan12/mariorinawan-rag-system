"""
Ask Controller - Query Pipeline Orchestrator
=============================================

Main entry point for query processing. Routes to appropriate pipeline.

ARCHITECTURE:
- 2 pipelines: RAG (documents only) and Hybrid (documents + web search)
- Both handle all cases internally (with/without doc_ids, with/without history)

FLOW:
1. process_request() - Main entry point
   ├─ pipeline="rag" → run_rag_pipeline() (default)
   └─ pipeline="hybrid" → run_hybrid_pipeline()

2. RAG Pipeline (Strict RAG)
   ├─ Documents only, no web search
   ├─ With doc_ids → Full retrieval + generation
   ├─ Without doc_ids + with history → Answer from conversation
   └─ Without doc_ids + without history → Pure LLM knowledge

3. Hybrid Pipeline (Documents + Web Search)
   ├─ Retrieves from documents and websearch
   ├─ Combines both sources in generation
   └─ Uses Serper API + Jina Reader

KEY FEATURES:
- Unified 1-Hit Architecture (no separate endpoints)
- Pipeline parameter controls behavior
- Both pipelines handle all cases internally
- Streaming responses (SSE)
"""
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)


async def process_request(request) -> Dict[str, Any]:
    """
    Route request to appropriate pipeline.
    
    FLOW:
    1. Check pipeline parameter
    2. Route to RAG or Hybrid pipeline
    3. Return streaming response
    
    Args:
        request: {
            "pipeline": "rag" | "hybrid",
            "query": str,
            "doc_ids": List[str] (optional),
            "conversation_history": List[Dict] (optional),
            ...
        }
    
    Returns:
        Streaming response (SSE)
    """
    from app.pipelines import run_rag_pipeline, run_hybrid_pipeline
    
    pipeline = request.pipeline
    
    logger.info(f"Processing request (pipeline={pipeline})")
    
    # FLOW: Route to appropriate pipeline
    if pipeline == "hybrid":
        # PSEUDOCODE:
        # 1. Call run_hybrid_pipeline(request)
        # 2. Return streaming response
        return await run_hybrid_pipeline(request)
    
    # Default: RAG pipeline
    # PSEUDOCODE:
    # 1. Call run_rag_pipeline(request)
    # 2. Return streaming response
    return await run_rag_pipeline(request)
