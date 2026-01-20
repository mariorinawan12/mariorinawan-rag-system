"""
Structure Fixer Service - LLM-Powered Section Hierarchy Fixer (SHOWCASE)
=========================================================================

ARCHITECTURE:
- Uses LLM (GPT-4.1-mini) to fix document section hierarchy
- Docling detects heading levels based on font size/style (not semantics)
- LLM understands context and assigns proper parent-child relationships

PROBLEM:
Docling output (wrong):
    PERTEMUAN 14 (level 1)
    Materi A (level 1)  <- Should be level 2
    Materi B (level 1)  <- Should be level 2

LLM fixed:
    PERTEMUAN 14 (level 1, parent: null)
    Materi A (level 2, parent: PERTEMUAN 14)
    Materi B (level 2, parent: PERTEMUAN 14)

OPERATIONS:
- fix_document_structure(): Main entry point
- extract_sections_for_llm(): Prepare section data for LLM
- _call_gpt_for_structure_fix(): Call GPT-4o-mini to fix hierarchy
- apply_structure_fix(): Apply LLM fixes back to healed_json
- compute_root_section_ids(): Compute root section for late chunking
"""
import logging
from typing import Dict, Any, List, Optional, Tuple

logger = logging.getLogger(__name__)


# ============================================================================
# GPT CLIENT FOR STRUCTURE FIXING
# ============================================================================

_gpt_client = None

def _get_gpt_client():
    """
    Get GPT API client for structure fixing.
    
    Uses OpenAI SDK.
    """
    global _gpt_client
    if _gpt_client is None:
        # from openai import OpenAI
        # from app.config import settings
        # _gpt_client = OpenAI(api_key=settings.OPENAI_API_KEY)
        pass
    return _gpt_client


def _call_gpt_for_structure_fix(
    system_instruction: str,
    user_content: str,
    temperature: float = 0,
    max_tokens: int = 16000
) -> Dict[str, Any]:
    """
    Call GPT-4o-mini for structure fixing.
    
    Uses gpt-4o-mini (better reasoning) for fixing document hierarchy.
    
    FLOW:
    1. Get GPT client
    2. Prepare messages (system + user)
    3. Call chat.completions.create() with gpt-4o-mini
    4. Track latency and token usage
    5. Return dict with text, model_used, latency_ms, token_usage
    
    Args:
        system_instruction: System prompt
        user_content: User prompt with section data
        temperature: 0 for deterministic output
        max_tokens: Max response length (16k for large documents)
    
    Returns:
        {
            "text": str,  # LLM response (JSON)
            "model_used": "gpt-4o-mini",
            "latency_ms": int,
            "token_usage": {"prompt": int, "completion": int, "total": int}
        }
    
    PSEUDOCODE:
    
    client = _get_gpt_client()
    messages = [
        {"role": "system", "content": system_instruction},
        {"role": "user", "content": user_content}
    ]
    
    start_time = time.time()
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens,
        response_format={"type": "json_object"}  # Force JSON output
    )
    latency_ms = int((time.time() - start_time) * 1000)
    
    return {
        "text": response.choices[0].message.content,
        "model_used": "gpt-4o-mini",
        "latency_ms": latency_ms,
        "token_usage": {
            "prompt": response.usage.prompt_tokens,
            "completion": response.usage.completion_tokens,
            "total": response.usage.total_tokens
        }
    }
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# MAIN ENTRY POINT
# ============================================================================

async def fix_document_structure(
    healed_json: Dict[str, Any], 
    use_llm: bool = True
) -> Tuple[Dict[str, Any], Optional[str]]:
    """
    Fix document structure using LLM.
    
    FLOW:
    1. Extract section data (title, page, word count, Docling level hint)
    2. Call LLM (GPT-4o-mini) to fix hierarchy
    3. Apply fixes to healed_json (level, parent_id, breadcrumb)
    4. Compute root_section_id for late chunking
    5. Return fixed healed_json + document title
    
    Args:
        healed_json: Output from Docling processor
        use_llm: If False, skip LLM and just compute root_section_ids
    
    Returns:
        Tuple of (healed_json, doc_title):
        - healed_json with fixed structure:
          - block["level"] = correct level (1, 2, 3...)
          - block["parent_id"] = correct parent
          - block["breadcrumb"] = rebuilt
          - block["root_section_id"] = Level 1 ancestor (for late chunking)
        - doc_title: Document title if found, None otherwise
    
    PSEUDOCODE:
    
    # Step 1: Extract section data for LLM
    sections, order_to_id = extract_sections_for_llm(healed_json)
    # Returns: [{"title": "...", "order": 1, "page": 1, "words": 100, "hint": 1}, ...]
    
    # Step 2: Call LLM to fix hierarchy
    if use_llm:
        fixed_sections, doc_title = await call_llm_for_structure_fix(sections, order_to_id)
        # Returns: [{"id": "uuid", "level": 1, "parent_id": null}, ...]
        
        # Step 3: Apply fixes to healed_json
        healed_json = apply_structure_fix(healed_json, fixed_sections)
        # Updates: block["level"], block["parent_id"], block["breadcrumb"]
    
    # Step 4: Compute root_section_id for late chunking
    root_map = compute_root_section_ids(healed_json)
    # Returns: {"block_id": "root_section_id", ...}
    
    for block in healed_json["blocks"]:
        block["root_section_id"] = root_map[block["id"]]
    
    # Step 5: Return fixed healed_json + doc_title
    return healed_json, doc_title
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# SECTION DATA EXTRACTOR
# ============================================================================

