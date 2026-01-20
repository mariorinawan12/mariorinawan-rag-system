"""
Late Embedding Service - Span-Based Pooling via RunPod (SHOWCASE)
===================================================================

Late Chunking: Embed paragraph first, then split into sentence vectors.
Each sentence vector "inherits" context from the full paragraph via attention.

ARCHITECTURE:
Pipeline → Quality Late Embedding Service → RunPod Client → RunPod INGEST Worker

SOLUTION: Span-Based Pooling with Offset Mapping (GPU-accelerated)
- Tokenize paragraph ONCE with return_offsets_mapping=True
- Map sentence character positions to token indices
- Pool only the tokens that belong to each sentence
- NO tokenization mismatch, NO information bleeding!

TWO PROVIDERS:
1. BGE (default): Span-based pooling via RunPod INGEST Worker
   - Server-side pooling on GPU (fast, accurate)
   - Handles tokenization, offset mapping, and pooling on worker
   - Model: BAAI/bge-m3 (1024 dimensions)

2. Jina AI: Context-aware sentence embedding
   - Each sentence embedded with section context prepended
   - Simpler than span pooling but still effective
   - API-based (no GPU needed)

Set EMBEDDING_PROVIDER in .env:
- "bge" (default) → Span-based pooling via RunPod
- "jina" → Context-aware embedding via Jina API

This is a SHOWCASE version - implementation replaced with FLOW descriptions.
"""
import logging
from typing import List, Dict, Tuple, Any
import asyncio

from app.config import settings

logger = logging.getLogger(__name__)


# ============================================================================
# HELPER: FIND SENTENCE POSITIONS IN PARAGRAPH
# ============================================================================

def _find_sentence_char_spans(paragraph_text: str, sentence_texts: List[str]) -> List[Tuple[int, int]]:
    """
    Find character start/end positions of each sentence in the paragraph.
    
    FLOW:
    1. For each sentence:
       - Search for exact match in paragraph
       - If not found, try stripped version
       - If not found, try normalized whitespace (fuzzy)
       - Track cursor to handle duplicate sentences
    2. Sort results by position (handle out-of-order DB results)
    3. Return list of (char_start, char_end) tuples
    
    Handles:
    - Duplicate sentences (occurrence tracking)
    - Whitespace mismatches (normalized fuzzy search)
    - Out-of-order sentences (sorts by position)
    
    Returns:
        List of (char_start, char_end) tuples, ordered by position in paragraph
    """
    # Implementation: Search each sentence in paragraph, handle duplicates, normalize whitespace
    # Track cursor for each unique sentence to handle duplicates
    # Sort by position before returning
    pass


def _map_char_spans_to_token_spans(
    char_spans: List[Tuple[int, int]],
    token_offsets: List[Tuple[int, int]]
) -> List[Tuple[int, int]]:
    """
    Map character spans to token spans using offset mapping.
    
    FLOW:
    1. For each sentence char span:
       - Find first token that overlaps with char_start
       - Find last token that overlaps with char_end
       - Return (token_start, token_end) exclusive
    2. Handle special tokens (skip tokens with (0,0) offset)
    3. Handle zero-width spans (return (0,0))
    
    Args:
        char_spans: List of (char_start, char_end) for each sentence
        token_offsets: List of (char_start, char_end) for each token
    
    Returns:
        List of (token_start, token_end) for each sentence
    """
    # Implementation: For each char span, find overlapping tokens
    # Skip special tokens, handle edge cases
    pass


# ============================================================================
# BGE IMPLEMENTATION - RUNPOD (server-side pooling)
# ============================================================================

