"""
Vision Service - JIT (Just-In-Time) Vision with Multi-Provider Support
=======================================================================

JIT Vision: Analyze images ONLY when retrieved (not during upload).

Cost optimization strategy:
- OLD: Analyze all images during upload (expensive, wasteful)
- NEW: Analyze images only when they appear in search results (cost-effective)

Flow:
1. Upload: Store image as base64 in database (no vision call)
2. Query: If image chunk is in top results → call vision API
3. Vision: Analyze image with user's query context (query-aware)

Benefits:
- 10-100x cost reduction (only analyze relevant images)
- Query-aware analysis (better answers)
- Faster upload (no vision processing)

PROVIDERS:
- "groq": Groq Llama 4 Maverick (FREE! - default)
- "gpt": OpenAI GPT-4o-mini (best vision quality)
- "grok": xAI Grok-vision-beta (high quality)
"""
import logging
import base64
from typing import Optional

logger = logging.getLogger(__name__)

# Configuration
MAX_IMAGE_SIZE_MB = 5    # Skip images larger than 5MB
MIN_IMAGE_SIZE_KB = 1    # Skip images smaller than 1KB (likely artifacts)


# ============================================================================
# LLM CLIENTS (Triple Backend - Separate Instances)
# ============================================================================

_gpt_client = None
_groq_client = None
_grok_client = None


def _get_gpt_client():
    """Get OpenAI GPT client for vision."""
    global _gpt_client
    if _gpt_client is None:
        # from openai import OpenAI
        # from app.config import settings
        # _gpt_client = OpenAI(api_key=settings.OPENAI_API_KEY)
        pass
    return _gpt_client


def _get_groq_client():
    """Get Groq client for vision (FREE!)."""
    global _groq_client
    if _groq_client is None:
        # from openai import OpenAI
        # from app.config import settings
        # _groq_client = OpenAI(api_key=settings.GROQ_API_KEY, base_url="https://api.groq.com/openai/v1")
        pass
    return _groq_client


def _get_grok_client():
    """Get Grok client for vision."""
    global _grok_client
    if _grok_client is None:
        # from openai import OpenAI
        # from app.config import settings
        # _grok_client = OpenAI(api_key=settings.GROK_API_KEY, base_url="https://api.x.ai/v1")
        pass
    return _grok_client


# ============================================================================
# VISION API CALL (Provider Selection)
# ============================================================================