def extract_sections_for_llm(
    healed_json: Dict[str, Any]
) -> Tuple[List[Dict[str, Any]], Dict[int, str]]:
    """
    Extract section data for LLM with Docling level hint.
    
    FLOW:
    1. Iterate through blocks
    2. Extract: title, order, page, word count, Docling level hint
    3. Build order_to_id mapping for later conversion
    
    Fields sent to LLM:
    - title: Section title
    - order: Position in document (1-indexed)
    - page: Starting page number (from first content bbox)
    - words: Total word count
    - hint: Docling's detected level (helps LLM make better decisions)
    
    Returns:
        Tuple of (sections_for_llm, order_to_id_mapping)
    
    PSEUDOCODE:
    
    sections = []
    order_to_id = {}
    
    for order, block in enumerate(healed_json["blocks"], start=1):
        # Map order to block id
        order_to_id[order] = block["id"]
        
        # Get page number from first content item with bbox
        page_no = None
        for item in block["content"]:
            if item["bbox_info"]["page_no"]:
                page_no = item["bbox_info"]["page_no"]
                break
        
        # Calculate total word count
        word_count = sum(len(item["text"].split()) for item in block["content"])
        
        # Get Docling level hint
        docling_level = block["docling_level"]
        
        sections.append({
            "title": block["title"],
            "order": order,
            "page": page_no,
            "words": word_count,
            "hint": docling_level
        })
    
    return sections, order_to_id
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# LLM CALL
# ============================================================================

async def call_llm_for_structure_fix(
    sections: List[Dict], 
    order_to_id: Dict[int, str]
) -> Tuple[List[Dict], Optional[str]]:
    """
    Call GPT-4o-mini to fix section hierarchy and extract document title.
    
    FLOW:
    1. Build prompt with section data
    2. Call GPT-4o-mini with temperature=0
    3. Parse JSON response
    4. Map order numbers to block IDs
    5. Validate and handle missing sections
    6. Return fixed sections + document title
    
    LLM returns ORDER numbers (not UUIDs) to prevent hallucination.
    We map order -> id locally after parsing.
    
    Args:
        sections: List of section data (NO id field)
        order_to_id: Mapping from order number to block id
    
    Returns:
        Tuple of (fixed_sections, doc_title):
        - fixed_sections: [{"id": "uuid", "level": 1, "parent_id": "uuid"}, ...]
        - doc_title: Document title if found, None otherwise
    
    PROMPT TEMPLATE:
    ```
    You are a document structure expert. Analyze the section titles and determine the correct hierarchy.
    
    INPUT FIELDS:
    - "title": Section title
    - "order": Position in document
    - "page": Starting page
    - "words": Content word count
    - "hint": Docling's detected level (reference only)
    
    YOUR TASK:
    1. Identify document title (level 0) - usually on page 1
    2. Determine parent-child relationships
    3. Assign levels: 0 for doc title, then 1, 2, 3...
    
    Output JSON only:
    {"doc_title": "..." or null, "sections": [{"order": N, "level": N, "parent_order": N or null}, ...]}
    ```
    
    PSEUDOCODE:
    
    # Step 1: Build prompt
    prompt = STRUCTURE_FIX_PROMPT.format(sections_json=json.dumps(sections))
    
    # Step 2: Call GPT-4o-mini
    result = _call_gpt_for_structure_fix(
        system_instruction="Output valid JSON only, use ORDER numbers not UUIDs",
        user_content=prompt,
        temperature=0,
        max_tokens=16000
    )
    
    # Step 3: Parse JSON response
    raw_sections, doc_title = parse_llm_response(result["text"])
    # Returns: [{"order": 1, "level": 1, "parent_order": null}, ...]
    
    # Step 4: Map order -> id
    fixed_sections = []
    for raw in raw_sections:
        order = raw["order"]
        section_id = order_to_id[order]
        
        parent_order = raw["parent_order"]
        parent_id = order_to_id[parent_order] if parent_order else None
        
        fixed_sections.append({
            "id": section_id,
            "level": raw["level"],
            "parent_id": parent_id
        })
    
    # Step 5: Handle missing sections (LLM might skip some)
    output_orders = {raw["order"] for raw in raw_sections}
    missing_orders = set(order_to_id.keys()) - output_orders
    
    for order in missing_orders:
        fixed_sections.append({
            "id": order_to_id[order],
            "level": 2,  # Default level
            "parent_id": None
        })
    
    # Step 6: Validate doc_title (reject generic titles)
    INVALID_TITLES = ["main content", "document content", "untitled"]
    if doc_title and doc_title.lower() in INVALID_TITLES:
        doc_title = None
    
    return fixed_sections, doc_title
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# APPLY FIX TO HEALED_JSON
# ============================================================================

