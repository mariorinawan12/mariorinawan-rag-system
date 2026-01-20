"""
Ingest Controller - Document Ingestion Pipeline
================================================

3 PIPELINE MODES (ALL-IN-ONE with automatic embedding):
1. QUALITY: Docling → Late Chunking → Embedding → chunks table (30-60s)
2. FAST: PyMuPDF → Fast Chunking → Embedding → chunks_fast table (~5s)
3. DUAL: Fast + Quality in parallel (fast returns immediately)

SIMPLE ARCHITECTURE:
- quality_pipeline() - High accuracy, includes embedding
- fast_pipeline() - Low accuracy, includes embedding
- dual_pipeline() - Wrapper that runs both in parallel
"""
import logging
from typing import Dict, Any, List

logger = logging.getLogger(__name__)


# ============================================================================
# 1. QUALITY PIPELINE - High Accuracy (30-60s) + EMBEDDING
# ============================================================================

async def quality_pipeline(
    file_content: bytes,
    filename: str,
    doc_id: str,
    target_oss_path: str,
    with_intent: bool = True,
    use_llm_structure_fix: bool = True
) -> Dict[str, Any]:
    """
    QUALITY PIPELINE: Docling → Late Chunking → Embedding → chunks table
    
    TARGET: 30-60 seconds (includes embedding)
    ACCURACY: High (preserves document structure)
    
    STEP-BY-STEP FLOW:
    
    1. PREPARE PDF
       - Save raw file to temp
       - Convert to PDF (DOCX/PPTX/TXT/Images → PDF)
       - Repair/Standardize PDF (Ghostscript A4 normalization)
       - Count pages (for quota tracking)
    
    2. PARALLEL PROCESSING (saves ~8s)
       - OSS upload: ~8s (upload cleaned PDF to MinIO/R2)
       - Docling: ~10-30s (LOCAL ONLY - extract structure + bbox)
       - Total time = max(OSS, Docling) instead of sum
       - Rollback OSS if Docling fails
    
    3. STRUCTURE FIX
       - LLM-powered hierarchy correction
       - Fixes heading levels, section nesting
       - Returns healed_json + doc_title
    
    4. FIGURE ENRICHMENT (optional)
       - Vision API for figures (Groq FREE)
       - Injects vision_description into healed_json
    
    5. HIERARCHICAL CHUNKING
       - 27 async functions
       - Creates: search_chunks, content_chunks, parent_chunks, doc_overview
       - Preserves document hierarchy
    
    6. INTENT ENRICHMENT (optional)
       - Adds intent_summary to search_chunks
       - Helps with semantic search
    
    7. STORE TO DB
       - Upsert to chunks table
       - Store figure images for JIT Vision
    
    8. EMBEDDING (AUTOMATIC - runs immediately)
       - Late chunking (BGE RunPod or Jina API)
       - Section context embedding
       - Returns with embedding stats
    
    Returns:
        {
            "status": "success",
            "doc_id": str,
            "page_count": int,
            "stats": {
                "total_chunks": int,
                "search_chunks": int,
                "content_chunks": int,
                "parent_chunks": int,
                "sentences_with_intent": int,
                "figure_images_stored": int
            },
            "embedding_stats": {
                "total_embedded_chunks": int,
                "root_sections_processed": int,
                "section_contexts_embedded": int
            }
        }
    """
    # PSEUDOCODE:
    
    # STEP 1: PREPARE PDF
    # - Save file_content to temp_path
    # - temp_converted = converter_service.convert_to_pdf(temp_path)
    # - temp_clean = repair_service.repair_pdf(temp_converted)
    # - page_count = count_pages_with_pymupdf(temp_clean)
    
    # STEP 2: PARALLEL PROCESSING
    # - oss_task = asyncio.create_task(oss_service.upload_file(temp_clean, target_oss_path))
    # - docling_task = asyncio.create_task(pdf_processor.process_pdf_to_healed_with_bbox(temp_clean))
    # - try:
    #     healed_json, elements_bbox = await docling_task
    #     await oss_task
    # - except:
    #     if oss_task.done(): oss_service.delete_file(target_oss_path)  # Rollback
    #     raise
    
    # STEP 3: STRUCTURE FIX
    # - healed_json, doc_title = await structure_fixer_service.fix_document_structure(healed_json)
    
    # STEP 4: FIGURE ENRICHMENT (if enabled)
    # - if settings.ENABLE_FIGURE_VISION:
    #     healed_json = await parallel_enrichment_service.enrich_document_parallel(healed_json)
    
    # STEP 5: HIERARCHICAL CHUNKING
    # - chunker = HierarchicalChunker()
    # - result = chunker.chunk_document(healed_json, doc_title)
    # - search_chunks = result["search_chunks"]
    # - content_chunks = result["content_chunks"]
    # - parent_chunks = result["parent_chunks"]
    # - doc_overview = result["document_overview"]
    
    # STEP 6: INTENT ENRICHMENT (if enabled)
    # - if with_intent:
    #     search_chunks = chunker.enrich_with_intent_summary(search_chunks, content_chunks)
    
    # STEP 7: STORE TO DB
    # - all_chunks = search_chunks + content_chunks + parent_chunks + doc_overview
    # - for chunk in all_chunks: chunk["doc_id"] = doc_id
    # - postgres_repo.upsert_chunks(all_chunks, doc_id)
    # - postgres_repo.store_chunk_images_batch(figure_images)
    
    # STEP 8: EMBEDDING (AUTOMATIC)
    # - embed_result = await run_bulk_deferred_ingest([doc_id])
    # - Late chunking + section context embedding
    
    # STEP 9: CLEANUP
    # - Remove temp files
    
    # STEP 10: RETURN
    # - return {
    #     "status": "success",
    #     "doc_id": doc_id,
    #     "page_count": page_count,
    #     "stats": {...},
    #     "embedding_stats": embed_result
    # }
    
    pass


