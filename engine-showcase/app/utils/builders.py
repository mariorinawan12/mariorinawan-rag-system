"""
Builders - Prompt Builders (SHOWCASE)
======================================

Collection of prompt builders for LLM interactions.

KEY BUILDERS:
1. build_rag_prompt() - Main RAG prompt with context + history
2. format_conversation_history() - Format chat history for injection

ARCHITECTURE:
- Separates data (context, history) from instructions (system prompts)
- System prompts are in instructions.py
- This file only builds the USER CONTENT part
"""
from typing import List, Dict, Optional


def build_rag_prompt(
    user_query: str, 
    context_string: str, 
    conversation_history: str = ""
) -> str:
    """
    Build RAG prompt - clean data only, no rules.
    
    Rules are in system instruction (dynamic based on answer_source).
    
    FLOW:
    1. Add retrieved context (if available)
    2. Add conversation history (if available)
    3. Add user question + formatting instructions
    
    Args:
        user_query: User's question
        context_string: Retrieved document chunks
        conversation_history: Formatted chat history
    
    Returns:
        Complete user prompt for LLM
    
    PSEUDOCODE:
    
    parts = []
    
    # 1. Retrieved context
    if context_string:
        parts.append(f"DATA KONTEKS (dari dokumen):\\n{context_string}")
    
    # 2. Conversation history
    if conversation_history:
        parts.append(f"KONTEKS PERCAKAPAN:\\n{conversation_history}")
    
    # 3. User question + formatting
    parts.append(f"PERTANYAAN USER:\\n{user_query}\\n\\nINSTRUKSI FORMATTING:\\n...")
    
    return "\\n\\n".join(parts)
    """
    # PSEUDOCODE: Implementation above
    pass


def format_conversation_history(
    history: Optional[List[dict]], 
    max_turns: int = 2
) -> str:
    """
    Format conversation history for injection into RAG prompt.
    
    FLOW:
    1. Take last N turns (max_turns * 2 messages)
    2. Format as "User: ...\n\nAssistant: ..."
    3. Return formatted string
    
    Args:
        history: List of {"role": "user"|"assistant", "content": "..."}
        max_turns: Number of conversation turns to include
    
    Returns:
        Formatted history string
    
    PSEUDOCODE:
    
    if not history:
        return ""
    
    # Take last N turns
    recent = history[-(max_turns * 2):]
    
    # Format each message
    lines = []
    for msg in recent:
        role = "User" if msg["role"] == "user" else "Assistant"
        lines.append(f"{role}: {msg['content']}")
    
    return "\\n\\n".join(lines)
    """
    # PSEUDOCODE: Implementation above
    pass