async def _late_chunk_runpod(
    paragraph_text: str,
    sentence_texts: List[str],
    prefix_len: int = 0
) -> List[List[float]]:
    """
    Late chunk using RunPod INGEST worker - server-side pooling.
    
    FLOW:
    1. Import runpod_ingest_client
    2. Call runpod_ingest_client.late_chunk() with:
       - paragraph_text: Full paragraph (may include section prefix)
       - sentence_texts: List of sentence texts
       - prefix_len: Length of section prefix (for offset adjustment)
    3. RunPod INGEST worker processes:
       a. Tokenizes paragraph with offset_mapping
       b. Finds sentence positions in paragraph (char spans)
       c. Maps char spans to token spans
       d. Pools tokens for each sentence (mean pooling)
       e. Normalizes vectors
    4. Return list of sentence vectors
    
    Args:
        paragraph_text: Full paragraph (may include prefix)
        sentence_texts: Original sentence texts (without prefix)
        prefix_len: Length of prefix added to paragraph
    
    Returns:
        List of vectors (one per sentence, 1024 dim)
    
    All processing happens on RunPod worker (GPU) for speed.
    
    PSEUDOCODE:
    
    from app.clients.runpod_client import runpod_ingest_client
    
    vectors = await runpod_ingest_client.late_chunk(
        paragraph_text=paragraph_text,
        sentence_texts=sentence_texts,
        prefix_len=prefix_len
    )
    
    return vectors
    """
    pass


# ============================================================================
# JINA AI IMPLEMENTATION
# ============================================================================

async def _late_chunk_jina(
    paragraph_text: str,
    sentence_texts: List[str],
    section_context: str = None
) -> List[List[float]]:
    """
    Late chunk using Jina AI API.
    
    FLOW:
    1. Check JINA_API_KEY configured
    2. Build context-aware inputs:
       - If section_context provided: prepend to each sentence
       - Format: "{section_context}: {sentence}"
    3. POST to https://api.jina.ai/v1/embeddings
       - Model: jina-embeddings-v3
       - Task: retrieval.passage
       - Dimensions: 1024
       - Input: list of context-aware sentences
    4. Parse response and extract embeddings
    5. Return list of sentence vectors
    
    NOTE: Jina doesn't support true span-based pooling like BGE.
    Instead, we embed each sentence with paragraph context prepended.
    This gives sentences "awareness" of surrounding context.
    
    Args:
        paragraph_text: Full paragraph text (for context, not used directly)
        sentence_texts: List of sentence texts to embed
        section_context: Optional section title prefix
    
    Returns:
        List of vectors (one per sentence, 1024 dim)
    """
    # import aiohttp
    # url = "https://api.jina.ai/v1/embeddings"
    # headers = {"Authorization": f"Bearer {settings.JINA_API_KEY}"}
    # 
    # Build inputs with context
    # inputs = []
    # for sent in sentence_texts:
    #     if section_context:
    #         inputs.append(f"{section_context}: {sent}")
    #     else:
    #         inputs.append(sent)
    # 
    # payload = {"model": settings.JINA_MODEL, "task": "retrieval.passage", "dimensions": settings.JINA_DIMENSION, "input": inputs}
    # 
    # async with aiohttp.ClientSession() as session:
    #     async with session.post(url, headers=headers, json=payload) as response:
    #         data = await response.json()
    #         embeddings = [item["embedding"] for item in data["data"]]
    #         return embeddings
    pass


# ============================================================================
# PUBLIC API - MAIN ENTRY POINT
# ============================================================================

def late_chunk_paragraph(
    paragraph_text: str,
    sentence_texts: List[str],
    section_context: str = None
) -> List[List[float]]:
    """
    Late chunk: embed paragraph → split into sentence vectors.
    
    FLOW:
    1. Return empty if no texts
    2. Check EMBEDDING_PROVIDER setting
    3. IF provider == "jina":
       - Call _late_chunk_jina (context-aware sentence embedding)
       - Return sentence vectors
    4. ELSE (BGE mode - default):
       - Add section_context as prefix if provided
       - Call _late_chunk_runpod (server-side pooling on GPU)
       - Return sentence vectors
    
    Routes to Jina or BGE based on EMBEDDING_PROVIDER:
    - BGE: Span-based pooling via RunPod INGEST Worker (true late chunking)
    - Jina: Context-aware sentence embedding (simpler but effective)
    
    Args:
        paragraph_text: Full paragraph text
        sentence_texts: List of actual sentence texts
        section_context: Optional section title/breadcrumb to prefix
    
    Returns:
        List of vectors (one per sentence, 1024 dim)
    
    PSEUDOCODE:
    
    # Step 1: Empty check
    if not paragraph_text or not sentence_texts:
        return []
    
    # Step 2: Check provider
    if settings.EMBEDDING_PROVIDER.lower() == "jina":
        # Step 3: Jina path (API-based)
        return asyncio.run(_late_chunk_jina(paragraph_text, sentence_texts, section_context))
    
    # Step 4: BGE path (RunPod GPU worker)
    # Add section context prefix
    prefix = ""
    if section_context and section_context.strip():
        prefix = f"{section_context}: "
        prefixed_paragraph = prefix + paragraph_text
    else:
        prefixed_paragraph = paragraph_text
    
    # Call RunPod INGEST worker for server-side pooling
    return asyncio.run(_late_chunk_runpod(
        paragraph_text=prefixed_paragraph,
        sentence_texts=sentence_texts,
        prefix_len=len(prefix)
    ))
    """
    pass