# ============================================================================
# 2. FAST PIPELINE - Low Accuracy (~5s) + EMBEDDING
# ============================================================================

async def fast_pipeline(
    file_content: bytes,
    filename: str,
    doc_id: str,
    target_oss_path: str
) -> Dict[str, Any]:
    """
    FAST PIPELINE: PyMuPDF → Fast Chunking → Embedding → chunks_fast table
    
    TARGET: < 5 seconds (includes embedding)
    ACCURACY: Low (no structure preservation)
    
    STEP-BY-STEP FLOW:
    
    1. PREPARE PDF
       - Save raw file to temp
       - Convert to PDF (if needed)
       - Repair/clean PDF (Ghostscript)
    
    2. PARALLEL PROCESSING
       - OSS upload: ~1-2s (background, non-blocking)
       - Text extraction: ~1s (PyMuPDF - extract text blocks with bbox)
    
    3. BLOCK-BASED CHUNKING
       - ~0.1s (simple block merging)
       - No hierarchy, just text blocks
    
    4. FAST EMBEDDING (AUTOMATIC)
       - ~2s (OpenAI or Voyage)
       - One provider for all chunks
       - Embedding happens immediately
    
    5. STORE TO DB
       - ~0.5s (upsert to chunks_fast table with embeddings)
    
    6. CLEANUP
       - Remove temp files
    
    Returns:
        {
            "status": "success",
            "doc_id": str,
            "chunk_count": int,
            "processing_time_ms": int,
            "pipeline": "fast"
        }
    """
    # PSEUDOCODE:
    
    # STEP 1: PREPARE PDF
    # - Save file_content to temp_path
    # - temp_converted = converter_service.convert_to_pdf(temp_path)
    # - temp_clean = repair_service.repair_pdf(temp_converted)
    
    # STEP 2: START OSS UPLOAD (background)
    # - asyncio.create_task(oss_service.upload_file(temp_clean, target_oss_path))
    
    # STEP 3: EXTRACT TEXT BLOCKS
    # - blocks = fast_pdf_service.extract_text_with_blocks(temp_clean)
    # - Returns: [{"text": str, "bbox": [x0, y0, x1, y1], "page": int}, ...]
    
    # STEP 4: BLOCK-BASED CHUNKING
    # - chunks = fast_chunker_service.chunk_blocks_with_bbox(blocks, doc_id)
    # - Returns: [{"chunk_id": str, "text": str, "highlights": [...]}, ...]
    
    # STEP 5: FAST EMBEDDING (AUTOMATIC)
    # - chunks = await fast_embedding_service.embed_chunks_fast(chunks)
    # - Injects "embedding" field into chunks
    # - Embedding happens immediately (no separate step)
    
    # STEP 6: STORE TO DB (with embeddings)
    # - postgres_repo.upsert_fast_chunks(chunks, doc_id)
    # - postgres_repo.update_document_processing_status(doc_id, "fast_only")
    
    # STEP 7: WAIT FOR OSS UPLOAD
    # - await oss_task (if started)
    
    # STEP 8: CLEANUP
    # - Remove temp files
    
    # STEP 9: RETURN
    # - return {"status": "success", "doc_id": doc_id, "chunk_count": len(chunks), ...}
    
    pass


