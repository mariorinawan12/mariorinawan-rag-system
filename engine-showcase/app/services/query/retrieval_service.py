"""
Retrieval Service - Hybrid Search with Dual Pipeline
=====================================================

V38 REFACTORED: Unified dual pipeline routing
- Quality docs (complete processing): Full hybrid search with reranking
- Fast docs (basic processing): Simple vector + FTS search
- Mixed docs: Merge results from both pipelines

Search strategies:
1. Document Overview: Sample intro paragraphs from each root section
2. Hybrid Search: Vector + FTS + Section search in parallel
3. Figure Search: Isolated search for image-related queries

Key features:
- Dual pipeline (fast vs quality)
- Reference section penalty
- JIT Vision for figures
- Reranking with Voyage AI
- Citation with bounding boxes
"""
import asyncio
import logging
from typing import List, Dict, Any, Optional

from app.services import embedding_service
from app.repositories import postgres_repo
from app.services.reranking_service import rerank_async
from app.services.fast_embedding_service import embed_query_fast

logger = logging.getLogger(__name__)


# Search parameters
K_VECTOR_PER_QUERY = 50       # Vector search results per query
K_SECTION_VECTOR = 25         # Section-level vector search
K_FTS_PER_QUERY = 25          # Full-text search results
MAX_PARAGRAPHS = 5            # Max paragraphs in final result
MAX_PARAGRAPHS_OVERVIEW = 12  # Max for document overview

USE_QUERY_FANOUT = True       # Use sliding window query fanout

# Reranking parameters
MIN_KEEP = 3                  # Always keep top 3
MAX_DROP_PERCENT = 50         # Drop max 50% of results
MIN_RATIO_TO_TOP = 0.15       # Keep if score >= 15% of top score

# Reference section penalty
REFERENCE_SECTIONS = [
    "references", "bibliography", "daftar pustaka", "referensi", 
    "citations", "works cited", "literature cited", "cited works",
    "reference list", "sources", "endnotes", "footnotes"
]
REFERENCE_PENALTY = 0.2       # Multiply score by 0.2

# Document overview sampling
PARAGRAPHS_PER_ROOT_SECTION = 3  # Sample 3 paragraphs per section

# Figure search parameters
FIGURE_RERANK_THRESHOLD = 0.4    # Min score to include figures
MAX_FIGURES_IN_RESULT = 2        # Max figures in final result
K_FIGURE_VECTOR = 20             # Figure vector search
K_FIGURE_SECTION_VECTOR = 15     # Figure section search
K_FIGURE_FTS = 10                # Figure FTS search


def apply_reference_penalty(paragraphs: List[Dict]) -> List[Dict]:
    """
    Penalize paragraphs from reference/bibliography sections.
    
    These sections contain citations, not actual content.
    Multiply rerank_score by REFERENCE_PENALTY (0.2).
    """
    # penalized_count = 0
    # for p in paragraphs:
    #     section = (p.get("section_context") or "").lower().strip()
    #     is_reference = any(ref in section for ref in REFERENCE_SECTIONS)
    #     if is_reference:
    #         p["rerank_score"] = p.get("rerank_score", 0) * REFERENCE_PENALTY
    #         penalized_count += 1
    # return paragraphs
    pass


async def _get_first_chunks_fallback(doc_ids: List[str], limit: int = 15) -> List[Dict]:
    """
    Fallback for document overview when no root_section structure exists (fast chunks).
    
    Gets first N chunks ordered by char_start or global_seq.
    Used when document doesn't have Docling structure.
    """
    # all_chunks = []
    # per_doc_limit = max(5, limit // len(doc_ids))
    # for doc_id in doc_ids:
    #     chunks = await postgres_repo.get_first_chunks_by_position_async(doc_id, limit=per_doc_limit)
    #     all_chunks.extend(chunks)
    # all_chunks.sort(key=lambda x: x.get("global_seq", 0))
    # return all_chunks[:limit]
    pass


