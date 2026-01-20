"""
Fast Embedding Service - Fast Mode Pipeline
============================================

Fast embedding for instant upload (PyMuPDF + simple chunks).

TWO PROVIDERS:
1. OpenAI: text-embedding-3-small (512 dim)
   - Cost: ~$0.02 per 1M tokens
   - Fast: ~100 chunks in 2-3 seconds

2. Voyage AI: voyage-3-lite (512 dim)
   - Cost: FREE up to 200M tokens!
   - Fast: ~100 chunks in 2-3 seconds

Set FAST_EMBEDDING_PROVIDER in .env:
- "openai" (default) → Uses GPT_API_KEY
- "voyage" → Uses VOYAGE_API_KEY

Both providers use 512 dimensions (configurable via FAST_EMBEDDING_DIM).
"""
import logging
import asyncio
from typing import List, Dict, Any
import httpx

from app.config import settings

logger = logging.getLogger(__name__)

# Fast embedding dimension (512 for efficiency)
FAST_EMBEDDING_DIM = getattr(settings, 'FAST_EMBEDDING_DIM', 512)

# Provider routing
FAST_EMBEDDING_PROVIDER = getattr(settings, 'FAST_EMBEDDING_PROVIDER', 'openai').lower()


# =============================================================================
# OPENAI IMPLEMENTATION
# =============================================================================

async def _embed_texts_openai(texts: List[str], is_query: bool = False) -> List[List[float]]:
    """
    Embed texts using OpenAI API.
    
    FLOW:
    1. Check GPT_API_KEY configured
    2. Split texts into batches (100 per batch)
    3. For each batch:
       - Clean empty texts (replace with ".")
       - POST to https://api.openai.com/v1/embeddings
       - Model: text-embedding-3-small
       - Dimensions: 512 (truncated for efficiency)
    4. Collect all embeddings
    5. Return list of vectors
    
    Args:
        texts: List of texts to embed
        is_query: Not used (OpenAI doesn't distinguish)
    
    Returns:
        List of 512-dim embedding vectors
    """
    # api_key = settings.GPT_API_KEY
    # batch_size = 100
    # all_embeddings = []
    # 
    # async with httpx.AsyncClient(timeout=60.0) as client:
    #     for i in range(0, len(texts), batch_size):
    #         batch = texts[i:i + batch_size]
    #         batch = [t.strip() if t.strip() else "." for t in batch]
    #         
    #         response = await client.post(
    #             "https://api.openai.com/v1/embeddings",
    #             headers={"Authorization": f"Bearer {api_key}"},
    #             json={"model": "text-embedding-3-small", "input": batch, "dimensions": FAST_EMBEDDING_DIM}
    #         )
    #         data = response.json()
    #         embeddings = [item["embedding"] for item in sorted(data["data"], key=lambda x: x["index"])]
    #         all_embeddings.extend(embeddings)
    # 
    # return all_embeddings
    pass


# =============================================================================
# VOYAGE AI IMPLEMENTATION
# =============================================================================

async def _embed_texts_voyage(texts: List[str], is_query: bool = False) -> List[List[float]]:
    """
    Embed texts using Voyage AI API.
    
    FLOW:
    1. Check VOYAGE_API_KEY configured
    2. Split texts into batches (128 per batch - Voyage supports larger batches)
    3. For each batch:
       - Clean empty texts (replace with ".")
       - Determine input_type: "query" for queries, "document" for chunks
       - POST to https://api.voyageai.com/v1/embeddings
       - Model: voyage-3-lite (512 dim, fast)
    4. Collect all embeddings
    5. Return list of vectors
    
    Args:
        texts: List of texts to embed
        is_query: If True, use input_type="query"; else "document"
    
    Returns:
        List of 512-dim embedding vectors
    
    Voyage AI advantages:
    - 200M FREE tokens!
    - Supports input_type for better query vs document distinction
    - Larger batch size (128 vs 100)
    """
    # api_key = settings.VOYAGE_API_KEY
    # model = settings.VOYAGE_FAST_MODEL  # voyage-3-lite
    # batch_size = 128
    # all_embeddings = []
    # input_type = "query" if is_query else "document"
    # 
    # async with httpx.AsyncClient(timeout=60.0) as client:
    #     for i in range(0, len(texts), batch_size):
    #         batch = texts[i:i + batch_size]
    #         batch = [t.strip() if t.strip() else "." for t in batch]
    #         
    #         response = await client.post(
    #             "https://api.voyageai.com/v1/embeddings",
    #             headers={"Authorization": f"Bearer {api_key}"},
    #             json={"model": model, "input": batch, "input_type": input_type}
    #         )
    #         data = response.json()
    #         embeddings = [item["embedding"] for item in data["data"]]
    #         all_embeddings.extend(embeddings)
    # 
    # return all_embeddings
    pass