def _call_vision_api(
    image_base64: str, 
    prompt: str, 
    max_tokens: int = 500,
    provider: str = "groq"
) -> str:
    """
    Call vision API with provider selection.
    
    PROVIDERS:
    - "groq": Groq Llama 4 Maverick (FREE! - default)
    - "gpt": OpenAI GPT-4o-mini (best vision quality)
    - "grok": xAI Grok-vision-beta (high quality)
    
    FLOW:
    1. Select client and model based on provider
    2. Detect image type from base64 header
    3. Build messages with text prompt + image
    4. Call chat.completions.create()
    5. Track latency
    6. Return response text
    
    Args:
        image_base64: Base64-encoded image (PNG/JPEG)
        prompt: Text prompt for the model
        max_tokens: Max response tokens
        provider: "groq" (default), "gpt", or "grok"
    
    Returns:
        Response text from vision API
    
    PSEUDOCODE:
    
    # Step 1: Select client and model
    if provider == "gpt":
        client = _get_gpt_client()
        model = "gpt-4o-mini"
    elif provider == "grok":
        client = _get_grok_client()
        model = "grok-vision-beta"
    else:  # groq (default)
        client = _get_groq_client()
        model = "meta-llama/llama-4-maverick-17b-128e-instruct"
    
    # Step 2: Detect image type
    if image_base64.startswith('/9j/'):
        media_type = "image/jpeg"
    elif image_base64.startswith('iVBOR'):
        media_type = "image/png"
    else:
        media_type = "image/jpeg"
    
    # Step 3: Build messages
    messages = [
        {
            "role": "user",
            "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": f"data:{media_type};base64,{image_base64}"}}
            ]
        }
    ]
    
    # Step 4: Call vision API
    start = time.time()
    response = client.chat.completions.create(
        model=model,
        messages=messages,
        max_tokens=max_tokens,
        temperature=0
    )
    latency_ms = int((time.time() - start) * 1000)
    
    logger.info(f"Vision API call completed (provider={provider}, model={model}, latency={latency_ms}ms)")
    
    # Step 5: Return response
    return response.choices[0].message.content
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# JIT VISION - Query-Aware Figure Analysis
# ============================================================================

async def jit_vision_analyze(
    query: str,
    image_base64: str,
    figure_caption: Optional[str] = None,
    provider: str = "groq"
) -> Optional[str]:
    """
    JIT Vision: Analyze figure image with user's query context.
    
    PROVIDERS:
    - "groq": Groq Llama 4 Maverick (FREE! - default)
    - "gpt": OpenAI GPT-4o-mini (best vision quality)
    - "grok": xAI Grok-vision-beta (high quality)
    
    FLOW:
    1. Validate inputs:
       - Check query not empty
       - Check image_base64 not empty
       - Validate image size (1KB - 5MB)
    2. Build query-aware prompt:
       - Include user's question
       - Include figure caption if available
       - Instruct model to answer the question based on the image
       - Request answer in same language as query
    3. Call vision API with selected provider
    4. Validate response:
       - Check not empty
       - Check minimum length (20 chars)
    5. Return answer or None if failed
    
    Called at retrieval time when a figure chunk is in TOP-K results.
    Unlike ingest-time vision (generic description), JIT vision answers
    the user's specific question about the figure.
    
    Args:
        query: User's search query (e.g., "what is the architecture of MiniGPT-4?")
        image_base64: Base64-encoded image from chunk_images table
        figure_caption: Optional caption for context
        provider: "groq" (default), "gpt", or "grok"
    
    Returns:
        Query-relevant answer/description, or None if analysis fails
    
    Example:
        Query: "what is the architecture of MiniGPT-4?"
        Image: Architecture diagram
        Output: "The architecture shows a vision encoder (ViT + Q-Former) connected 
                 to Vicuna LLM via a single linear projection layer..."
    
    Cost optimization:
    - Only called for images in top search results
    - 10-100x cheaper than analyzing all images during upload
    - Query-aware = better answers
    
    PSEUDOCODE:
    
    # Step 1: Validate inputs
    if not image_base64:
        logger.warning("JIT Vision: Empty image_base64")
        return None
    
    if not query:
        logger.warning("JIT Vision: Empty query")
        return None
    
    # Validate image size
    try:
        image_bytes = base64.b64decode(image_base64)
        size_kb = len(image_bytes) / 1024
        
        if size_kb < MIN_IMAGE_SIZE_KB:
            logger.warning(f"Image too small ({size_kb:.1f}KB)")
            return None
        
        if size_kb > MAX_IMAGE_SIZE_MB * 1024:
            logger.warning(f"Image too large ({size_kb/1024:.1f}MB)")
            return None
    except Exception as e:
        logger.error(f"Invalid base64 image: {e}")
        return None
    
    # Step 2: Build query-aware prompt
    caption_hint = f"\nFigure Caption: {figure_caption}" if figure_caption else ""
    
    prompt = f'''## CONTEXT
You are answering a user's question about a document. The user's query led to this figure being retrieved as relevant.

## USER'S QUESTION
{query}

## YOUR TASK
Look at this figure and answer the user's question based on what you see.
- Be specific and extract relevant information from the figure
- If the figure contains data (charts, tables), extract the relevant numbers
- If the figure shows a process/architecture, describe the relevant parts
- If the figure doesn't help answer the question, say "This figure does not directly answer the question"

## IMPORTANT
- Answer in the same language as the user's question
- Be concise but complete
- Focus on what's relevant to the question
{caption_hint}
'''
    
    # Step 3: Call vision API with selected provider
    try:
        response = _call_vision_api(image_base64, prompt, max_tokens=1000, provider=provider)
    except Exception as e:
        logger.error(f"JIT Vision API call failed (provider={provider}): {e}")
        return None
    
    # Step 4: Validate response
    if not response or len(response) < 20:
        logger.warning(f"JIT Vision: Answer too short (provider={provider})")
        return None
    
    # Step 5: Return answer
    logger.info(f"JIT Vision answer generated (provider={provider})")
    logger.info(f"   Query: {query[:50]}...")
    logger.info(f"   Answer: {response[:80]}...")
    return response.strip()
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# UTILITY
# ============================================================================

def is_valid_image_base64(image_base64: str) -> bool:
    """
    Check if base64 string is a valid image.
    
    FLOW:
    1. Return False if empty
    2. Try to decode base64
    3. Check for common image headers:
       - PNG: 89 50 4E 47 (‰PNG)
       - JPEG: FF D8 FF
       - GIF: 47 49 46 38 (GIF8)
       - WebP: 52 49 46 46 ... 57 45 42 50 (RIFF...WEBP)
       - BMP: 42 4D (BM)
    4. Fallback: if decodes and has reasonable size (>100 bytes), accept
    5. Return True if valid, False otherwise
    """
    # if not image_base64:
    #     return False
    # 
    # try:
    #     image_bytes = base64.b64decode(image_base64)
    #     
    #     # Check headers
    #     if image_bytes[:4] == b'\x89PNG':
    #         return True
    #     if image_bytes[:3] == b'\xff\xd8\xff':
    #         return True
    #     if image_bytes[:4] == b'GIF8':
    #         return True
    #     if image_bytes[:4] == b'RIFF' and image_bytes[8:12] == b'WEBP':
    #         return True
    #     if image_bytes[:2] == b'BM':
    #         return True
    #     
    #     # Fallback: reasonable size
    #     if len(image_bytes) > 100:
    #         return True
    #     
    #     return False
    # except:
    #     return False
    pass
