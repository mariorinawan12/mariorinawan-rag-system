"""
Embedding Service - Quality Mode (BGE-M3 / Jina AI) (SHOWCASE)
===============================================================

This service handles embeddings for QUALITY pipeline (Docling + late chunking).

ARCHITECTURE - TWO PROVIDERS:

1. BGE (default): BGE-M3 model (1024 dim)
   ├─ Query Embedding: Local ONNX (fast CPU inference, int8 quantized)
   └─ Late Chunking: RunPod serverless (span-based pooling on GPU)

2. Jina AI: Jina embeddings API (1024 dim)
   ├─ Query Embedding: Jina API (task=retrieval.query)
   └─ Late Chunking: Jina API (task=retrieval.passage)

PROVIDER SELECTION:
Set EMBEDDING_PROVIDER in .env:
- "bge" (default) → BGE-M3 flow
- "jina" → Jina AI flow


Note: Fast mode uses separate service (fast_embedding_service.py)
"""
import logging
import asyncio
from typing import List, Dict, Any
from concurrent.futures import ThreadPoolExecutor

from app.config import settings

logger = logging.getLogger(__name__)

_executor = ThreadPoolExecutor(max_workers=2)


# ============================================================================
# 1. BGE PROVIDER - Local ONNX + RunPod
# ============================================================================

async def _bge_embed_query(texts: List[str]) -> List[List[float]]:
    """
    BGE: Embed queries using local ONNX model (int8 quantized, CPU optimized).
    
    FLOW:
    1. Load ONNX session and tokenizer (lazy load, auto-download if needed)
    2. Tokenize texts:
       - Padding: True
       - Truncation: True
       - Max length: 512
       - Return tensors: numpy
    3. Run ONNX inference on CPU:
       - Input: input_ids, attention_mask, token_type_ids (if needed)
       - Output: token embeddings (batch, seq_len, 1024) or pooled (batch, 1024)
    4. Apply mean pooling if needed:
       - If shape is (batch, seq_len, 1024): pool with attention mask
       - If shape is (batch, 1, 1024): squeeze
       - If shape is (batch, 1024): already pooled
    5. Normalize embeddings (L2 norm)
    6. Return list of vectors
    
    Used for: Query embedding in BGE mode (fast CPU inference)
    
    PSEUDOCODE:
    
    # Load ONNX model (auto-download from HuggingFace if not exists)
    session, tokenizer = _get_onnx_model()
    
    # Tokenize
    encoded = tokenizer(texts, padding=True, truncation=True, max_length=512, return_tensors="np")
    
    # Run ONNX inference
    onnx_inputs = {
        "input_ids": encoded["input_ids"].astype(np.int64),
        "attention_mask": encoded["attention_mask"].astype(np.int64)
    }
    outputs = session.run(None, onnx_inputs)
    embeddings = outputs[0]  # First output
    
    # Handle different output shapes
    if len(embeddings.shape) == 3:
        # Token-level embeddings, apply mean pooling
        attention_mask_expanded = np.expand_dims(onnx_inputs["attention_mask"], -1)
        masked_embeddings = embeddings * attention_mask_expanded
        sum_embeddings = np.sum(masked_embeddings, axis=1)
        sum_mask = np.sum(attention_mask_expanded, axis=1)
        embeddings = sum_embeddings / np.maximum(sum_mask, 1e-9)
    
    # Normalize
    norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
    embeddings = embeddings / np.maximum(norms, 1e-12)
    
    return embeddings.tolist()
    """
    # PSEUDOCODE: Implementation above
    pass


