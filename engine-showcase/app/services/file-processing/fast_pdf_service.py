"""
Fast PDF Service - PyMuPDF (Fast Mode)
=======================================

Fast PDF processing for instant upload (no Docling).

Uses PyMuPDF (fitz) for quick text extraction:
- Extract text by page
- No structure analysis
- No table extraction
- Fast (~1-2s per doc)

Used in FAST pipeline for instant upload.
"""
import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)


async def extract_text_fast(pdf_path: str) -> List[Dict[str, Any]]:
    """
    Extract text from PDF using PyMuPDF (fast).
    
    FLOW:
    1. Open PDF with PyMuPDF (fitz)
    2. For each page:
       - Extract text with page.get_text()
       - Store page number and text
    3. Return list of page dicts
    
    Args:
        pdf_path: Path to PDF file
    
    Returns:
        [
            {"page": 1, "text": "..."},
            {"page": 2, "text": "..."},
            ...
        ]
    
    Speed: ~1-2s per document (much faster than Docling)
    Trade-off: No structure, no tables, no figures
    """
    # import fitz  # PyMuPDF
    # 
    # doc = fitz.open(pdf_path)
    # pages = []
    # 
    # for page_num in range(len(doc)):
    #     page = doc[page_num]
    #     text = page.get_text()
    #     pages.append({"page": page_num + 1, "text": text})
    # 
    # doc.close()
    # return pages
    pass