def apply_structure_fix(
    healed_json: Dict[str, Any], 
    fixed_sections: List[Dict]
) -> Dict[str, Any]:
    """
    Apply LLM-fixed structure back to healed_json.
    
    FLOW:
    1. Build lookup: id -> fixed data
    2. Update block level and parent_id
    3. Rebuild breadcrumb based on new hierarchy
    4. Remove Level 0 blocks (document title)
    
    Updates:
    - block["level"] = fixed level
    - block["parent_id"] = fixed parent_id
    - block["breadcrumb"] = rebuilt based on new hierarchy
    - REMOVES Level 0 blocks (document title) from blocks list
    
    PSEUDOCODE:
    
    # Step 1: Build lookup
    fix_map = {s["id"]: s for s in fixed_sections}
    block_map = {b["id"]: b for b in healed_json["blocks"]}
    
    # Step 2: Find Level 0 blocks (document title)
    level_0_ids = {fix["id"] for fix in fixed_sections if fix["level"] == 0}
    
    # Step 3: Apply fixes and filter out Level 0
    new_blocks = []
    for block in healed_json["blocks"]:
        # Skip Level 0 blocks
        if block["id"] in level_0_ids:
            continue
        
        fix = fix_map[block["id"]]
        
        # Update level and parent_id
        block["level"] = fix["level"]
        block["parent_id"] = fix["parent_id"]
        
        # Rebuild breadcrumb
        block["breadcrumb"] = build_breadcrumb(block["id"], fix_map, block_map)
        
        new_blocks.append(block)
    
    healed_json["blocks"] = new_blocks
    return healed_json
    """
    # PSEUDOCODE: Implementation above
    pass


def build_breadcrumb(
    block_id: str, 
    fix_map: Dict, 
    block_map: Dict
) -> List[str]:
    """
    Build breadcrumb by traversing parent chain.
    
    Skips Level 0 (doc title) - don't include in breadcrumb.
    
    PSEUDOCODE:
    
    breadcrumb = []
    current_id = block_id
    
    while current_id:
        fix = fix_map[current_id]
        
        # Skip Level 0 (doc title)
        if fix["level"] == 0:
            break
        
        block = block_map[current_id]
        breadcrumb.insert(0, block["title"])
        
        current_id = fix["parent_id"]
    
    return breadcrumb
    """
    # PSEUDOCODE: Implementation above
    pass


# ============================================================================
# COMPUTE ROOT_SECTION_ID
# ============================================================================

def compute_root_section_ids(healed_json: Dict[str, Any]) -> Dict[str, str]:
    """
    Compute root_section_id for each block.
    
    root_section_id = the Level 1 ancestor of this block.
    - Level 1: root_section_id = own id
    - Level 2+: root_section_id = nearest Level 1 ancestor
    
    Used for late chunking (groups sentences by root section).
    
    Returns:
        Dict mapping block_id -> root_section_id
    
    PSEUDOCODE:
    
    blocks = healed_json["blocks"]
    block_map = {b["id"]: b for b in blocks}
    
    # Check if we have ANY Level 1 blocks
    level_1_count = sum(1 for b in blocks if b["level"] == 1)
    
    # FALLBACK: If no Level 1, treat all as Level 1 (flat structure)
    if level_1_count == 0:
        for block in blocks:
            block["level"] = 1
    
    root_map = {}
    
    for block in blocks:
        if block["level"] == 1:
            # Level 1 is its own root
            root_map[block["id"]] = block["id"]
        else:
            # Traverse up to find Level 1 ancestor
            current_id = block["id"]
            
            while current_id:
                current_block = block_map[current_id]
                
                if current_block["level"] == 1:
                    root_map[block["id"]] = current_id
                    break
                
                current_id = current_block["parent_id"]
            
            # If no Level 1 found, use own id
            if block["id"] not in root_map:
                root_map[block["id"]] = block["id"]
    
    return root_map
    """
    # PSEUDOCODE: Implementation above
    pass
