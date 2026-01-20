"""
Chunker Service - Hierarchical Document Chunking (SHOWCASE)
============================================================

ARCHITECTURE:
- SECTION chunks (parent_block_id = null)
  └── PARAGRAPH/TABLE/FIGURE chunks (parent_block_id = section_id)
      └── SENTENCE chunks (content_chunk_id = paragraph_id OR table_id OR figure_id)


This is a SHOWCASE version - implementation replaced with FLOW descriptions.
"""
import logging
from typing import List, Dict, Any, Optional, Tuple
import uuid

logger = logging.getLogger(__name__)

# V19: Manual vs LLM mode for table/figure descriptions
USE_MANUAL_TABLE_FIGURE_DESCRIPTIONS = True


class HierarchicalChunker:
    """
    Hierarchical chunker for document processing.
    
    Creates 3 levels:
    1. SECTION - from blocks
    2. PARAGRAPH/TABLE - from content items
    3. SENTENCE - from sentences within paragraphs OR table splits
    """
    
    def __init__(self, chunk_strategy: str = "hierarchical"):
        """
        Initialize hierarchical chunker.
        
        FLOW:
        1. Store chunk_strategy
        2. Log initialization
        """
        self.chunk_strategy = chunk_strategy
        logger.info(f"Hierarchical Chunker initialized")

    # ==================== MAIN CHUNKING METHOD ====================

    async def chunk_document(
        self, 
        healed_json: Dict[str, Any], 
        doc_title: Optional[str] = None,
        with_figure_vision: bool = False
    ) -> Dict[str, List[Dict[str, Any]]]:
        """
        Main chunking method - creates hierarchical chunks from document.
        
        FLOW:
        1. Extract doc_id, metadata, blocks from healed_json
        2. Initialize stats counters
        3. FOR EACH block (section):
           a. Create SECTION chunk → parent_chunks
           b. FOR EACH content item (paragraph/table/figure):
              - IF paragraph:
                * Create PARAGRAPH chunk → content_chunks
                * FOR EACH sentence: Create SENTENCE chunk → search_chunks
              - IF table:
                * Create TABLE chunk → content_chunks
                * Generate table descriptions (manual or LLM)
                * Create search chunks from descriptions
              - IF figure:
                * Create FIGURE chunk → content_chunks
                * Get vision description (pre-computed or sync call)
                * Create search chunks from vision description
        4. Create document_overview chunk
        5. IF rule-based merging enabled:
           - Call _rule_based_merge() to merge paragraphs and sentences
        6. ELIF semantic merging enabled:
           - Call _semantic_merge_paragraphs() for HAC/LLM merging
        7. Return chunks dict with stats
        
        Returns:
            {
                "search_chunks": [...],      # SENTENCE chunks
                "content_chunks": [...],     # PARAGRAPH/TABLE/FIGURE chunks
                "parent_chunks": [...],      # SECTION chunks
                "document_overview": [...],  # Doc-level
                "stats": {...},
                "figure_images": [...]       # V34: For JIT Vision storage
            }
        """
        pass

    # ==================== V32: RULE-BASED MERGING ====================

    async def _rule_based_merge(
        self,
        content_chunks: List[Dict[str, Any]],
        search_chunks: List[Dict[str, Any]],
        parent_chunks: List[Dict[str, Any]],
        min_para_tokens: int = 400,
        min_sent_chars: int = 30,
        enable_crossing: bool = True
    ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]], Dict[str, int]]:
        """
        V32: Rule-based merging to replace HAC/LLM semantic merging.
        
        FLOW:
        1. Separate paragraphs from tables/figures
        2. Group paragraphs by section
        3. FOR EACH section:
           a. PASS 1 (Forward): Merge consecutive paragraphs until >= min_para_tokens
           b. PASS 2 (Backward): If last group < threshold, merge to previous
           c. Create merged paragraph chunks
        4. Update sentence content_chunk_id references
        5. Group sentences by paragraph
        6. FOR EACH paragraph:
           - Merge consecutive short sentences (< min_sent_chars)
        7. Recalculate local_seq_in_para after merge
        8. IF enable_crossing:
           - Apply sentence crossing (enrich with neighbor sentences)
        9. Return merged chunks + stats
        
        ORDER: Paragraph merge → Sentence merge → Sentence crossing
        """
        pass

    async def _merge_short_sentences(
        self, 
        sentences: List[Dict], 
        min_chars: int = 30
    ) -> List[Dict]:
        """
        Merge consecutive short sentences that don't end with terminators.
        
        FLOW:
        1. FOR EACH sentence:
           - IF current < min_chars AND doesn't end with . ! ?:
             * Merge with next sentence
             * Union BBOX
           - ELSE:
             * Finalize current, start new
        2. Return merged sentences
        """
        pass

    async def _merge_sentence_group(self, group: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Merge a group of sentence chunks into one.
        
        FLOW:
        1. Collect all bboxes from group
        2. Union bbox
        3. Concatenate text with space
        4. Create merged chunk based on first sentence
        5. Update metadata (word_count, char_count, is_merged)
        6. Return merged chunk
        """
        pass

    async def _merge_short_paragraphs(
        self, 
        content_items: List[Dict], 
        min_chars: int = 100
    ) -> List[Dict]:
        """
        Merge consecutive short paragraphs within a section.
        
        FLOW:
        1. FOR EACH content item:
           - IF not paragraph: finalize current, add as-is
           - IF paragraph < min_chars:
             * Merge with current accumulator
             * Union BBOX
             * Concat sentences
           - ELSE:
             * Finalize current, start new
        2. Return merged content items
        """
        pass

    async def _apply_sentence_crossing(self, content_items: List[Dict]) -> List[Dict]:
        """
        Enrich paragraph raw_text with neighbor sentences for better RAG context.
        
        FLOW:
        1. Get only paragraphs with indices
        2. FOR EACH paragraph:
           - Get last sentence from previous paragraph → prefix
           - Get first sentence from next paragraph → suffix
           - Store in 'enriched_text' field (raw_text stays original)
        3. Return content items with enriched_text
        
        NOTE: BBOX UNTOUCHED - only affects retrieval context
        """
        pass

    async def _union_bboxes(self, bboxes: List[Optional[Dict]]) -> Optional[Dict]:
        """
        Union multiple bboxes into one encompassing bbox.
        
        FLOW:
        1. Filter valid bboxes
        2. Group by page
        3. Compute union: min(x1), min(y1), max(x2), max(y2)
        4. Return union bbox_info
        """
        pass

    # ==================== SEMANTIC PARAGRAPH MERGING ====================

    async def _semantic_merge_paragraphs(
        self,
        content_chunks: List[Dict[str, Any]],
        search_chunks: List[Dict[str, Any]],
        parent_chunks: List[Dict[str, Any]]
    ) -> Tuple[List[Dict[str, Any]], List[Dict[str, Any]]]:
        """
        Semantic paragraph merging using late chunking vectors OR LLM.
        
        FLOW:
        1. Separate paragraphs from tables/figures
        2. Group paragraphs by section
        3. Collect sections with 2+ paragraphs
        4. IF LLM merging enabled:
           a. Build LLM payload (section_id, paragraphs)
           b. Call batch_merge_llm() in batches
           c. Process LLM decisions → merge groups
        5. ELIF HAC merging enabled:
           a. IF batching enabled:
              - Call late_chunk_paragraphs_batch() ONCE
              - Process vectors → compute similarity → merge groups
           b. ELSE:
              - Sequential: late_chunk_paragraph() per section
              - Compute similarity → merge groups
        6. Update sentence content_chunk_id references
        7. Recalculate local_seq_in_para for merged paragraphs
        8. Validate: no paragraph loss or duplicates
        9. Return merged chunks
        
        METHODS:
        - LLM: Context-aware merge decisions (Groq/GPT-4.1)
        - HAC: Hierarchical Agglomerative Clustering
        - Transitive: Consecutive similarity check (legacy)
        """
        pass

    async def _hierarchical_cluster_paragraphs(
        self,
        paras: List[Dict[str, Any]],
        paragraph_vectors: List[List[float]],
        threshold: float,
        max_group_size: int
    ) -> List[List[Dict[str, Any]]]:
        """
        Hierarchical Agglomerative Clustering (HAC) for paragraph merging.
        
        FLOW:
        1. Compute pairwise cosine similarity matrix
        2. Use scipy.cluster.hierarchy.linkage with 'average' method
        3. Cut dendrogram at threshold to get clusters
        4. Group paragraphs by cluster label
        5. Enforce max_group_size constraint (split if needed)
        6. Sort groups by first paragraph's global_seq
        7. Return groups
        
        BENEFITS:
        - Non-consecutive merging (can merge P1+P3, skip P2)
        - Adaptive (finds natural boundaries)
        - Prevents over-merging
        """
        pass

    async def _merge_paragraph_group(self, group: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Merge a group of paragraphs into one.
        
        FLOW:
        1. Concatenate raw_text with \\n\\n
        2. Combine all highlights (bboxes)
        3. Sum metadata counts (word_count, char_count, sentence_count)
        4. Create merged paragraph chunk (SAME STRUCTURE as regular paragraph)
        5. Return merged chunk
        
        PRESERVES:
        - Text (concatenated)
        - Highlights (all bboxes)
        - Metadata (counts summed)
        - Structure (same as regular paragraph)
        """
        pass

    # ==================== INTENT SUMMARY ====================

    async def enrich_with_intent_summary(
        self,
        search_chunks: List[Dict],
        content_chunks: List[Dict]
    ) -> List[Dict]:
        """
        For late chunking: intent_summary = NULL.
        
        FLOW:
        1. FOR EACH sentence chunk:
           - Set intent_summary = None
        2. Return search_chunks
        """
        pass

    async def _parse_llm_json_response(self, response_text: str) -> Dict[str, str]:
        """
        Parse LLM JSON response with fallback.
        
        FLOW:
        1. TRY: json.loads(response_text)
        2. CATCH: regex search for JSON object
        3. FALLBACK: return empty dict
        """
        pass

    # ==================== V34: SURROUNDING CONTEXT ====================

    async def _get_surrounding_context(
        self, 
        content_items: List[Dict], 
        current_idx: int, 
        max_paragraphs: int = 2,
        max_chars: int = 300
    ) -> Tuple[str, str]:
        """
        Get surrounding paragraph text for table/figure context enrichment.
        
        FLOW:
        1. Walk backwards from current_idx:
           - Collect up to max_paragraphs paragraphs
           - STOP at other table/figure (boundary)
           - Truncate if exceeds max_chars
        2. Walk forwards from current_idx:
           - Collect up to max_paragraphs paragraphs
           - STOP at other table/figure (boundary)
           - Truncate if exceeds max_chars
        3. Return (before_text, after_text)
        """
        pass

    # ==================== SECTION CHUNKS ====================

    async def _create_section_chunk(
        self, 
        block: Dict, 
        doc_id: str, 
        root_section_id: Optional[str] = None,
        parent_section_id: Optional[str] = None,
        local_seq_in_parent: int = 0
    ) -> Dict[str, Any]:
        """
        Create SECTION chunk from block with hierarchy info.
        
        FLOW:
        1. Extract block_id, title, breadcrumb, level
        2. Collect all texts and highlights from content items
        3. Build section_context from breadcrumb
        4. Create section chunk with metadata:
           - root_section_id (Level 1 ancestor)
           - parent_section_id (immediate parent)
           - local_seq_in_parent (order within parent)
        5. Return section chunk
        """
        pass

    # ==================== PARAGRAPH CHUNKS ====================

    async def _create_paragraph_chunk(
        self, 
        item: Dict, 
        doc_id: str, 
        section_id: str, 
        block: Dict,
        root_section_id: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create PARAGRAPH chunk from content item with hierarchy info.
        
        FLOW:
        1. Validate text (not empty, >= 10 chars)
        2. Generate chunk_id
        3. Build section_context from breadcrumb
        4. Extract bbox_info → highlights
        5. Create paragraph chunk with metadata:
           - word_count, char_count
           - sentence_count, sentences_with_bbox
           - root_section_id
        6. Return paragraph chunk
        """
        pass

    # ==================== SENTENCE CHUNKS ====================

    async def _create_sentence_chunk(
        self, 
        sent: Dict, 
        doc_id: str, 
        section_id: str, 
        paragraph_id: str,
        block: Dict,
        root_section_id: Optional[str] = None,
        local_seq_in_para: int = 0
    ) -> Optional[Dict[str, Any]]:
        """
        Create SENTENCE chunk from sentence data with hierarchy info.
        
        FLOW:
        1. Validate text (not empty)
        2. Generate chunk_id
        3. Build section_context from breadcrumb
        4. Extract bbox_info → highlights
        5. Create sentence chunk with metadata:
           - word_count, char_count
           - has_bbox, page_no
           - root_section_id
           - local_seq_in_para (order within paragraph)
        6. Return sentence chunk
        """
        pass

    # ==================== TABLE CHUNKS ====================

    async def _create_table_chunk(
        self, 
        item: Dict, 
        doc_id: str, 
        section_id: str, 
        block: Dict,
        root_section_id: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create TABLE chunk from table content item with hierarchy info.
        
        FLOW:
        1. Validate text (not empty)
        2. Generate chunk_id
        3. Build section_context from breadcrumb
        4. Extract bbox_info → highlights
        5. Create table chunk with metadata:
           - word_count, char_count
           - is_table, page_no
           - root_section_id
        6. Return table chunk
        """
        pass

    # ==================== FIGURE CHUNKS ====================

    async def _create_figure_chunk(
        self, 
        item: Dict, 
        doc_id: str, 
        section_id: str, 
        block: Dict,
        root_section_id: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create FIGURE chunk from figure content item with hierarchy info.
        
        FLOW:
        1. Get text or default "[FIGURE]"
        2. Generate chunk_id
        3. Build section_context from breadcrumb
        4. Extract bbox_info → highlights
        5. Create figure chunk with metadata:
           - word_count, char_count
           - is_figure, has_image, page_no
           - root_section_id
        6. Return figure chunk
        """
        pass

    # ==================== DOCUMENT OVERVIEW ====================

    async def _clean_source_filename(self, filename: str) -> str:
        """
        Clean filename by removing UUID prefix and _clean suffix.
        
        FLOW:
        1. Remove UUID prefix (8-4-4-4-12 pattern)
        2. Remove _clean suffix before extension
        3. Return cleaned filename
        
        Example: 5f0e664c-ff6f-4e8e-9835-0bcd61889181_test_docs_minigpt_clean.pdf
                 → test_docs_minigpt.pdf
        """
        pass

    async def _create_document_overview(
        self, 
        healed_json: Dict, 
        doc_id: str,
        doc_title: Optional[str] = None
    ) -> Optional[Dict[str, Any]]:
        """
        Create document overview chunk with separate filename and title.
        
        FLOW:
        1. Extract raw_filename from metadata
        2. Clean filename (remove UUID prefix and _clean suffix)
        3. Display title = doc_title OR filename
        4. Create document_overview chunk with metadata:
           - filename (always original)
           - title (LLM-detected OR null)
           - is_overview, total_pages
        5. Return overview chunk
        """
        pass

    # ==================== CAPTION DETECTION ====================

    # V27: Separated caption prefixes
    TABLE_CAPTION_PREFIXES = (
        'Tabel ', 'TABEL ', 'tabel ', 'Table ', 'TABLE ', 'table ',
    )
    
    FIGURE_CAPTION_PREFIXES = (
        'Gambar ', 'GAMBAR ', 'gambar ', 'Figure ', 'FIGURE ', 'figure ',
        'Fig ', 'FIG ', 'fig ', 'Fig.', 'FIG.', 'fig.',
        'Grafik ', 'GRAFIK ', 'grafik ', 'Chart ', 'CHART ', 'chart ',
        'Diagram ', 'DIAGRAM ', 'diagram ', 'Image ', 'IMAGE ', 'image ',
    )

    async def _find_table_caption(
        self, 
        content_items: List[Dict], 
        current_table: Dict
    ) -> Optional[str]:
        """
        Find caption paragraph that precedes OR follows a table.
        
        FLOW:
        1. Call _find_table_caption_index()
        2. IF found: return caption text
        3. ELSE: return None
        
        V25: 3-FALLBACK STRATEGY
        Priority 1: Docling label=caption
        Priority 2: Prefix matching (Table 1, Tabel 2)
        Priority 3: Section title fallback (handled in caller)
        """
        pass

    async def _find_table_caption_index(
        self, 
        content_items: List[Dict], 
        current_table: Dict,
        skip_indices: set = None
    ) -> Optional[int]:
        """
        Find the INDEX of caption paragraph for a table.
        
        FLOW:
        1. Find table index in content_items
        2. PRIORITY 1: Check BEFORE table for label=caption (up to 3 items back)
        3. PRIORITY 1: Check AFTER table for label=caption (up to 3 items forward)
        4. PRIORITY 2: Check BEFORE table for prefix matching (TABLE_CAPTION_PREFIXES)
        5. PRIORITY 2: Check AFTER table for prefix matching
        6. Return caption index OR None
        
        V28: DUPLICATE PREVENTION
        - skip_indices: Set of caption indices already used by other tables
        """
        pass

    async def _find_figure_caption(
        self, 
        content_items: List[Dict], 
        current_figure: Dict
    ) -> Optional[str]:
        """
        Find caption paragraph that precedes OR follows a figure.
        Same pattern as _find_table_caption.
        
        FLOW:
        1. Call _find_figure_caption_index()
        2. IF found: return caption text
        3. ELSE: return None
        """
        pass

    async def _find_figure_caption_index(
        self, 
        content_items: List[Dict], 
        current_figure: Dict,
        skip_indices: set = None
    ) -> Optional[int]:
        """
        Find the INDEX of caption paragraph for a figure.
        Same pattern as _find_table_caption_index.
        
        FLOW:
        1. Find figure index in content_items
        2. Check BEFORE figure for prefix matching (FIGURE_CAPTION_PREFIXES)
        3. Check AFTER figure for prefix matching
        4. Return caption index OR None
        
        V28: DUPLICATE PREVENTION
        - skip_indices: Set of caption indices already used by other figures
        """
        pass

    # ==================== TRANSLATION HELPERS ====================

    async def _convert_table_id_to_indonesian(self, table_identifier: str) -> str:
        """
        Convert English table identifier to Indonesian for cross-language search.
        
        FLOW:
        1. Check patterns: "Table" → "Tabel", "TABLE" → "TABEL"
        2. Replace with Indonesian equivalent
        3. Return translated identifier
        
        Examples:
            "Table 1" → "Tabel 1"
            "TABLE 2" → "TABEL 2"
        """
        pass

    async def _convert_figure_id_to_indonesian(self, figure_identifier: str) -> str:
        """
        Convert English figure identifier to Indonesian for cross-language search.
        
        FLOW:
        1. Check patterns:
           - "Figure" → "Gambar"
           - "Fig." → "Gbr."
           - "Chart" → "Grafik"
           - "Image" → "Gambar"
           - "Diagram" → "Diagram" (same)
        2. Replace with Indonesian equivalent
        3. Return translated identifier
        
        Examples:
            "Figure 1" → "Gambar 1"
            "Fig. 2" → "Gbr. 2"
            "Chart 3" → "Grafik 3"
        """
        pass

    # ==================== HELPERS ====================

    async def _build_section_context(self, title: str, breadcrumb: List[str]) -> str:
        """
        Build section context string from breadcrumb.
        
        FLOW:
        1. IF breadcrumb exists:
           - Take last 3 items
           - Join with " > "
           - Append title if not in path
        2. ELIF title exists:
           - Return title
        3. ELSE:
           - Return "Document Content"
        """
        pass


# ==================== BACKWARDS COMPATIBLE ALIAS ====================
ThreeLayerChunker = HierarchicalChunker


# ==================== CONVENIENCE FUNCTION ====================
async def chunk_healed_json(healed_json: Dict[str, Any]) -> Dict[str, Any]:
    """
    Convenience function to chunk a healed JSON document.
    
    FLOW:
    1. Create HierarchicalChunker instance
    2. Call chunk_document()
    3. Return result
    """
    pass
