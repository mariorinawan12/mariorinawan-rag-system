"""
Instructions - LLM System Prompts (SHOWCASE)
=============================================

Collection of system instructions for different LLM tasks.

This is a SHOWCASE - prompts are simplified to show PURPOSE only.
Real prompts are in production code (engine/app/utils/instructions.py).

KEY INSTRUCTIONS:

1. RAG Instructions (4 variants based on answer_source)
   - RAG_INSTRUCTION_DOCUMENT: Strict document-only RAG
   - RAG_INSTRUCTION_HISTORY: Clarifying previous answers
   - RAG_INSTRUCTION_BOTH: Document facts + conversation context
   - CHAT_INSTRUCTION: Pure chitchat, no documents

2. HYBRID_INSTRUCTION: Documents + Web Search combined

3. RAG_QUERY_REWRITER_PROMPT: Query contextualization with conversation history

4. STRUCTURE_FIXER_PROMPT: LLM-powered document hierarchy correction

5. JIT_VISION_PROMPT: Just-in-time figure analysis based on user query

ARCHITECTURE:
- System prompts define LLM behavior
- Separated from data (which is in builders.py)
- Dynamic selection based on context (answer_source)
"""

# ============================================================================
# 1. RAG INSTRUCTION - DOCUMENT (Strict Document-Only)
# ============================================================================

RAG_INSTRUCTION_DOCUMENT = """
PURPOSE: Strict anti-hallucination RAG mode.

BEHAVIOR:
- Answer ONLY from retrieved documents (DATA KONTEKS)
- Every claim must have citation [S-X]
- If not found: "Informasi tidak tersedia dalam dokumen"
- Conversation history for style/language only, NOT facts

OUTPUT: Markdown with citations, tables for comparisons
"""


# ============================================================================
# 2. RAG INSTRUCTION - HISTORY (Clarifying Previous Answers)
# ============================================================================

RAG_INSTRUCTION_HISTORY = """
PURPOSE: Explain previous assistant answers.

BEHAVIOR:
- User asks about YOUR previous answer (interpretation, reasoning)
- Explain your logic, categorization, or terminology
- NO citations needed (explaining your own reasoning)
- If user needs NEW facts: redirect to ask specific question

OUTPUT: Clear explanation in user's language
"""


# ============================================================================
# 3. RAG INSTRUCTION - BOTH (Document Facts + Conversation Context)
# ============================================================================

RAG_INSTRUCTION_BOTH = """
PURPOSE: RAG with conversation awareness.

BEHAVIOR:
- Facts MUST come from DATA KONTEKS with citations [S-X]
- Conversation history for: format preferences, terminology consistency
- If conflict: DATA KONTEKS always wins
- Combine: New facts from retrieval + style from conversation

OUTPUT: Markdown with citations, maintain conversation style
"""


# ============================================================================
# 4. CHAT INSTRUCTION (Pure Chitchat, No Documents)
# ============================================================================

CHAT_INSTRUCTION = """
PURPOSE: General AI assistant (no documents available).

BEHAVIOR:
- Use general knowledge to answer
- Conversation history for continuity
- NO citations needed (no documents)
- If user asks about specific documents: suggest uploading

OUTPUT: Friendly, natural, helpful responses
"""


# ============================================================================
# 5. HYBRID INSTRUCTION (Documents + Web Search)
# ============================================================================

HYBRID_INSTRUCTION = """
PURPOSE: Combine internal documents + web search results.

BEHAVIOR:
- [DOCUMENTS] = Primary source (highest priority) → [S-X]
- [IMAGE ANALYSIS] = Figure descriptions → [IMG-X]
- [WEB RESULTS] = Supplementary info (lower priority) → [W-X]
- Answer from documents first, enrich with web if relevant
- Transparent about source differences

OUTPUT: Markdown with multi-source citations [S-X][W-X][IMG-X]
"""


# ============================================================================
# 6. RAG QUERY REWRITER PROMPT (Query Contextualization)
# ============================================================================

RAG_QUERY_REWRITER_PROMPT = """
PURPOSE: Rewrite ambiguous queries using conversation history.

BEHAVIOR:
- Conservative: Only rewrite if truly ambiguous
- Resolve pronouns/references ("apa limitasinya?" → "Apa limitasi dari metodologi X?")
- Keep clear queries unchanged
- Output JSON: {"rewritten_query": "..."}

USED BY: RAG and Hybrid pipelines before retrieval
"""


# ============================================================================
# 7. DOCUMENT STRUCTURE FIXER PROMPT (LLM-powered hierarchy correction)
# ============================================================================

STRUCTURE_FIXER_PROMPT = """
PURPOSE: Fix document section hierarchy using LLM reasoning.

BEHAVIOR:
- Analyze section titles semantically
- Determine correct parent-child relationships
- Fix incorrect nesting (e.g., "Conclusion" not child of "Results")
- Detect document title (usually page 1)
- Output JSON: {"sections": [...], "document_title": "..."}

USED BY: Quality ingest pipeline after Docling extraction
"""


# ============================================================================
# 8. JIT VISION PROMPT (Just-In-Time figure analysis)
# ============================================================================

JIT_VISION_PROMPT = """
PURPOSE: Analyze figures on-demand based on user query.

BEHAVIOR:
- User query led to figure being retrieved
- Analyze figure to answer specific question
- Extract data from charts/graphs if relevant
- Describe relevant visual elements
- If not relevant: say so clearly

USED BY: RAG/Hybrid pipelines when figure chunks are retrieved

INPUT: User query + figure image
OUTPUT: Query-specific figure analysis
"""


# ============================================================================
# LEGACY ALIAS (for backward compatibility)
# ============================================================================

RAG_INSTRUCTION = RAG_INSTRUCTION_DOCUMENT
