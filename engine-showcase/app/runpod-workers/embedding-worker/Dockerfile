# RUNPOD-INGEST: PyTorch CUDA-based Embedding Worker (SHOWCASE)
# ==============================================================
# Heavy lifting for document ingestion:
# - late_chunk, late_chunk_batch
# - embed_batch, embed_tokens
#
# This is a SHOWCASE Dockerfile - simplified to show structure only.
# Real Dockerfile is in runpod-ingest-main/Dockerfile

FROM runpod/pytorch:2.1.0-py3.10-cuda11.8.0-devel-ubuntu22.04

WORKDIR /app

# ============================================================================
# PYTHON DEPENDENCIES
# ============================================================================
# Install Python packages:
# - runpod: RunPod serverless SDK (>=1.6.0)
# - sentence-transformers: For BGE-M3 model (>=2.2.0)
# - torch: PyTorch with CUDA support (>=2.0.0)
# - transformers: HuggingFace transformers (>=4.36.0)
# - numpy: For array operations (>=1.24.0)

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ============================================================================
# DOWNLOAD MODEL AT BUILD TIME
# ============================================================================
# Pre-download BGE-M3 model to avoid download on first request
# Model: BAAI/bge-m3 (1024 dim, multilingual)
# This speeds up cold start significantly

RUN python -c "from sentence_transformers import SentenceTransformer; \
    SentenceTransformer('BAAI/bge-m3')"

# ============================================================================
# WORKER FILES
# ============================================================================
# Copy handler code:
# - handler.py: RunPod handler with all embedding logic

COPY handler.py .

# ============================================================================
# ENTRY POINT
# ============================================================================
# Start RunPod serverless handler
# Model loads once on container start (warm start)

CMD ["python", "-u", "handler.py"]