# ============================================================================
# MAIN ENTRY POINT - COMPLEX PIPELINE SEARCH
# ============================================================================
async def complex_pipeline_search(
    original_query: str,
    sub_queries: Optional[List[str]],
    doc_ids: List[str],
    is_document_overview: bool = False,
    doc_queries: Optional[Dict[str, str]] = None,
) -> Dict[str, Any]:
    """
    Main entry point for retrieval.
    
    Flow:
    1. Check if document overview (special case)
    2. Classify docs by processing status (quality vs fast)
    3. Route to appropriate search pipeline
    4. Merge results if mixed
    5. Rerank all results
    6. Format output with citations
    
    Args:
        original_query: User's query
        sub_queries: Decomposed sub-queries (optional)
        doc_ids: List of document IDs to search
        is_document_overview: If True, sample from each section
        doc_queries: Per-document queries (optional)
    
    Returns:
        {
            "context": str,  # Formatted context with citations
            "sources": List[Dict],  # Citation metadata
            "confidence": float,  # Top rerank score
            "stats": Dict  # Search statistics
        }
    """
    # logger.info(f"Retrieval service started: '{original_query[:50]}...'")
    
    # Handle document overview
    # if is_document_overview:
    #     return await _retrieve_document_overview(original_query, doc_ids)
    
    # Classify docs by processing status
    # quality_doc_ids = []  # Docs with complete processing (Docling + late chunking)
    # fast_doc_ids = []     # Docs with basic processing (PyMuPDF + simple chunks)
    # for doc_id in doc_ids:
    #     status = postgres_repo.get_document_processing_status(doc_id)
    #     if status == "complete":
    #         quality_doc_ids.append(doc_id)
    #     else:
    #         fast_doc_ids.append(doc_id)
    
    # Route to appropriate pipeline
    # if quality_doc_ids and not fast_doc_ids:
    #     # Pure quality: use full hybrid search
    #     return await _retrieve_hybrid(query=original_query, doc_ids=quality_doc_ids, ...)
    
    # Mixed or pure fast: merge results
    # all_chunks = []
    # if quality_doc_ids:
    #     quality_chunks = await _search_quality_docs(original_query, quality_doc_ids, ...)
    #     all_chunks.extend(quality_chunks)
    # if fast_doc_ids:
    #     fast_chunks = await _search_fast_docs(original_query, fast_doc_ids, ...)
    #     all_chunks.extend(fast_chunks)
    
    # Rerank all chunks
    # scores = await rerank_async(original_query, rerank_texts)
    # all_chunks.sort(key=lambda x: x.get("rerank_score", 0), reverse=True)
    
    # Format output
    # return await _format_dual_output(all_chunks[:MAX_PARAGRAPHS], original_query)
    pass


async def _search_fast_docs(
    query: str,
    doc_ids: List[str],
    k_vector: int = 30,
    k_fts: int = 20
) -> List[Dict]:
    """
    Search fast chunks table for basic docs.
    
    Simple: vector search + FTS, no section_vector, no paragraph mapping.
    
    Steps:
    1. Embed query with OpenAI (512 dim) for fast table
    2. Parallel search: vector + FTS
    3. Dedup by chunk_id
    4. Return chunks with is_fast_chunk=True flag
    """
    # query_embedding = await embed_query_fast(query)
    # vector_task = postgres_repo.search_fast_chunks_vector_async(query_embedding, doc_ids, k_vector)
    # fts_task = postgres_repo.search_fast_chunks_fts_async(query, doc_ids, k_fts)
    # vector_results, fts_results = await asyncio.gather(vector_task, fts_task)
    # Dedup and return
    pass


async def _search_quality_docs(
    query: str,
    doc_ids: List[str],
    k_vector: int = 50,
    k_fts: int = 25
) -> List[Dict]:
    """
    Search quality chunks table with full pipeline.
    
    Returns paragraph-level chunks (mapped from sentences).
    
    Steps:
    1. Query fanout (sliding window) or decompose
    2. For each phrase: vector + section_vector + FTS search
    3. Collect all sentence-level results
    4. Map sentences to parent paragraphs
    5. Fetch paragraph content
    6. Return paragraphs with is_fast_chunk=False flag
    """
    # from app.services.query_fanout_service import fanout_query_embeddings
    # phrases, query_map = await fanout_query_embeddings(query)
    
    # Search with all phrases
    # all_sentences = {}
    # for q in phrases:
    #     vec_results = await postgres_repo.search_chunks_vector_async(query_map[q], doc_ids, k_vector)
    #     sec_results = await postgres_repo.search_chunks_section_vector_async(query_map[q], doc_ids, K_SECTION_VECTOR)
    #     fts_results = await postgres_repo.search_chunks_fts_async(q, doc_ids, k_fts)
    #     Collect all sentences
    
    # Map sentences to paragraphs
    # para_sentences = {}
    # for sent in all_sentences.values():
    #     para_id = sent.get("content_chunk_id")
    #     para_sentences[para_id].append(sent)
    
    # Fetch paragraph content
    # para_chunks = await postgres_repo.get_chunks_by_ids_async(para_ids)
    # return paragraphs
    pass


