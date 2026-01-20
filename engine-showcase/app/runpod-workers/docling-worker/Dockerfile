# RunPod Docling Worker (SHOWCASE)
# =================================
# GPU-accelerated PDF processing with Docling
#
# This is a SHOWCASE Dockerfile - simplified to show structure only.
# Real Dockerfile is in runpod-docling-worker/Dockerfile

FROM python:3.11-slim-bookworm

WORKDIR /app

# ============================================================================
# SYSTEM DEPENDENCIES
# ============================================================================
# Install system libraries required by Docling:
# - libgl1-mesa-glx: OpenGL support
# - libglib2.0-0: GLib library
# - libsm6, libxext6, libxrender1: X11 libraries
# - libgomp1: OpenMP support for parallel processing

RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# ============================================================================
# PYTHON DEPENDENCIES
# ============================================================================
# Install Python packages:
# - runpod: RunPod serverless SDK (>=1.6.0)
# - docling: PDF processing with layout detection (>=2.0.0)
# - docling-core: Core Docling utilities (>=2.0.0)
# - spacy: Sentence splitting (>=3.7.0)
# - markdown-it-py: Markdown parsing (>=3.0.0)
# - mdit-py-plugins: Markdown table plugin (>=0.4.0)
# - numpy, Pillow: Array operations and image handling

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ============================================================================
# DOWNLOAD SPACY MODEL
# ============================================================================
# Pre-download spaCy English model for sentence splitting
# Model: en_core_web_sm (small, fast, accurate)

RUN python -m spacy download en_core_web_sm

# ============================================================================
# WORKER FILES
# ============================================================================
# Copy worker code:
# - handler.py: RunPod handler (entry point)
# - pdf_processor.py: Docling PDF processing logic

COPY handler.py .
COPY pdf_processor.py .

# ============================================================================
# ENVIRONMENT
# ============================================================================
# Set environment variables:
# - PYTHONUNBUFFERED=1: Disable Python output buffering (for logs)

ENV PYTHONUNBUFFERED=1

# ============================================================================
# ENTRY POINT
# ============================================================================
# Start RunPod handler
# Docling model loads at container start (warm start)

CMD ["python", "handler.py"]
