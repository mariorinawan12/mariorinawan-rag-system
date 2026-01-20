"""
Agent Orchestrator Service - Query Contextualization (SHOWCASE)
================================================================

This service handles query rewriting with conversation history.

PURPOSE:
When user asks follow-up questions like "apa limitasinya?" after discussing
a research paper, the system needs to understand the full context.

EXAMPLE:
User: "Jelaskan metodologi penelitian ini"
Assistant: "Penelitian ini menggunakan metode kualitatif..."
User: "Apa limitasinya?"  ← Ambiguous without context!

Agent rewrites to: "Apa limitasi dari metodologi kualitatif dalam penelitian ini?"

ARCHITECTURE:
- Multi-provider support: GPT (default), Groq, Grok
- Input: Current query + conversation history
- Output: Self-contained query + document overview detection

PROVIDER SELECTION:
Hardcoded in this service (can be made configurable):
- Default: GPT-5-nano (fast, cheap, good for simple tasks)
- Alternative: Groq Llama (FREE, fast inference)
- Alternative: Grok (xAI, good reasoning)

USED BY:
- RAG Pipeline: Rewrite query before retrieval
- Hybrid Pipeline: Rewrite query before web search + retrieval
"""
import logging
import json
from typing import Tuple

from app.config import settings

logger = logging.getLogger(__name__)


# ============================================================================
# 1. GPT CLIENT (OpenAI)
# ============================================================================

_gpt_client = None

def _get_gpt_client():
    """
    Get GPT client for query rewriting.
    Uses GPT-5-nano (fast, cheap, good for simple tasks).
    
    FLOW:
    1. Check if client already initialized
    2. If not: Create OpenAI client with API key and base URL
    3. Log connection
    4. Return client
    
    PSEUDOCODE:
    
    global _gpt_client
    if _gpt_client is None:
        from openai import OpenAI
        _gpt_client = OpenAI(
            api_key=settings.GPT_API_KEY,
            base_url=settings.GPT_BASE_URL
        )
        logger.info("Agent Orchestrator: GPT client connected")
    return _gpt_client
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# 2. GROQ CLIENT (Llama via Groq)
# ============================================================================

_groq_client = None

def _get_groq_client():
    """
    Get Groq client for query rewriting.
    Uses Llama 3.3 70B (FREE, fast inference).
    
    FLOW:
    1. Check if client already initialized
    2. If not: Create Groq client with API key
    3. Log connection
    4. Return client
    
    PSEUDOCODE:
    
    global _groq_client
    if _groq_client is None:
        from groq import Groq
        _groq_client = Groq(api_key=settings.GROQ_API_KEY)
        logger.info("Agent Orchestrator: Groq client connected")
    return _groq_client
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# 3. GROK CLIENT (xAI)
# ============================================================================

_grok_client = None

def _get_grok_client():
    """
    Get Grok client for query rewriting.
    Uses Grok Beta (xAI, good reasoning).
    
    FLOW:
    1. Check if client already initialized
    2. If not: Create OpenAI-compatible client with xAI endpoint
    3. Log connection
    4. Return client
    
    PSEUDOCODE:
    
    global _grok_client
    if _grok_client is None:
        from openai import OpenAI
        _grok_client = OpenAI(
            api_key=settings.XAI_API_KEY,
            base_url="https://api.x.ai/v1"
        )
        logger.info("Agent Orchestrator: Grok client connected")
    return _grok_client
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# DOCUMENT OVERVIEW DETECTION (STRICT REGEX)
# ============================================================================

def _detect_document_overview(query: str) -> bool:
    """
    Detect if query asks for ENTIRE document summary.
    
    FLOW:
    1. Lowercase and strip query
    2. Check for document keywords: "dokumen", "document", "file"
    3. Check for overview keywords: "rangkum", "summary", "isi", "overview"
    4. Return True if both present
    5. Also check standalone patterns: "rangkum ini", "summary please"
    
    EXAMPLES:
    - "apa isi dokumen ini?" → True
    - "rangkum dokumen" → True
    - "summary please" → True
    - "jelaskan metodologi" → False (specific section, not overview)
    
    PSEUDOCODE:
    
    q = query.lower().strip()
    
    doc_keywords = ["dokumen", "document", "file"]
    overview_keywords = ["rangkum", "summary", "summarize", "isi", "gambaran", "overview", "garis besar", "ringkas"]
    
    has_doc = any(kw in q for kw in doc_keywords)
    has_overview = any(kw in q for kw in overview_keywords)
    
    if has_doc and has_overview:
        return True
    
    standalone_patterns = ["rangkum ini", "rangkum semua", "summary please", "summarize this", "ringkasan"]
    if any(p in q for p in standalone_patterns):
        return True
    
    return False
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# PROVIDER ROUTING
# ============================================================================