async def _bge_embed_documents(texts: List[str]) -> List[List[float]]:
    """
    BGE: Embed documents (section contexts) via RunPod INGEST endpoint.
    
    PURPOSE: Standard document embedding for section titles.
    Example: "3.2 Methodology", "4. Limitations", "5.1 Results"
    
    USE CASE: Cross-language section matching
    - "limitasi" (Indonesian) → matches "Limitations" (English)
    - Stored in section_vector column
    
    FLOW:
    1. Send texts to RunPod INGEST endpoint (action: embed_batch)
    2. RunPod worker:
       - Loads BGE-M3 model on GPU
       - Encodes all texts in batch (standard pooling)
       - Normalizes embeddings
    3. Receive list of vectors (1024 dim each)
    4. Return embeddings
    
    DISTINCTION:
    - This function: Standard document embedding (section contexts)
    - Late chunking: Handled by quality_late_embedding_service.py (span pooling)
    
    Used for: Section context embedding in BGE mode (GPU batch processing)
    
    PSEUDOCODE:
    
    from app.clients.runpod_client import runpod_ingest_client
    return await runpod_ingest_client.embed_batch(texts, is_query=False)
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# 2. JINA PROVIDER - Jina AI API
# ============================================================================

async def _jina_embed_query(texts: List[str]) -> List[List[float]]:
    """
    Jina: Embed queries using Jina AI API.
    
    FLOW:
    1. Check JINA_API_KEY configured
    2. Prepare payload:
       - model: jina-embeddings-v3
       - task: retrieval.query
       - dimensions: 1024
       - input: texts
    3. POST to https://api.jina.ai/v1/embeddings
       - Headers: Authorization Bearer
       - Timeout: 60 seconds
    4. Parse response:
       - Extract embeddings from data array
       - Each item has "embedding" field
    5. Handle errors:
       - 429: Rate limit (log warning)
       - Other: Raise exception
    6. Return list of vectors
    
    Used for: Query embedding in Jina mode
    
    PSEUDOCODE:
    
    import aiohttp
    
    if not settings.JINA_API_KEY:
        raise ValueError("JINA_API_KEY not configured")
    
    url = "https://api.jina.ai/v1/embeddings"
    headers = {
        "Authorization": f"Bearer {settings.JINA_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": settings.JINA_MODEL,  # jina-embeddings-v3
        "task": "retrieval.query",
        "dimensions": settings.JINA_DIMENSION,  # 1024
        "input": texts
    }
    
    async with aiohttp.ClientSession() as session:
        async with session.post(url, headers=headers, json=payload, timeout=60) as response:
            if response.status == 429:
                logger.warning("Jina rate limit hit")
            response.raise_for_status()
            
            data = await response.json()
            embeddings = [item["embedding"] for item in data["data"]]
            
            logger.info(f"Jina embed query: {len(texts)} texts")
            return embeddings
    """
    # PSEUDOCODE: Implementation above
    pass


async def _jina_embed_documents(texts: List[str]) -> List[List[float]]:
    """
    Jina: Embed documents (section contexts) using Jina AI API.
    
    PURPOSE: Embed section titles for cross-language section matching.
    Example: "limitasi" (Indonesian) → matches "Limitations" (English)
    
    FLOW:
    1. Check JINA_API_KEY configured
    2. Prepare payload:
       - model: jina-embeddings-v3
       - task: retrieval.passage
       - dimensions: 1024
       - input: texts
    3. POST to https://api.jina.ai/v1/embeddings
       - Headers: Authorization Bearer
       - Timeout: 60 seconds
    4. Parse response:
       - Extract embeddings from data array
       - Each item has "embedding" field
    5. Handle errors:
       - 429: Rate limit (log warning)
       - Other: Raise exception
    6. Return list of vectors
    
    Used for: Section context embedding in Jina mode (stored in section_vector column)
    
    PSEUDOCODE:
    
    import aiohttp
    
    if not settings.JINA_API_KEY:
        raise ValueError("JINA_API_KEY not configured")
    
    url = "https://api.jina.ai/v1/embeddings"
    headers = {
        "Authorization": f"Bearer {settings.JINA_API_KEY}",
        "Content-Type": "application/json"
    }
    
    payload = {
        "model": settings.JINA_MODEL,  # jina-embeddings-v3
        "task": "retrieval.passage",
        "dimensions": settings.JINA_DIMENSION,  # 1024
        "input": texts
    }
    
    async with aiohttp.ClientSession() as session:
        async with session.post(url, headers=headers, json=payload, timeout=60) as response:
            if response.status == 429:
                logger.warning("Jina rate limit hit")
            response.raise_for_status()
            
            data = await response.json()
            embeddings = [item["embedding"] for item in data["data"]]
            
            logger.info(f"Jina embed documents: {len(texts)} texts")
            return embeddings
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# PUBLIC API - Standard Embedding (Query + Document)
# ============================================================================

async def embed_query(query: str) -> List[float]:
    """
    Embed a search query.
    
    PROVIDER ROUTING:
    - Jina: _jina_embed_query()
    - BGE: _bge_embed_query()
    
    Returns:
        Single embedding vector (1024 dim)
    
    PSEUDOCODE:
    
    if settings.EMBEDDING_PROVIDER.lower() == "jina":
        result = await _jina_embed_query([query])
        return result[0] if result else []
    
    # BGE path (async wrapper for sync ONNX)
    loop = asyncio.get_event_loop()
    result = await loop.run_in_executor(_executor, lambda: asyncio.run(_bge_embed_query([query])))
    return result[0] if result else []
    """
    # PSEUDOCODE: Implementation above
    pass


async def embed_texts(texts: List[str], is_query: bool = False) -> List[List[float]]:
    """
    Embed list of texts (for indexing/ingest).
    
    USE CASES:
    1. Query embedding (is_query=True): For search queries
    2. Section context embedding (is_query=False): For section titles
       Example: ["3.2 Methodology", "4. Limitations", "5.1 Results"]
       Purpose: Cross-language section matching
    
    PROVIDER ROUTING:
    - Jina: _jina_embed_query() or _jina_embed_documents()
    - BGE: _bge_embed_query() or _bge_embed_documents()
    
    Args:
        texts: List of texts to embed
        is_query: If True, use query embedding; else use document embedding
    
    Returns:
        List of embedding vectors (1024 dim each)
    
    PSEUDOCODE:
    
    if not texts:
        return []
    
    if settings.EMBEDDING_PROVIDER.lower() == "jina":
        # Jina path
        if is_query:
            return await _jina_embed_query(texts)
        else:
            return await _jina_embed_documents(texts)
    
    # BGE path
    if is_query:
        # Query: local ONNX (async wrapper for sync code)
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(_executor, lambda: asyncio.run(_bge_embed_query(texts)))
    else:
        # Documents: RunPod GPU
        return await _bge_embed_documents(texts)
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# UTILITY
# ============================================================================

def get_embedding_backend() -> str:
    """
    Get current embedding provider.
    
    Returns:
        "jina" or "bge"
    """
    return "jina" if settings.EMBEDDING_PROVIDER.lower() == "jina" else "bge"