# ============================================================================
# 3. DUAL PIPELINE - Wrapper (Fast returns immediately, Quality in background)
# ============================================================================

async def dual_pipeline(
    file_content: bytes,
    filename: str,
    doc_id: str,
    target_oss_path: str,
    with_intent: bool = True,
    use_llm_structure_fix: bool = True
) -> Dict[str, Any]:
    """
    DUAL PIPELINE: Fast + Quality in parallel (both with automatic embedding)
    
    STRATEGY:
    - Fast track returns immediately (~5s) with embeddings
    - Quality track runs in background (30-60s) with embeddings
    - User gets instant feedback, quality chunks replace fast chunks later
    
    STEP-BY-STEP FLOW:
    
    1. COUNT PAGES (before starting pipelines)
       - Convert to PDF
       - Repair/clean PDF
       - Count pages with PyMuPDF
       - Cleanup temp files
    
    2. START FAST PIPELINE (with embedding)
       - fast_task = asyncio.create_task(fast_pipeline(...))
       - Includes embedding automatically
    
    3. START QUALITY PIPELINE (background, with embedding)
       - async def quality_background():
           - Update status to "processing"
           - await quality_pipeline(...)  # Includes embedding automatically
           - Update status to "complete"
           - Delete fast chunks (cleanup_fast_chunks)
       - asyncio.create_task(quality_background())
    
    4. WAIT FOR FAST PIPELINE
       - fast_result = await fast_task
       - Fast chunks ready with embeddings
    
    5. RETURN IMMEDIATELY
       - return {**fast_result, "quality_status": "processing"}
       - User can query immediately with fast chunks
    
    Returns:
        {
            "status": "success",
            "doc_id": str,
            "chunk_count": int,  # Fast chunks (with embeddings)
            "processing_time_ms": int,  # Fast time only
            "page_count": int,
            "quality_status": "processing",
            "message": "Fast processing complete. Quality processing in background."
        }
    """
    # PSEUDOCODE:
    
    # STEP 1: COUNT PAGES
    # - Save file_content to temp_path
    # - temp_converted = converter_service.convert_to_pdf(temp_path)
    # - temp_clean = repair_service.repair_pdf(temp_converted)
    # - page_count = count_pages_with_pymupdf(temp_clean)
    # - Remove temp files
    
    # STEP 2: START FAST PIPELINE (with embedding)
    # - fast_task = asyncio.create_task(fast_pipeline(file_content, filename, doc_id, target_oss_path))
    # - Fast pipeline includes embedding automatically
    
    # STEP 3: START QUALITY PIPELINE (background, with embedding)
    # - async def quality_background():
    #     try:
    #         postgres_repo.update_document_processing_status(doc_id, "processing")
    #         await quality_pipeline(file_content, filename, doc_id, target_oss_path, with_intent, use_llm_structure_fix)
    #         # Quality pipeline includes embedding automatically (no separate call needed)
    #         postgres_repo.update_document_processing_status(doc_id, "complete")
    #         await cleanup_fast_chunks(doc_id)
    #     except Exception as e:
    #         postgres_repo.update_document_processing_status(doc_id, "quality_failed")
    # - asyncio.create_task(quality_background())
    
    # STEP 4: WAIT FOR FAST PIPELINE
    # - fast_result = await fast_task
    # - Fast chunks ready with embeddings
    
    # STEP 5: RETURN IMMEDIATELY
    # - return {**fast_result, "page_count": page_count, "quality_status": "processing"}
    # - User can query immediately with fast chunks
    
    pass


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