async def _format_dual_output(chunks: List[Dict], query: str) -> Dict[str, Any]:
    """
    Format output for dual pipeline results.
    
    Both fast and quality chunks now have highlights (bbox).
    
    Steps:
    1. Fetch highlights for quality chunks
    2. For each chunk, format citation with:
       - Citation number [S-1], [S-2], etc.
       - Rerank score (accuracy)
       - Section context (if quality)
       - Text content
       - Bounding boxes for PDF viewer
    3. Build sources array with metadata
    4. Return formatted context + sources + stats
    """
    # output_parts = []
    # sources = []
    
    # Fetch highlights for quality chunks
    # quality_chunk_ids = [c["chunk_id"] for c in chunks if not c.get("is_fast_chunk")]
    # hl_map = await postgres_repo.get_highlights_by_chunk_ids_async(quality_chunk_ids)
    
    # Format each chunk
    # for idx, chunk in enumerate(chunks):
    #     chunk_num = idx + 1
    #     score = chunk.get("rerank_score", 0)
    #     content = chunk.get("raw_text", "").strip()
    #     is_fast = chunk.get("is_fast_chunk", False)
    #     
    #     if is_fast:
    #         header = f"[S-{chunk_num}] (Akurasi: {score:.2f}) [FAST]"
    #     else:
    #         section = chunk.get("section_context", "")
    #         header = f"[S-{chunk_num}] (Akurasi: {score:.2f}) (Section: {section})"
    #     
    #     output_parts.append(f"{header}\n{content}")
    #     sources.append({...})
    
    # return {"context": context_text, "sources": sources, "confidence": top_score, "stats": {...}}
    pass


# ============================================================================
# DOCUMENT OVERVIEW RETRIEVAL
# ============================================================================
async def _retrieve_document_overview(query: str, doc_ids: List[str]) -> Dict[str, Any]:
    """
    Document Overview: Sample intro paragraphs from each root section.
    
    Used for: "rangkum dokumen ini", "apa isi dokumen?"
    
    Strategy:
    - Get unique root_section_ids (BAB 1, BAB 2, etc.)
    - For each root section, get first N paragraphs (intro/overview)
    - NO RERANK - preserve document order
    
    Fallback (fast chunks without structure):
    - If no root sections found, get first N chunks by global_seq/char_start
    """
    # all_paragraphs = []
    # for doc_id in doc_ids:
    #     root_sections = await postgres_repo.get_unique_root_sections_async(doc_id)
    #     for root in root_sections:
    #         paras = await postgres_repo.get_first_paragraphs_by_root_section_async(root_id, limit=PARAGRAPHS_PER_ROOT_SECTION)
    #         all_paragraphs.extend(paras)
    
    # Fallback if no root sections
    # if not all_paragraphs:
    #     all_paragraphs = await _get_first_chunks_fallback(doc_ids, limit=MAX_PARAGRAPHS_OVERVIEW)
    
    # Sort by global_seq to preserve document order
    # all_paragraphs.sort(key=lambda x: x.get("global_seq", 0))
    # return await _format_overview_output(all_paragraphs[:MAX_PARAGRAPHS_OVERVIEW], query)
    pass


async def _format_overview_output(paragraphs: List[Dict], query: str) -> Dict[str, Any]:
    """
    Format Document Overview output - NO RERANK, preserve document order.
    
    Groups paragraphs by section for better readability.
    """
    # Fetch highlights
    # hl_map = await postgres_repo.get_highlights_by_chunk_ids_async(para_ids)
    
    # Group by section
    # section_paragraphs = {}
    # for para in paragraphs:
    #     section = para.get("section_context", "Unknown Section")
    #     section_paragraphs[section].append(para)
    
    # Format output
    # output_parts = []
    # for section, paras in section_paragraphs.items():
    #     output_parts.append(f"\n[SECTION: {section}]")
    #     for citation_num, para in paras:
    #         output_parts.append(f"[S-{citation_num}]\n{content}")
    
    # return {"context": context_text, "sources": sources, "confidence": 0.9, "stats": {...}}
    pass