def _call_query_rewriter_llm(messages: list, provider: str = "gpt") -> dict:
    """
    Call LLM for query rewriting with provider selection.
    
    FLOW:
    1. Route to appropriate provider
    2. Call with JSON mode
    3. Return response with text and usage
    
    Args:
        messages: List of message dicts
        provider: "gpt" (default), "groq", or "grok"
    
    Returns:
        {
            "text": response text,
            "model": model name,
            "usage": {input_tokens, output_tokens}
        }
    
    PSEUDOCODE:
    
    if provider == "groq":
        client = _get_groq_client()
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=messages,
            temperature=0,
            max_tokens=150,
            response_format={"type": "json_object"}
        )
        return {
            "text": response.choices[0].message.content,
            "model": "llama-3.3-70b-versatile",
            "usage": {
                "input_tokens": response.usage.prompt_tokens,
                "output_tokens": response.usage.completion_tokens
            }
        }
    
    elif provider == "grok":
        client = _get_grok_client()
        response = client.chat.completions.create(
            model="grok-beta",
            messages=messages,
            temperature=0,
            max_tokens=150,
            response_format={"type": "json_object"}
        )
        return {
            "text": response.choices[0].message.content,
            "model": "grok-beta",
            "usage": {
                "input_tokens": response.usage.prompt_tokens,
                "output_tokens": response.usage.completion_tokens
            }
        }
    
    else:  # Default: GPT
        client = _get_gpt_client()
        response = client.chat.completions.create(
            model="gpt-5-nano-2025-08-07",
            messages=messages,
            temperature=0,
            max_completion_tokens=150,
            response_format={"type": "json_object"}
        )
        return {
            "text": response.choices[0].message.content,
            "model": "gpt-5-nano-2025-08-07",
            "usage": {
                "input_tokens": response.usage.prompt_tokens,
                "output_tokens": response.usage.completion_tokens
            }
        }
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# QUERY REWRITER (MAIN FUNCTION)
# ============================================================================

async def rewrite_query_for_rag(
    query: str,
    conversation_history: str,
    provider: str = "gpt"
) -> Tuple[str, bool]:
    """
    Rewrite query to be self-contained using conversation history.
    
    FLOW:
    1. Check if conversation_history exists
       - If empty: return original query + detect overview
    2. Build prompt with query + history
    3. Call LLM with provider selection (GPT/Groq/Grok)
       - System: RAG_QUERY_REWRITER_PROMPT (from instructions.py)
       - User: Current query + conversation history
       - Temperature: 0 (deterministic)
       - Max tokens: 150 (short output)
       - JSON mode enabled
    4. Parse JSON response:
       - Extract "rewritten_query"
       - Clean quotes if present
    5. Detect document overview (STRICT REGEX, ignore LLM output)
    6. Return (rewritten_query, is_document_overview)
    
    FALLBACK:
    - If LLM fails: return original query
    - If JSON parse fails: return original query
    
    Args:
        query: User's current question
        conversation_history: Formatted conversation history string
            Format: "User: question1\nAssistant: answer1\nUser: question2\n..."
        provider: LLM provider - "gpt" (default), "groq", or "grok"
    
    Returns:
        Tuple of (rewritten_query, is_document_overview)
        - rewritten_query: Self-contained query with context
        - is_document_overview: True if asking for entire document summary
    
    EXAMPLE:
    
    Input:
        query = "apa limitasinya?"
        conversation_history = "User: Jelaskan metodologi penelitian ini\nAssistant: Penelitian ini menggunakan metode kualitatif..."
        provider = "gpt"
    
    Output:
        ("Apa limitasi dari metodologi kualitatif dalam penelitian ini?", False)
    
    PSEUDOCODE:
    
    logger.info("RAG Query Rewriter")
    logger.info(f"  original_query='{query}'")
    logger.info(f"  has_history={bool(conversation_history)}")
    logger.info(f"  provider={provider}")
    
    # Early return if no history
    if not conversation_history or not conversation_history.strip():
        is_overview = _detect_document_overview(query)
        return query, is_overview
    
    try:
        # Build user content
        user_content = f'''
CURRENT QUERY: {query}

CONVERSATION HISTORY:
{conversation_history}

Analyze and output JSON:'''
        
        # Build messages
        from app.utils.instructions import RAG_QUERY_REWRITER_PROMPT
        messages = [
            {"role": "system", "content": RAG_QUERY_REWRITER_PROMPT},
            {"role": "user", "content": user_content}
        ]
        
        # Call LLM with provider selection
        response = _call_query_rewriter_llm(messages, provider=provider)
        raw_text = response["text"].strip()
        
        # Parse JSON
        if raw_text.startswith("```"):
            lines = raw_text.split("\n")
            raw_text = "\n".join(lines[1:-1]) if len(lines) > 2 else raw_text
            raw_text = raw_text.strip()
        
        data = json.loads(raw_text)
        rewritten = data.get("rewritten_query", query)
        
        # Clean quotes
        if isinstance(rewritten, str):
            if rewritten.startswith('"') and rewritten.endswith('"'):
                rewritten = rewritten[1:-1]
            if rewritten.startswith("'") and rewritten.endswith("'"):
                rewritten = rewritten[1:-1]
        
        # STRICT REGEX for document overview (ignore LLM's is_document_overview)
        is_overview = _detect_document_overview(query)
        
        logger.info("Query rewritten")
        logger.info(f"  rewritten_query='{rewritten}'")
        logger.info(f"  is_document_overview={is_overview}")
        logger.info(f"  model={response['model']}")
        logger.info(f"  tokens={response['usage']}")
        
        return rewritten if rewritten else query, is_overview
        
    except json.JSONDecodeError:
        logger.warning("JSON parse failed, using original query")
        is_overview = _detect_document_overview(query)
        return query, is_overview
        
    except Exception as e:
        logger.error(f"Query rewrite failed: {e}")
        logger.info("Returning original query")
        return query, False
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# UTILITY: FORMAT CONVERSATION HISTORY
# ============================================================================

