"""
Schemas - Request and Response Models (SHOWCASE)
=================================================

ARCHITECTURE:
- Uses Pydantic BaseModel for request/response validation
- Type-safe API contracts
- Automatic validation and serialization

MODELS:
- AskRequest: Query with document filters
- IngestResponse: Document ingestion result
- AskResponse: Answer with sources and confidence
- DeleteResponse: Document deletion result
- HealthResponse: Service health check
- SourceInfo: Source chunk information

This is a SHOWCASE version - shows data models for FastAPI endpoints.
"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel


# ==================== REQUEST MODELS ====================

class AskRequest(BaseModel):
    """
    Request body for POST /ask endpoint.
    
    Fields:
    - query: User question (str)
    - doc_ids: List of document IDs to search (List[str])
    - top_k: Number of chunks to retrieve (Optional[int], default=8)
    
    Example:
        {
            "query": "What is the main contribution?",
            "doc_ids": ["doc123", "doc456"],
            "top_k": 8
        }
    """
    query: str
    doc_ids: List[str]
    top_k: Optional[int] = 8


# ==================== RESPONSE MODELS ====================

class SourceInfo(BaseModel):
    """
    Source chunk information for answer attribution.
    
    Fields:
    - doc_id: Document ID (str)
    - chunk_id: Chunk ID (str)
    - score: Relevance score (float, 0.0-1.0)
    - chunk_type: Type of chunk (str: "sentence", "paragraph", "table", "figure")
    
    Example:
        {
            "doc_id": "doc123",
            "chunk_id": "chunk456",
            "score": 0.85,
            "chunk_type": "sentence"
        }
    """
    doc_id: str
    chunk_id: str
    score: float
    chunk_type: str


class IngestResponse(BaseModel):
    """
    Response from POST /ingest endpoint.
    
    Fields:
    - status: "success" or "error" (str)
    - doc_id: Document ID (str)
    - chunks_count: Number of chunks created (int)
    - message: Human-readable message (str)
    
    Example:
        {
            "status": "success",
            "doc_id": "doc123",
            "chunks_count": 150,
            "message": "Document ingested successfully"
        }
    """
    status: str
    doc_id: str
    chunks_count: int
    message: str


class AskResponse(BaseModel):
    """
    Response from POST /ask endpoint.
    
    Fields:
    - answer: Generated answer (str)
    - sources: List of source chunks (List[SourceInfo])
    - confidence: Answer confidence (float, 0.0-1.0)
    
    Example:
        {
            "answer": "The main contribution is...",
            "sources": [
                {"doc_id": "doc123", "chunk_id": "chunk456", "score": 0.85, "chunk_type": "sentence"}
            ],
            "confidence": 0.9
        }
    """
    answer: str
    sources: List[SourceInfo]
    confidence: float


class DeleteResponse(BaseModel):
    """
    Response from DELETE /delete/{doc_id} endpoint.
    
    Fields:
    - status: "success" or "error" (str)
    - doc_id: Document ID (str)
    - message: Human-readable message (str)
    
    Example:
        {
            "status": "success",
            "doc_id": "doc123",
            "message": "Document deleted successfully"
        }
    """
    status: str
    doc_id: str
    message: str


class HealthResponse(BaseModel):
    """
    Response from GET /health endpoint.
    
    Fields:
    - status: "healthy" or "unhealthy" (str)
    - device: Compute device (str: "cpu", "cuda", "mps")
    - pinecone_connected: Vector DB connection status (bool)
    
    Example:
        {
            "status": "healthy",
            "device": "cpu",
            "pinecone_connected": true
        }
    """
    status: str
    device: str
    pinecone_connected: bool
