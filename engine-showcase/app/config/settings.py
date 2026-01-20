"""
Settings - Configuration (SHOWCASE)
====================================

This is a SHOWCASE configuration for portfolio purposes.
Shows the key architectural decisions and technology stack.

ARCHITECTURE OVERVIEW:
1. Embedding: BGE-M3 (1024 dim) on RunPod serverless
2. Reranking: Voyage AI rerank-2
3. LLM: Triple backend (OpenAI, Groq, Grok)
   - OpenAI: Fast utility tasks (intent, decompose, structure fix)
   - Groq: Fast inference (Llama models)
   - Grok: High quality RAG generation (xAI)
4. Web Search: Serper API + Jina Reader
5. Storage: MinIO / S3 or S2 support
6. Database: PostgreSQL with pgvector

DUAL PIPELINE STRATEGY:
- Fast Mode: PyMuPDF extraction → Simple chunking → OpenAI embedding (~5s)
- Quality Mode: Docling extraction → Hierarchical chunking → Late chunking (~30-60s)
- Dual Mode: Fast returns immediately, Quality runs in background

JIT VISION:
- Images analyzed ONLY when retrieved (not during upload)
- Cost optimization: Only process images that users actually query
"""
import os
from dotenv import load_dotenv

load_dotenv(override=True)

# ============================================================================
# DATABASE
# ============================================================================
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://localhost:5432/postgres")

# ============================================================================
# DEVICE (for local processing)
# ============================================================================
import torch
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

# ============================================================================
# EMBEDDING
# ============================================================================
EMBEDDING_MODEL = "BAAI/bge-m3"
EMBEDDING_DIMENSION = 1024

# ============================================================================
# RUNPOD SERVERLESS ENDPOINTS
# ============================================================================
# Dual endpoint architecture for cost optimization:
# - INGEST: Heavy lifting (late chunking, batch embedding)
# - QUERY: Fast query embedding (always warm, no cold boot)
# - DOCLING: PDF processing (optional serverless)

RUNPOD_API_KEY = os.getenv("RUNPOD_API_KEY")
RUNPOD_INGEST_ENDPOINT_ID = os.getenv("RUNPOD_INGEST_ENDPOINT_ID")
RUNPOD_QUERY_ENDPOINT_ID = os.getenv("RUNPOD_QUERY_ENDPOINT_ID")
RUNPOD_DOCLING_ENDPOINT_ID = os.getenv("RUNPOD_DOCLING_ENDPOINT_ID", "")

# ============================================================================
# API KEYS
# ============================================================================
# Web Search
SERPER_API_KEY = os.getenv("SERPER_API_KEY", "")  # Google search results
JINA_API_KEY = os.getenv("JINA_API_KEY", "")      # Content extraction

# Reranking
VOYAGE_API_KEY = os.getenv("VOYAGE_API_KEY")      # Voyage rerank-2

# LLM (Triple Backend)
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")      # Fast utility tasks
GROQ_API_KEY = os.getenv("GROQ_API_KEY")          # Fast inference (Llama)
GROK_API_KEY = os.getenv("GROK_API_KEY")          # RAG generation (xAI)

# ============================================================================
# LLM MODELS
# ============================================================================
OPENAI_MODEL = "gpt-4o-mini"                       # Fast & cheap for utility tasks
GROQ_MODEL = "llama-3.3-70b-versatile"             # Fast inference via Groq
GROK_MODEL = "grok-beta"                           # High quality for RAG generation

# ============================================================================
# PRINT CONFIGURATION
# ============================================================================
print(f"Settings loaded (SHOWCASE)")
print(f"   Device: {DEVICE}")
print(f"   Embedding: {EMBEDDING_MODEL} ({EMBEDDING_DIMENSION}d)")
print(f"   Reranking: Voyage AI")
print(f"   LLM: OpenAI ({OPENAI_MODEL}), Groq ({GROQ_MODEL}), Grok ({GROK_MODEL})")
print(f"   Web Search: Serper + Jina Reader")
print(f"   Storage: MinIO / Cloudflare R2")
print(f"   Database: PostgreSQL + pgvector")