def format_conversation_history(messages: list) -> str:
    """
    Format conversation messages into string for query rewriter.
    
    FLOW:
    1. Filter out system messages
    2. Take last N messages (e.g., last 6 for 3 turns)
    3. Format as: "User: question\nAssistant: answer\n..."
    4. Return formatted string
    
    Args:
        messages: List of message dicts with "role" and "content"
    
    Returns:
        Formatted conversation history string
    
    EXAMPLE:
    
    Input:
        [
            {"role": "user", "content": "Jelaskan metodologi"},
            {"role": "assistant", "content": "Penelitian ini menggunakan..."},
            {"role": "user", "content": "Apa limitasinya?"}
        ]
    
    Output:
        "User: Jelaskan metodologi\nAssistant: Penelitian ini menggunakan...\nUser: Apa limitasinya?"
    
    PSEUDOCODE:
    
    # Filter system messages
    user_assistant_msgs = [m for m in messages if m["role"] in ["user", "assistant"]]
    
    # Take last 6 messages (3 turns)
    recent_msgs = user_assistant_msgs[-6:]
    
    # Format
    lines = []
    for msg in recent_msgs:
        role = "User" if msg["role"] == "user" else "Assistant"
        content = msg["content"].strip()
        lines.append(f"{role}: {content}")
    
    return "\n".join(lines)
    """
    # PSEUDOCODE: Implementation above
    pass
