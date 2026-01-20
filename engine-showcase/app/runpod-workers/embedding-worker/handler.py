"""
RunPod Serverless Worker - INGEST Endpoint (SHOWCASE)
======================================================

Heavy-lifting worker for document ingestion:
- late_chunk: Span-based pooling for paragraphs
- late_chunk_batch: Batch processing multiple paragraphs
- embed_batch: Batch embedding for documents
- embed_tokens: Token-level embedding with offset mapping

Model: BAAI/bge-m3 (1024 dimensions)

IMPORTANT: Logic here MUST match late_embedding_service.py LOCAL implementation exactly!

This is a SHOWCASE version - implementation replaced with FLOW descriptions.
"""
import runpod
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# =============================================================================
# GLOBAL MODEL (loaded once on cold start)
# =============================================================================

def load_model():
    """
    Load embedding model (called once on cold start).
    
    FLOW:
    1. Check if MODEL is already loaded (global cache)
    2. Import SentenceTransformer from sentence_transformers
    3. Load BAAI/bge-m3 model to GPU/CPU
    4. If CUDA available, convert to half precision (FP16) for speed
    5. Store TOKENIZER reference for offset mapping
    6. Return MODEL and TOKENIZER
    
    PSEUDOCODE:
    
    global MODEL, TOKENIZER
    
    if MODEL is None:
        from sentence_transformers import SentenceTransformer
        
        logger.info("🔄 Loading BAAI/bge-m3...")
        MODEL = SentenceTransformer("BAAI/bge-m3", device=DEVICE)
        
        if DEVICE == "cuda":
            MODEL.half()  # FP16 for faster inference
        
        TOKENIZER = MODEL.tokenizer
        logger.info("✅ Model loaded!")
    
    return MODEL, TOKENIZER
    """
    pass


# =============================================================================
# SPAN-BASED POOLING HELPERS
# =============================================================================

def find_sentence_char_spans(paragraph_text, sentence_texts):
    """
    Find character start/end positions of each sentence in the paragraph.
    
    HANDLES:
    - Duplicate sentences (occurrence tracking)
    - Whitespace mismatches (normalized fuzzy search)
    - Out-of-order DB results (sorts by position)
    
    FLOW:
    1. For each sentence, find its position in paragraph
    2. Track seen sentences to handle duplicates
    3. Try exact match → stripped match → normalized match
    4. If not found, use fuzzy search with whitespace normalization
    5. Sort results by character position (not original order!)
    6. Return list of (char_start, char_end) tuples
    
    PSEUDOCODE:
    
    results = []
    seen_cursors = {}  # Track search positions for duplicates
    
    for sent_text in sentence_texts:
        search_start = seen_cursors.get(sent_text, 0)
        
        # Try exact match
        idx = paragraph_text.find(sent_text, search_start)
        
        if idx == -1:
            # Try stripped match
            idx = paragraph_text.find(sent_text.strip(), search_start)
        
        if idx == -1:
            # Fuzzy search with normalized whitespace
            idx = fuzzy_find(paragraph_text, sent_text)
        
        char_start = idx
        char_end = idx + len(sent_text)
        results.append((char_start, char_end))
        
        # Update cursor for next occurrence
        seen_cursors[sent_text] = char_end
    
    # Sort by position in paragraph
    results.sort(key=lambda x: x[0])
    
    return results
    """
    pass


def map_char_spans_to_token_spans(char_spans, token_offsets):
    """
    Map character spans to token spans using offset mapping.
    
    FLOW:
    1. For each character span (char_start, char_end)
    2. Find tokens that overlap with this span
    3. Use token_offsets to map char positions to token indices
    4. Return (token_start, token_end) for each sentence
    
    PSEUDOCODE:
    
    token_spans = []
    
    for char_start, char_end in char_spans:
        token_start = None
        token_end = None
        
        for tok_idx, (tok_char_start, tok_char_end) in enumerate(token_offsets):
            # Skip special tokens (0,0 offset)
            if tok_char_start == 0 and tok_char_end == 0 and tok_idx > 0:
                continue
            
            # Check if token overlaps with sentence
            if tok_char_end > char_start and tok_char_start < char_end:
                if token_start is None:
                    token_start = tok_idx
                token_end = tok_idx + 1
        
        token_spans.append((token_start, token_end))
    
    return token_spans
    """
    pass


# =============================================================================
# HANDLER FUNCTIONS
# =============================================================================

def embed_batch(input_data):
    """
    Batch embedding for documents.
    
    NOTE: BGE-M3 does NOT need query/passage prefix (unlike E5 models).
    
    INPUT:
        texts: List[str]
        is_query: bool (ignored for BGE-M3, kept for API compatibility)
    
    OUTPUT:
        embeddings: List[List[float]]
    
    FLOW:
    1. Load model
    2. Extract texts from input
    3. Encode texts with normalization
    4. Return embeddings as list
    
    PSEUDOCODE:
    
    model, _ = load_model()
    texts = input_data.get("texts", [])
    
    if not texts:
        return {"error": "No texts provided", "embeddings": []}
    
    with torch.inference_mode():
        embeddings = model.encode(
            texts,
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
            batch_size=32
        )
        
        return {"embeddings": embeddings.tolist()}
    """
    pass