async def run_bulk_deferred_ingest(doc_ids: List[str]) -> Dict[str, Any]:
    """
    EMBEDDING PIPELINE: Late chunking + Section context embedding
    
    Called after quality_pipeline() to embed chunks.
    
    FLOW:
    1. Get unembedded chunks from DB
    2. Group by root_section_id
    3. Sort by hierarchical order (paragraph_global_seq, local_seq_in_para)
    4. Late chunking (BGE RunPod or Jina API)
       - Batch processing (configurable)
       - Fallback to sequential if batch fails
    5. Update chunk vectors
    6. Embed section contexts (standard pooling)
    
    LATE CHUNKING EXPLAINED:
    - Groups sentences by root_section_id (e.g., all sentences in "3.2 Methodology")
    - Sorts by hierarchical order (paragraph 1 sentence 1, paragraph 1 sentence 2, ...)
    - Sends to BGE/Jina: paragraph_text + sentence_texts
    - Returns vectors for each sentence (preserves context)
    
    Returns:
        {
            "status": "success",
            "total_embedded_chunks": int,
            "root_sections_processed": int,
            "section_contexts_embedded": int
        }
    """
    # PSEUDOCODE:
    # 1. chunks = postgres_repo.get_unembedded_chunks_for_bulk(doc_ids)
    # 2. Group by root_section_id: Dict[section_id, List[chunks]]
    # 3. Sort each section by (paragraph_global_seq, local_seq_in_para)
    # 4. For each section:
    #    - sentence_texts = [chunk["raw_text"] for chunk in section]
    #    - paragraph_text = " ".join(sentence_texts)
    #    - vectors = late_embedding_service.late_chunk_paragraph(paragraph_text, sentence_texts)
    # 5. postgres_repo.update_chunk_vectors(updates)
    # 6. await embed_section_contexts(doc_ids)
    # 7. return stats
    pass


async def embed_section_contexts(doc_ids: List[str]) -> Dict[str, Any]:
    """
    Embed section_context strings for cross-language search.
    
    SEPARATE FROM LATE CHUNKING:
    - Late chunking: sentence-level context preservation
    - Section context: cross-language section search (e.g., "limitasi" → "Limitations")
    - Uses standard pooled embedding (not late chunking)
    
    FLOW:
    1. Get unique section_contexts from DB
    2. Embed with BGE/Jina (standard pooling)
    3. Update section_vector column
    """
    # PSEUDOCODE:
    # 1. contexts = postgres_repo.get_unique_section_contexts(doc_ids)
    # 2. vectors = await embedding_service.embed_texts_async(contexts)
    # 3. postgres_repo.update_section_vectors_by_context(context_vectors, doc_ids)
    pass


async def cleanup_fast_chunks(doc_id: str) -> Dict[str, Any]:
    """
    Delete fast chunks after quality pipeline completes.
    
    Called automatically in dual_pipeline() after quality finishes.
    """
    # PSEUDOCODE:
    # 1. deleted_count = postgres_repo.delete_fast_chunks(doc_id)
    # 2. return {"status": "cleaned", "deleted_count": deleted_count}
    pass