# =============================================================================
# PUBLIC API - ROUTES TO PROVIDER
# =============================================================================

async def embed_texts_fast(texts: List[str], is_query: bool = False) -> List[List[float]]:
    """
    Embed texts using configured fast embedding provider.
    
    FLOW:
    1. Return empty if no texts
    2. Check FAST_EMBEDDING_PROVIDER
    3. If provider == "voyage":
       - Call _embed_texts_voyage(texts, is_query)
       - Log success
    4. Else (openai):
       - Call _embed_texts_openai(texts, is_query)
       - Log success
    5. Return embeddings
    
    Args:
        texts: List of text strings
        is_query: True for search queries, False for documents
    
    Returns:
        List of 512-dim embedding vectors
    """
    # Step 1: Empty check
    if not texts:
        return []
    
    # Step 2: Check provider
    if FAST_EMBEDDING_PROVIDER == "voyage":
        # Step 3: Voyage path
        embeddings = await _embed_texts_voyage(texts, is_query=is_query)
        logger.info(f"Voyage fast embedding: {len(texts)} texts embedded")
    else:
        # Step 4: OpenAI path
        embeddings = await _embed_texts_openai(texts, is_query=is_query)
        logger.info(f"OpenAI fast embedding: {len(texts)} texts embedded ({FAST_EMBEDDING_DIM}d)")
    
    return embeddings


async def embed_query_fast(query: str) -> List[float]:
    """
    Embed a single query for fast retrieval.
    
    FLOW:
    1. Call embed_texts_fast([query], is_query=True)
    2. Return first embedding
    
    Uses same model/dimension as chunk embedding for consistency.
    """
    embeddings = await embed_texts_fast([query], is_query=True)
    return embeddings[0] if embeddings else [0.0] * FAST_EMBEDDING_DIM


async def embed_chunks_fast(chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Embed chunks and add vectors to them.
    
    FLOW:
    1. Return empty if no chunks
    2. Extract raw_text from each chunk
    3. Call embed_texts_fast(texts, is_query=False)
    4. Add raw_vector to each chunk
    5. Return chunks with vectors
    
    Args:
        chunks: List of chunk dicts with 'raw_text'
    
    Returns:
        Same chunks with 'raw_vector' added
    """
    if not chunks:
        return chunks
    
    # Step 2: Extract texts
    texts = [c.get("raw_text", "") for c in chunks]
    
    # Step 3: Embed
    vectors = await embed_texts_fast(texts, is_query=False)
    
    # Step 4: Add vectors to chunks
    for chunk, vector in zip(chunks, vectors):
        chunk["raw_vector"] = vector
    
    return chunks


def embed_texts_fast_sync(texts: List[str]) -> List[List[float]]:
    """
    Sync wrapper for embed_texts_fast.
    
    FLOW:
    1. Run embed_texts_fast in asyncio.run()
    2. Return embeddings
    """
    return asyncio.run(embed_texts_fast(texts))


def embed_chunks_fast_sync(chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Sync wrapper for embed_chunks_fast.
    
    FLOW:
    1. Run embed_chunks_fast in asyncio.run()
    2. Return chunks with vectors
    """
    return asyncio.run(embed_chunks_fast(chunks))
