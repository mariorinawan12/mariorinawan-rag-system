"""
Reranking Service - Voyage AI
==============================

Backend: Voyage AI rerank-2 (fast, no cold boot)
- Simple API call
- No local model needed
- Fast and accurate

Why Voyage AI?
- No cold boot issue (unlike RunPod)
- Fast response time (~200-500ms)
- High accuracy
- Simple API

Public API:
- rerank(query, documents) -> List[float]
- rerank_async(query, documents) -> List[float]
"""
import logging
import asyncio
import aiohttp
from typing import List

from app.config import settings

logger = logging.getLogger(__name__)

# Voyage AI config
VOYAGE_API_KEY = settings.VOYAGE_API_KEY
VOYAGE_RERANK_URL = "https://api.voyageai.com/v1/rerank"
VOYAGE_MODEL = settings.VOYAGE_MODEL or "rerank-2"
MAX_RETRIES = 3
TIMEOUT_SECONDS = 60


async def _rerank_voyage(query: str, documents: List[str]) -> List[float]:
    """
    Rerank using Voyage AI API.
    
    FLOW:
    1. Check VOYAGE_API_KEY configured
    2. Prepare request:
       - Endpoint: https://api.voyageai.com/v1/rerank
       - Headers: Authorization Bearer
       - Payload:
         * model: rerank-2
         * query: search query
         * documents: list of texts to rerank
         * top_k: return all (len(documents))
         * truncation: true (auto-truncate long docs)
    3. POST request to Voyage
    4. Handle retries (max 3 attempts):
       - 401: Invalid API key (fail immediately)
       - 429: Rate limit (retry with exponential backoff)
       - Other errors: Retry with backoff
    5. Parse response:
       - Extract "data" array with results
       - Each result has: index, relevance_score
       - Map scores back to original document order
    6. Return list of scores (same order as input)
    
    Args:
        query: Search query
        documents: List of documents to rerank
    
    Returns:
        List of relevance scores (0.0-1.0, same order as input documents)
    """
    # if not VOYAGE_API_KEY:
    #     raise ValueError("VOYAGE_API_KEY not configured")
    # 
    # headers = {"Authorization": f"Bearer {VOYAGE_API_KEY}", "Content-Type": "application/json"}
    # payload = {
    #     "model": VOYAGE_MODEL,
    #     "query": query,
    #     "documents": documents,
    #     "top_k": len(documents),
    #     "truncation": True
    # }
    # 
    # retry_delay = 1
    # for attempt in range(MAX_RETRIES):
    #     async with aiohttp.ClientSession() as session:
    #         async with session.post(VOYAGE_RERANK_URL, headers=headers, json=payload, timeout=...) as response:
    #             if response.status == 401:
    #                 raise ValueError("Invalid VOYAGE_API_KEY")
    #             if response.status == 429:
    #                 # Rate limit - retry with backoff
    #                 await asyncio.sleep(retry_delay)
    #                 retry_delay *= 2
    #                 continue
    #             if response.status != 200:
    #                 # Other error - retry
    #                 await asyncio.sleep(retry_delay)
    #                 retry_delay *= 2
    #                 continue
    #             
    #             # Parse response
    #             data = await response.json()
    #             results = data.get("data", [])
    #             
    #             # Map scores to original order
    #             scores = [0.0] * len(documents)
    #             for result in results:
    #                 idx = result.get("index")
    #                 score = result.get("relevance_score")
    #                 scores[idx] = score
    #             
    #             return scores
    pass


def _run_async(coro):
    """
    Run async coroutine in sync context.
    
    Handles:
    - Existing event loop (use nest_asyncio)
    - No event loop (create new one)
    """
    # try:
    #     loop = asyncio.get_event_loop()
    #     if loop.is_running():
    #         import nest_asyncio
    #         nest_asyncio.apply()
    #         return loop.run_until_complete(coro)
    #     return loop.run_until_complete(coro)
    # except RuntimeError:
    #     return asyncio.run(coro)
    pass


# ============================================================================
# PUBLIC API
# ============================================================================

async def rerank(query: str, documents: List[str]) -> List[float]:
    """
    Rerank documents using Voyage AI.
    
    FLOW:
    1. Return empty if no query or documents
    2. Call _rerank_voyage(query, documents)
    3. Return scores
    
    Args:
        query: Search query
        documents: List of documents to rerank
    
    Returns:
        List of relevance scores (0.0-1.0)
    """
    if not query or not documents:
        return []
    
    return await _rerank_voyage(query, documents)


def get_rerank_backend() -> str:
    """
    Get current rerank backend.
    
    Returns:
        "voyage"
    """
    return "voyage"
