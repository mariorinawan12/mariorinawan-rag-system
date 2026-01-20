"""
Fast Chunker Service - Fast Mode Pipeline
==========================================

Naive chunking: fixed size with overlap.
NO hierarchy, NO sentence splitting (simple and fast).


Features:
- Sentence-aware chunking (respects sentence boundaries)
- Block-based chunking with bounding boxes
- Page-based chunking
"""
import logging
import uuid
import re
from typing import List, Dict, Any

from app.config import settings

logger = logging.getLogger(__name__)


async def chunk_blocks_with_bbox(
    blocks: List[Dict],
    doc_id: str,
    chunk_size: int = None,
    overlap: int = None
) -> List[Dict[str, Any]]:
    """
    Chunk text blocks while preserving bbox info.
    
    FLOW:
    1. Initialize empty chunk
    2. For each block:
       - Check if adding block exceeds chunk_size
       - If yes:
         * Save current chunk with highlights
         * Start new chunk with current block
       - If no:
         * Add block to current chunk
         * Add bbox to highlights array
    3. Save last chunk
    4. Return chunks with highlights (bbox per block)
    
    Merges consecutive blocks until chunk_size reached,
    then creates chunk with combined highlights (bbox per block).
    
    Args:
        blocks: List from fast_pdf_service with text, page_no, bbox (pixel coords)
        doc_id: Document ID
        chunk_size: Max chars per chunk
        overlap: NOT USED for block-based (blocks are atomic)
    
    Returns:
        [
            {
                "chunk_id": "...",
                "doc_id": "...",
                "raw_text": "...",
                "highlights": [
                    {
                        "page_no": 1,
                        "bbox": {"top": 100, "left": 50, "right": 550, "bottom": 150, "width": 500, "height": 50},
                        "text_snippet": "..."
                    }
                ],
                "metadata": {"is_fast_chunk": True, "chunk_size": 300, "block_count": 3}
            }
        ]
    
    Used for: Fast mode with bounding boxes for citations
    """
    # chunk_size = chunk_size or settings.FAST_CHUNK_SIZE
    # 
    # chunks = []
    # current_text = ""
    # current_highlights = []
    # 
    # for block in blocks:
    #     block_text = block.get("text", "").strip()
    #     if not block_text:
    #         continue
    #     
    #     # Check if adding this block exceeds chunk_size
    #     potential_text = current_text + (" " if current_text else "") + block_text
    #     
    #     if len(potential_text) > chunk_size and current_text:
    #         # Save current chunk
    #         chunks.append({
    #             "chunk_id": str(uuid.uuid4()),
    #             "doc_id": doc_id,
    #             "raw_text": current_text.strip(),
    #             "highlights": current_highlights,
    #             "metadata": {"is_fast_chunk": True, "chunk_size": len(current_text), "block_count": len(current_highlights)}
    #         })
    #         
    #         # Start new chunk with current block
    #         current_text = block_text
    #         current_highlights = [{
    #             "page_no": block.get("page_no", 1),
    #             "bbox": block.get("bbox"),
    #             "text_snippet": block_text[:80]
    #         }]
    #     else:
    #         # Add block to current chunk
    #         current_text = potential_text
    #         current_highlights.append({
    #             "page_no": block.get("page_no", 1),
    #             "bbox": block.get("bbox"),
    #             "text_snippet": block_text[:80]
    #         })
    # 
    # # Save last chunk
    # if current_text.strip():
    #     chunks.append({...})
    # 
    # return chunks
    pass