def late_chunk_paragraphs_batch(
    paragraphs: List[Dict]
) -> Dict[str, List[List[float]]]:
    """
    Batch late chunk multiple paragraphs.
    
    FLOW:
    1. Check EMBEDDING_PROVIDER
    2. If provider == "jina":
       - Build batch payload with section_context for each paragraph
       - Call _late_chunk_batch_jina (parallel processing with semaphore)
       - Map results back to paragraph IDs
    3. Else (BGE mode):
       - Build batch payload
       - Call _late_chunk_batch_runpod (all in one request)
       - Split into smaller batches if needed (50 paragraphs per batch)
    4. Handle vector re-ordering (sorted → original order)
    5. Return dict mapping paragraph_id → list of sentence vectors
    
    For BGE: sends all paragraphs to RunPod in batches (fast!)
    For Jina: parallel requests with semaphore control
    
    CRITICAL: Vectors are returned in SORTED order (by position in paragraph).
    This function re-maps vectors back to ORIGINAL sentence order!
    
    Args:
        paragraphs: List of {
            "chunk_id": str,
            "raw_text": str,
            "section_context": str,
            "sentences": List[Dict]
        }
    
    Returns:
        Dict mapping chunk_id → list of sentence vectors
    """
    # Check provider
    if settings.EMBEDDING_PROVIDER.lower() == "jina":
        # Jina batch with parallel processing
        return asyncio.run(_late_chunk_batch_jina(paragraphs))
    
    # BGE: RunPod batch
    return asyncio.run(_late_chunk_batch_runpod(paragraphs))


async def _late_chunk_batch_runpod(paragraphs: List[Dict]) -> Dict[str, List[List[float]]]:
    """
    Batch late chunk via RunPod - splits into smaller batches.
    
    FLOW:
    1. Build batch payload (paragraph_text, sentence_texts, section_context)
    2. Split into batches of 50 paragraphs (avoid 1MB response limit)
    3. For each batch:
       - Send to RunPod INGEST endpoint
       - Collect results
    4. Map results back to paragraph IDs
    5. Handle vector re-ordering (sorted → original)
    6. Return dict
    
    RunPod has ~1MB response limit. Large batches can exceed this.
    Solution: Split into chunks of 50 paragraphs.
    """
    # from app.clients.runpod_client import runpod_ingest_client
    # BATCH_SIZE = 50
    # Build payload, split into batches
    # For each batch: await runpod_ingest_client.late_chunk_batch(chunk)
    # Map results back to para_ids
    # Handle vector re-ordering
    pass


async def _late_chunk_batch_jina(paragraphs: List[Dict]) -> Dict[str, List[List[float]]]:
    """
    Batch late chunk via Jina AI - parallel processing with semaphore.
    
    FLOW:
    1. Create semaphore (max 4 concurrent requests)
    2. For each paragraph:
       - Build context-aware inputs (section_context + sentences)
       - Create async task with semaphore control
    3. Execute all tasks in parallel (with semaphore limiting concurrency)
    4. Handle retries (max 3 attempts, 2s delay)
    5. Map results back to paragraph IDs
    6. Return dict
    
    Max 4 concurrent requests to avoid rate limit.
    """
    # import aiohttp
    # MAX_CONCURRENT = 4
    # semaphore = asyncio.Semaphore(MAX_CONCURRENT)
    # 
    # async def process_paragraph(session, para, index):
    #     async with semaphore:
    #         # Build inputs with context
    #         # POST to Jina API
    #         # Handle retries
    #         # Return vectors
    #         pass
    # 
    # async with aiohttp.ClientSession() as session:
    #     tasks = [process_paragraph(session, para, i) for i, para in enumerate(paragraphs)]
    #     results = await asyncio.gather(*tasks)
    # 
    # Map results to para_ids
    pass