def embed_tokens(input_data):
    """
    Token-level embedding with offset mapping (for late chunking).
    
    INPUT:
        text: str
    
    OUTPUT:
        token_embeddings: List[List[float]]
        offset_mapping: List[List[int]]
        pooled_embedding: List[float]
    
    FLOW:
    1. Tokenize text with offset mapping
    2. Get token-level embeddings (not pooled)
    3. Get pooled embedding for fallback
    4. Return both token embeddings and offset mapping
    
    PSEUDOCODE:
    
    model, tokenizer = load_model()
    text = input_data.get("text", "")
    
    # Tokenize with offset mapping
    tokenized = tokenizer(
        text,
        return_offsets_mapping=True,
        return_tensors="pt",
        truncation=True,
        max_length=8192
    )
    offset_mapping = tokenized["offset_mapping"][0].tolist()
    
    # Get token embeddings
    token_embeddings = model.encode(
        text,
        output_value="token_embeddings",
        convert_to_numpy=False
    )
    
    # Get pooled embedding
    pooled = model.encode(text, normalize_embeddings=True)
    
    return {
        "token_embeddings": token_embeddings.tolist(),
        "offset_mapping": offset_mapping,
        "pooled_embedding": pooled.tolist()
    }
    """
    pass


def late_chunk(input_data):
    """
    Late chunk: Span-based pooling for a single paragraph.
    
    EXACT SAME LOGIC AS late_embedding_service.py _late_chunk_local()
    
    INPUT:
        paragraph_text: str
        sentence_texts: List[str]
        prefix_len: int (optional, for section context offset)
    
    OUTPUT:
        vectors: List[List[float]]
    
    FLOW:
    1. Get token embeddings + offset mapping for entire paragraph
    2. Find character spans for each sentence in paragraph
    3. Adjust spans by prefix_len (for section context)
    4. Map character spans to token spans
    5. For each sentence, pool its tokens (mean pooling)
    6. Normalize each sentence vector
    7. Return list of sentence vectors
    
    PSEUDOCODE:
    
    model, tokenizer = load_model()
    
    paragraph_text = input_data.get("paragraph_text", "")
    sentence_texts = input_data.get("sentence_texts", [])
    prefix_len = input_data.get("prefix_len", 0)
    
    # Get token embeddings for entire paragraph
    tokenized = tokenizer(paragraph_text, return_offsets_mapping=True)
    offset_mapping = tokenized["offset_mapping"][0].tolist()
    
    token_embeddings = model.encode(
        paragraph_text,
        output_value="token_embeddings"
    )
    
    # Get pooled embedding for fallback
    pooled_embedding = model.encode(paragraph_text, normalize_embeddings=True)
    
    # Find char spans (accounting for prefix)
    para_without_prefix = paragraph_text[prefix_len:] if prefix_len > 0 else paragraph_text
    char_spans = find_sentence_char_spans(para_without_prefix, sentence_texts)
    
    # Adjust by prefix length
    if prefix_len > 0:
        char_spans = [(s + prefix_len, e + prefix_len) for s, e in char_spans]
    
    # Map to token spans
    token_spans = map_char_spans_to_token_spans(char_spans, offset_mapping)
    
    # Pool tokens for each sentence
    vectors = []
    for token_start, token_end in token_spans:
        if token_start >= token_end:
            # Use fallback (previous vector or pooled)
            vectors.append(vectors[-1] if vectors else pooled_embedding.tolist())
            continue
        
        # Mean pool tokens for this sentence
        chunk_tokens = token_embeddings[token_start:token_end]
        chunk_vec = np.mean(chunk_tokens, axis=0)
        
        # Normalize
        norm = np.linalg.norm(chunk_vec)
        if norm > 0:
            chunk_vec = chunk_vec / norm
        
        vectors.append(chunk_vec.tolist())
    
    return {"vectors": vectors}
    """
    pass


def late_chunk_batch(input_data):
    """
    Batch late chunk: Process multiple paragraphs.
    
    INPUT:
        paragraphs: List[{
            "paragraph_text": str,
            "sentence_texts": List[str],
            "section_context": str (optional)
        }]
    
    OUTPUT:
        results: List[{"vectors": List[List[float]]}]
    
    FLOW:
    1. For each paragraph in batch
    2. Add section context prefix if provided
    3. Call late_chunk for this paragraph
    4. Collect results
    5. Return batch results
    
    PSEUDOCODE:
    
    paragraphs = input_data.get("paragraphs", [])
    results = []
    
    for para in paragraphs:
        para_text = para.get("paragraph_text", "")
        sentence_texts = para.get("sentence_texts", [])
        section_context = para.get("section_context", "")
        
        # Add section context prefix
        prefix = ""
        if section_context and section_context.strip():
            prefix = f"{section_context}: "
            para_text = prefix + para_text
        
        # Process this paragraph
        result = late_chunk({
            "paragraph_text": para_text,
            "sentence_texts": sentence_texts,
            "prefix_len": len(prefix)
        })
        
        results.append(result)
    
    return {"results": results}
    """
    pass


# =============================================================================
# MAIN HANDLER
# =============================================================================

def handler(event):
    """
    Main RunPod handler for INGEST endpoint.
    
    ACTIONS:
    - embed_batch: Batch document embedding
    - embed_tokens: Token-level embedding
    - late_chunk: Single paragraph late chunking
    - late_chunk_batch: Batch late chunking
    - health_check: Health check
    
    FLOW:
    1. Extract action from event input
    2. Route to appropriate function
    3. Return result or error
    
    PSEUDOCODE:
    
    try:
        input_data = event.get("input", {})
        action = input_data.get("action", "")
        
        if action == "embed_batch":
            return embed_batch(input_data)
        elif action == "embed_tokens":
            return embed_tokens(input_data)
        elif action == "late_chunk":
            return late_chunk(input_data)
        elif action == "late_chunk_batch":
            return late_chunk_batch(input_data)
        elif action == "health_check":
            return {"status": "ok", "endpoint": "ingest"}
        else:
            return {"error": f"Unknown action: {action}"}
    
    except Exception as e:
        return {"error": str(e)}
    """
    pass


# Start RunPod serverless
if __name__ == "__main__":
    logger.info("🎉 INGEST worker ready!")
    runpod.serverless.start({"handler": handler})