async def chunk_text_naive(
    text: str, 
    doc_id: str,
    chunk_size: int = None,
    overlap: int = None
) -> List[Dict[str, Any]]:
    """
    Split text into sentence-aware chunks with overlap.
    
    FLOW:
    1. Clean text (collapse multiple newlines)
    2. Split into sentences (regex: (?<=[.!?])\\s+)
    3. Build chunks:
       - Add sentences until chunk_size reached
       - When full, save chunk
       - Start new chunk with overlap from previous
       - Find sentence boundary in overlap (better context)
    4. Save last chunk
    5. Return chunks with metadata
    
    Improved chunking - respects sentence boundaries for better retrieval.
    
    Args:
        text: Full document text
        doc_id: Document ID
        chunk_size: Characters per chunk (default from settings)
        overlap: Overlap characters (default from settings)
    
    Returns:
        [
            {
                "chunk_id": "...",
                "doc_id": "...",
                "raw_text": "...",
                "metadata": {
                    "char_start": 0,
                    "char_end": 300,
                    "is_fast_chunk": True,
                    "chunk_size": 300,
                    "sentence_aware": True
                }
            }
        ]
    
    Used for: Fast mode text chunking
    """
    # chunk_size = chunk_size or settings.FAST_CHUNK_SIZE
    # overlap = overlap or settings.FAST_CHUNK_OVERLAP
    # 
    # # Clean text
    # text = text.strip()
    # text = re.sub(r'\n{3,}', '\n\n', text)
    # 
    # # Split into sentences
    # sentence_pattern = r'(?<=[.!?])\s+'
    # sentences = re.split(sentence_pattern, text)
    # sentences = [s.strip() for s in sentences if s.strip()]
    # 
    # chunks = []
    # current_text = ""
    # current_start = 0
    # char_pos = 0
    # 
    # for sentence in sentences:
    #     potential_text = current_text + (" " if current_text else "") + sentence
    #     
    #     if len(potential_text) > chunk_size and current_text:
    #         # Save current chunk
    #         chunks.append({...})
    #         
    #         # Start new chunk with overlap
    #         overlap_text = current_text[-overlap:] if len(current_text) > overlap else current_text
    #         # Find sentence boundary in overlap
    #         last_sentence_end = overlap_text.rfind('. ')
    #         if last_sentence_end > 0:
    #             overlap_text = overlap_text[last_sentence_end + 2:]
    #         
    #         current_text = overlap_text + " " + sentence if overlap_text else sentence
    #         current_start = char_pos - len(overlap_text)
    #     else:
    #         current_text = potential_text
    #     
    #     char_pos += len(sentence) + 1
    # 
    # # Save last chunk
    # if current_text.strip():
    #     chunks.append({...})
    # 
    # return chunks
    pass


async def chunk_by_pages(
    pages: List[Dict],
    doc_id: str,
    max_chunk_size: int = None
) -> List[Dict[str, Any]]:
    """
    Chunk by pages, splitting large pages if needed.
    
    FLOW:
    1. For each page:
       - If page text <= max_chunk_size:
         * Create single chunk for page
       - Else:
         * Split page into sub-chunks using chunk_text_naive
         * Add page_no to each sub-chunk metadata
    2. Return all chunks
    
    Args:
        pages: List of {"page": int, "text": str}
        doc_id: Document ID
        max_chunk_size: Max chars per chunk
    
    Returns:
        [
            {
                "chunk_id": "...",
                "doc_id": "...",
                "raw_text": "...",
                "metadata": {
                    "page_no": 1,
                    "is_fast_chunk": True,
                    "chunk_size": 500
                }
            }
        ]
    
    Used for: Page-based chunking (when page structure is important)
    """
    # max_chunk_size = max_chunk_size or settings.FAST_CHUNK_SIZE * 2
    # 
    # chunks = []
    # 
    # for page_data in pages:
    #     page_num = page_data["page"]
    #     page_text = page_data["text"].strip()
    #     
    #     if not page_text:
    #         continue
    #     
    #     if len(page_text) <= max_chunk_size:
    #         # Single chunk for page
    #         chunks.append({
    #             "chunk_id": str(uuid.uuid4()),
    #             "doc_id": doc_id,
    #             "raw_text": page_text,
    #             "metadata": {"page_no": page_num, "is_fast_chunk": True, "chunk_size": len(page_text)}
    #         })
    #     else:
    #         # Split large page
    #         sub_chunks = await chunk_text_naive(page_text, doc_id, max_chunk_size // 2, 50)
    #         for sub_chunk in sub_chunks:
    #             sub_chunk["metadata"]["page_no"] = page_num
    #             chunks.append(sub_chunk)
    # 
    # return chunks
    pass
