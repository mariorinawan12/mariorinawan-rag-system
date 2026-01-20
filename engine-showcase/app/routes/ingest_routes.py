"""
Ingest Routes - Document Ingestion API Endpoints
=================================================

2 MAIN ENDPOINTS:
1. POST /ingest - Upload and process document (ALL-IN-ONE)
2. DELETE /ingest/{doc_id} - Delete document

SIMPLIFIED FLOW:
- Node.js uploads file → Python processes everything → Returns result
- No separate embedding step (all done in one shot)
- Embedding runs automatically based on pipeline mode

PIPELINE MODES:
- "quality": Full processing with embedding (30-60s)
- "fast": Quick processing with embedding (~5s)
- "dual": Fast returns immediately, quality in background
"""
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional

router = APIRouter(prefix="/ingest", tags=["Ingestion"])


@router.post("")
async def upload_document(
    file: UploadFile = File(...),
    doc_id: str = Form(...),
    target_oss_path: str = Form(...),
    pipeline: str = Form("dual")
):
    """
    Upload and process document (ALL-IN-ONE).
    
    EVERYTHING HAPPENS IN ONE CALL:
    - Upload → Process → Chunk → Embed → Store
    - No separate embedding step needed
    - Embedding runs automatically
    
    PIPELINE MODES:
    
    1. "quality" - Full quality processing (30-60s)
       → Docling → Late Chunking → Embedding → chunks table
       → Returns after everything complete
       → Use for: Knowledge base uploads (user can wait)
    
    2. "fast" - Quick processing (~5s)
       → PyMuPDF → Fast Chunking → Embedding → chunks_fast table
       → Returns after everything complete
       → Use for: Testing, low-priority docs
    
    3. "dual" (RECOMMENDED) - Best of both worlds
       → Fast track: Returns immediately (~5s)
       → Quality track: Runs in background (30-60s)
       → User can query immediately with fast chunks
       → Automatically switches to quality when ready
       → Use for: Chat uploads (need immediate response)
    
    PARAMETERS:
    - file: File to upload (PDF, DOCX, PPTX, TXT, Images)
    - doc_id: Document ID (UUID from Node.js)
    - target_oss_path: OSS path (e.g., "documents/user123/file.pdf")
    - pipeline: "quality" | "fast" | "dual" (default: "dual")
    
    RETURNS:
    
    Quality mode (waits for completion):
        {
            "status": "success",
            "doc_id": str,
            "page_count": int,
            "stats": {
                "total_chunks": int,
                "search_chunks": int,
                "content_chunks": int,
                "sentences_with_intent": int,
                "total_embedded_chunks": int  // Embedding done!
            }
        }
    
    Fast mode (waits for completion):
        {
            "status": "success",
            "doc_id": str,
            "chunk_count": int,
            "processing_time_ms": int,
            "pipeline": "fast"
        }
    
    Dual mode (returns immediately):
        {
            "status": "success",
            "doc_id": str,
            "chunk_count": int,  // Fast chunks (ready to query)
            "processing_time_ms": int,  // ~5s
            "page_count": int,
            "quality_status": "processing",  // Background
            "message": "Fast processing complete. Quality in background."
        }
    
    USAGE FLOW:
    
    1. Chat Upload (DUAL - Recommended):
       ```
       POST /ingest
       {
           "file": <file>,
           "doc_id": "uuid-123",
           "target_oss_path": "docs/user/file.pdf",
           "pipeline": "dual"
       }
       ```
       → Returns in ~5s with fast chunks
       → User can query immediately
       → Quality chunks ready in 30-60s (automatic switch)
    
    2. Knowledge Base Upload (QUALITY):
       ```
       POST /ingest
       {
           "file": <file>,
           "doc_id": "uuid-123",
           "target_oss_path": "docs/user/file.pdf",
           "pipeline": "quality"
       }
       ```
       → Returns in 30-60s with full quality
       → User waits, but gets best accuracy
    """
    from app.controllers.ingest_controller import quality_pipeline, fast_pipeline, dual_pipeline, run_bulk_deferred_ingest
    
    # PSEUDOCODE:
    
    # 1. Read file content
    #    content = await file.read()
    
    # 2. Route based on pipeline mode
    #    if pipeline == "fast":
    #        # Fast: Process + Embed (all in one)
    #        result = await fast_pipeline(content, file.filename, doc_id, target_oss_path)
    #        return result
    #    
    #    elif pipeline == "dual":
    #        # Dual: Fast returns immediately, quality in background
    #        result = await dual_pipeline(content, file.filename, doc_id, target_oss_path)
    #        return result
    #    
    #    else:  # quality (default)
    #        # Quality: Process + Embed (all in one)
    #        result = await quality_pipeline(content, file.filename, doc_id, target_oss_path)
    #        
    #        # Run embedding immediately (all-in-one)
    #        embed_result = await run_bulk_deferred_ingest([doc_id])
    #        result["embedding_stats"] = embed_result
    #        
    #        return result
    
    pass


@router.delete("/{doc_id}")
async def delete_document(doc_id: str):
    """
    Delete all chunks for a document.
    
    Deletes from:
    - chunks table (quality chunks)
    - chunks_fast table (fast chunks)
    - chunk_images table (figure images)
    
    RETURNS:
        {
            "status": "success",
            "doc_id": str,
            "deleted_chunks": int,
            "deleted_fast_chunks": int,
            "deleted_images": int
        }
    """
    # PSEUDOCODE:
    # 1. Delete from chunks table (postgres_repo.delete_chunks)
    # 2. Delete from chunks_fast table (postgres_repo.delete_fast_chunks)
    # 3. Delete from chunk_images table (postgres_repo.delete_chunk_images)
    # 4. Return deleted counts
    pass