# ============================================================================
# HELPER: SEARCH SINGLE DOC WITH ISOLATED TEXT/FIGURE
# ============================================================================
async def _search_single_doc_isolated(
    doc_id: str,
    phrases: List[str],
    query_map: Dict[str, List[float]],
) -> Dict[str, Any]:
    """
    Search a single document with isolated TEXT vs FIGURE search.
    
    Separate search for text and figures
    - Text search: Exclude figure chunks
    - Figure search: Only figure chunks
    - Prevents figures from dominating text results
    
    Returns:
        {
            "text_sentences": Dict[chunk_id, sentence_dict],
            "figure_sentences": Dict[chunk_id, sentence_dict],
            "stats": {...}
        }
    """
    # Build search tasks for FIGURE sentences (isolated)
    # figure_search_tasks = []
    # for q in phrases:
    #     figure_search_tasks.append(postgres_repo.search_figure_sentences_vector_async(...))
    #     figure_search_tasks.append(postgres_repo.search_figure_sentences_section_vector_async(...))
    #     figure_search_tasks.append(postgres_repo.search_figure_sentences_fts_async(...))
    
    # Build search tasks for TEXT (exclude figures)
    # text_search_tasks = []
    # for q in phrases:
    #     text_search_tasks.append(postgres_repo.search_chunks_vector_async(..., exclude_figures=True))
    #     text_search_tasks.append(postgres_repo.search_chunks_section_vector_async(..., exclude_figures=True))
    #     text_search_tasks.append(postgres_repo.search_chunks_fts_async(..., exclude_figures=True))
    
    # Execute all searches in parallel
    # text_results, figure_results = await asyncio.gather(...)
    
    # Dedup and return
    # return {"text_sentences": {...}, "figure_sentences": {...}, "stats": {...}}
    pass


# ============================================================================
# HYBRID RETRIEVAL - DOCUMENT-AWARE QUERY ROUTING
# ============================================================================
async def _retrieve_hybrid(
    query: str,
    doc_ids: List[str],
    sub_queries: Optional[List[str]] = None,
    doc_queries: Optional[Dict[str, str]] = None
) -> Dict[str, Any]:
    """
    Hybrid retrieval for quality documents.
    
    Features:
    - Per-document query routing (doc_queries)
    - Query fanout or decomposition
    - Parallel search: vector + section_vector + FTS
    - Sentence to paragraph mapping
    - Reranking with Voyage AI
    - Reference section penalty
    - Figure search (isolated)
    
    Flow:
    1. Fetch doc names
    2. Collect all unique queries (main + per-doc)
    3. Query fanout or decompose
    4. Per-doc search (text + figures)
    5. Map sentences to paragraphs
    6. Rerank all paragraphs
    7. Apply reference penalty
    8. Format output with citations
    """
    # Fetch doc names
    # doc_names = await postgres_repo.get_doc_names_async(doc_ids)
    
    # Collect all unique queries
    # all_unique_queries = {query}
    # if doc_queries:
    #     all_unique_queries.update(doc_queries.values())
    
    # Query fanout or decompose
    # if USE_QUERY_FANOUT:
    #     phrases, query_map = await fanout_query_embeddings(query)
    # else:
    #     phrases = await decompose_query(query)
    #     query_map = await embed_texts_async(phrases, is_query=True)
    
    # Per-doc search
    # for doc_id in doc_ids:
    #     search_query = doc_queries.get(doc_id, query)
    #     result = await _search_single_doc_isolated(doc_id, phrases, query_map)
    #     Collect text_sentences and figure_sentences
    
    # Map sentences to paragraphs
    # para_sentences = {}
    # for sent in all_sentences.values():
    #     para_id = sent.get("content_chunk_id")
    #     para_sentences[para_id].append(sent)
    
    # Fetch paragraph content
    # paragraphs = await postgres_repo.get_chunks_by_ids_async(para_ids)
    
    # Rerank
    # scores = await rerank_async(query, rerank_texts)
    # paragraphs.sort(key=lambda x: x.get("rerank_score", 0), reverse=True)
    
    # Apply reference penalty
    # paragraphs = apply_reference_penalty(paragraphs)
    
    # Format output
    # return await _format_output(paragraphs[:MAX_PARAGRAPHS], query)
    pass


# ============================================================================
# HELPER: EMPTY RESULT
# ============================================================================
def _empty_result() -> Dict[str, Any]:
    """
    Return empty result when no chunks found.
    """
    return {
        "context": "",
        "sources": [],
        "confidence": 0.0,
        "stats": {
            "paragraphs_returned": 0,
            "quality_chunks": 0,
            "fast_chunks": 0,
            "top_score": 0.0
        }
    }
