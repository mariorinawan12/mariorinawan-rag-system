"""
PDF Processor - SHOWCASE VERSION
Simplified implementation with narrative flow for portfolio demonstration.

This is a SHOWCASE implementation - actual production code uses full Docling library.
"""

# ============== NARRATIVE FLOW ==============
"""
PROCESSING PIPELINE OVERVIEW:

1. EXTRACTION LAYER (PDFExtractor)
   - Load PDF using Docling library
   - Extract raw markdown content
   - Extract metadata (title, author, page count)
   - Extract bounding boxes for all elements (text, tables, figures)
   - Extract word-level coordinates for sentence highlighting
   
2. PARSING LAYER (MarkdownParser)
   - Parse markdown to AST (Abstract Syntax Tree)
   - Identify sections, paragraphs, tables, images
   - Build hierarchical structure
   
3. CANONICALIZATION LAYER (CanonicalBuilder)
   - Convert AST to canonical JSON format
   - Match text with bounding boxes
   - Split paragraphs into sentences
   - Build breadcrumb navigation
   - Attach metadata to each block
   
4. HEALING LAYER (DocumentHealer)
   - Clean text noise (OCR artifacts, special characters)
   - Flatten tables to searchable text
   - Add semantic context
   - Validate completeness
   
5. ORCHESTRATION (PDFProcessor)
   - Coordinate all layers
   - Return final healed JSON with bbox info
"""

# ============== SHOWCASE IMPLEMENTATIONS ==============

class DoclingWordExtractor:
    """
    SHOWCASE: Word-level coordinate extractor
    
    REAL IMPLEMENTATION:
    - Extracts word bounding boxes from Docling parsed pages
    - Converts coordinates from bottom-left to top-left origin
    - Groups words by page number
    - Used for accurate sentence highlighting in PDF viewer
    
    FLOW:
    1. Iterate through Docling result pages
    2. For each page, extract word_cells
    3. Convert bbox coordinates (handle coord_origin)
    4. Store in dict: {page_no: [word_objects]}
    """
    
    def __init__(self):
        self.words_by_page = {}
    
    def extract_from_result(self, docling_result, page_height_cache):
        """
        Extract word-level bounding boxes from Docling result.
        
        Returns: Dict[page_no, List[word_dict]]
        where word_dict = {
            "text": str,
            "bbox": {left, top, right, bottom, width, height},
            "page_no": int
        }
        """
        # PSEUDOCODE:
        # for each page in docling_result.pages:
        #     for each word_cell in page.parsed_page.word_cells:
        #         extract text and bbox
        #         convert coordinates (bottom-left → top-left)
        #         append to words_by_page[page_no]
        # return words_by_page
        
        return self.words_by_page


class SentenceSplitter:
    """
    SHOWCASE: Intelligent sentence splitter
    
    REAL IMPLEMENTATION:
    - Uses spaCy NLP library for accurate sentence boundary detection
    - Handles abbreviations (Dr., Fig., et al.)
    - Falls back to regex if spaCy unavailable
    
    FLOW:
    1. Try spaCy sentence tokenization (most accurate)
    2. If spaCy fails, use regex with abbreviation protection
    3. Return list of sentence strings
    """
    
    @staticmethod
    def split(text):
        """
        Split text into sentences.
        
        Returns: List[str] - list of sentence strings
        """
        # PSEUDOCODE:
        # if spacy_available:
        #     doc = nlp(text)
        #     return [sent.text for sent in doc.sents]
        # else:
        #     protect abbreviations (Dr. → Dr<DOT>)
        #     split on sentence boundaries (.!?)
        #     restore abbreviations
        #     return sentences
        
        return []


class WordSentenceMatcher:
    """
    SHOWCASE: Match sentences to word-level bounding boxes
    
    REAL IMPLEMENTATION:
    - Takes paragraph text and word coordinates
    - Splits paragraph into sentences
    - For each sentence, finds matching words
    - Computes union bbox for sentence highlighting
    
    FLOW:
    1. Get all words in paragraph region (filter by bbox)
    2. Split paragraph into sentences with char offsets
    3. For each sentence:
       a. Find matching words using text alignment
       b. Compute union bbox from matched words
       c. Attach bbox to sentence
    4. Return sentences with bbox_info
    """
    
    def __init__(self, words_by_page):
        self.words_by_page = words_by_page
    
    def match_sentences_with_text(self, paragraph_text, paragraph_page_no, segment_bboxes=None):
        """
        Match sentences in paragraph to word-level bboxes.
        
        Returns: List[sentence_dict]
        where sentence_dict = {
            "type": "sentence",
            "text": str,
            "bbox_info": {page_no, bbox} or None,
            "match_confidence": float
        }
        """
        # PSEUDOCODE:
        # 1. Get paragraph bbox from segment_bboxes
        # 2. Filter words within paragraph bbox
        # 3. Split paragraph into sentences with offsets
        # 4. For each sentence:
        #    - Find matching words using text alignment
        #    - Compute union bbox
        #    - Attach bbox_info
        # 5. Return sentences with bbox
        
        return []


class BBoxMatcher:
    """
    SHOWCASE: Match text content to bounding boxes
    
    REAL IMPLEMENTATION:
    - Indexes all elements with bboxes for fast lookup
    - Matches paragraphs/tables to their visual location
    - Handles partial matches and fuzzy matching
    
    FLOW:
    1. Build text index from elements_with_bbox
    2. For text lookup:
       a. Try exact match (first 50 chars)
       b. Try prefix match (first 30 chars)
       c. Try substring match
    3. For table lookup:
       a. Extract numeric values from table
       b. Match against table elements by numeric overlap
    4. Return matched element with bbox
    """
    
    def __init__(self, elements_with_bbox):
        self.elements = elements_with_bbox or []
        self.text_index = {}
        
        # Build index for fast lookup
        # for elem in elements:
        #     key = elem["text"][:50].lower()
        #     text_index[key] = elem
    
    def find_bbox(self, text):
        """
        Find bbox for text content.
        
        Returns: element_dict or None
        where element_dict = {
            "text": str,
            "page_no": int,
            "bbox": {left, top, right, bottom, width, height},
            "segment_bboxes": List[segment_dict]
        }
        """
        # PSEUDOCODE:
        # 1. Try exact match in text_index
        # 2. Try prefix match (first 30 chars)
        # 3. Try substring match
        # 4. Return matched element or None
        
        return None
    
    def find_bbox_for_table_content(self, table_text):
        """
        Find bbox for table by matching numeric values.
        
        Returns: element_dict or None
        """
        # PSEUDOCODE:
        # 1. Extract numeric values from table_text
        # 2. For each table element:
        #    - Count matching numbers
        #    - Score = matches * 5
        # 3. Return best match if score >= 5
        # 4. Return None if no good match
        
        return None


class PDFExtractor:
    """
    SHOWCASE: Main extraction engine using Docling
    
    REAL IMPLEMENTATION:
    - Initializes Docling DocumentConverter with pipeline options
    - Extracts markdown, metadata, bboxes, words, images
    - Handles coordinate conversion (bottom-left → top-left)
    
    FLOW:
    1. Initialize Docling converter with options:
       - do_ocr = False (use native text)
       - do_table_structure = True
       - generate_parsed_pages = True (for word extraction)
       - generate_picture_images = True (for Vision API)
    
    2. Convert PDF:
       - result = converter.convert(pdf_path)
       - markdown = result.document.export_to_markdown()
       - metadata = result.document.origin (title, author, pages)
    
    3. Extract elements with bboxes:
       - Iterate result.document.iterate_items()
       - For each item (text, table, figure):
         * Get text content
         * Get bbox from item.prov
         * Convert coordinates
         * Store in elements_with_bbox
    
    4. Extract word-level coordinates:
       - Use DoclingWordExtractor
       - words_by_page = extractor.extract_from_result(result)
    
    5. Return: (markdown, metadata, elements_bbox, words_by_page, docling_result)
    """
    
    def __init__(self):
        # Initialize Docling converter
        # pipeline_options = PdfPipelineOptions(
        #     do_ocr=False,
        #     do_table_structure=True,
        #     generate_parsed_pages=True,
        #     generate_picture_images=True
        # )
        # self.converter = DocumentConverter(format_options={...})
        # self.word_extractor = DoclingWordExtractor()
        pass
    
    def extract_with_bbox(self, pdf_path):
        """
        Extract all content from PDF with bounding boxes.
        
        Returns: (markdown, metadata, elements_bbox, words_by_page, docling_result)
        """
        # PSEUDOCODE:
        # 1. Convert PDF with Docling
        # 2. Export to markdown
        # 3. Extract metadata
        # 4. Build page_height_cache for coordinate conversion
        # 5. Iterate items and extract bboxes:
        #    - TextItem → paragraph with bbox
        #    - TableItem → table with bbox
        #    - PictureItem → figure with bbox + image_base64
        # 6. Extract word-level coordinates
        # 7. Return all extracted data
        
        return ("", {}, [], {}, None)


class MarkdownParser:
    """
    SHOWCASE: Markdown to AST parser
    
    REAL IMPLEMENTATION:
    - Uses markdown-it-py library
    - Parses markdown to token stream
    - Builds hierarchical AST
    
    FLOW:
    1. Parse markdown to tokens
    2. Build AST by walking tokens:
       - heading_open → create section node
       - paragraph_open → create paragraph node
       - table_open → create table node
       - inline → add text content
    3. Return AST tree structure
    """
    
    def __init__(self):
        # self.md = MarkdownIt("commonmark")
        # self.md.use(table_plugin)
        pass
    
    def parse_to_ast(self, markdown):
        """
        Parse markdown to Abstract Syntax Tree.
        
        Returns: AST dict = {
            "type": "document",
            "children": [section_nodes, paragraph_nodes, ...]
        }
        """
        # PSEUDOCODE:
        # tokens = self.md.parse(markdown)
        # ast = {"type": "document", "children": []}
        # stack = [ast]
        # 
        # for token in tokens:
        #     if token.type == "heading_open":
        #         create section node
        #         push to stack
        #     elif token.type == "paragraph_open":
        #         create paragraph node
        #         push to stack
        #     elif token.type == "inline":
        #         add text to current node
        #     elif token.type ends with "_close":
        #         pop from stack
        # 
        # return ast
        
        return {"type": "document", "children": []}


class CanonicalBuilder:
    """
    SHOWCASE: Build canonical JSON structure
    
    REAL IMPLEMENTATION:
    - Converts AST or Docling native structure to canonical format
    - Matches text with bounding boxes
    - Splits paragraphs into sentences
    - Builds breadcrumb navigation
    
    CANONICAL FORMAT:
    {
        "doc_id": str,
        "metadata": {title, author, page_count, ...},
        "blocks": [
            {
                "id": uuid,
                "type": "section",
                "level": int,
                "title": str,
                "breadcrumb": [str],
                "parent_id": uuid or None,
                "content": [
                    {
                        "type": "paragraph",
                        "text": str,
                        "bbox_info": {page_no, bbox},
                        "sentences": [
                            {
                                "type": "sentence",
                                "text": str,
                                "bbox_info": {page_no, bbox}
                            }
                        ]
                    },
                    {
                        "type": "table",
                        "text": str (markdown),
                        "bbox_info": {page_no, bbox}
                    },
                    {
                        "type": "figure",
                        "text": str (caption),
                        "bbox_info": {page_no, bbox},
                        "image_base64": str
                    }
                ],
                "word_count": int,
                "char_count": int
            }
        ]
    }
    
    FLOW:
    1. Initialize with doc_id, metadata, bbox_lookup, sentence_matcher
    2. Walk Docling native structure (preferred) or AST:
       - SectionHeaderItem → create new section block
       - TextItem → add paragraph to current section
       - TableItem → add table to current section
       - PictureItem → add figure to current section
    3. For each content item:
       - Match with bbox using BBoxMatcher
       - Split paragraphs into sentences using WordSentenceMatcher
       - Update word_count and char_count
    4. Return canonical JSON
    """
    
    def __init__(self, doc_id, metadata, elements_bbox=None, words_by_page=None):
        self.doc_id = doc_id
        self.metadata = metadata
        self.blocks = []
        self.current_breadcrumb = []
        self.bbox_lookup = BBoxMatcher(elements_bbox) if elements_bbox else None
        self.sentence_matcher = WordSentenceMatcher(words_by_page) if words_by_page else None
    
    def build_from_docling(self, docling_result):
        """
        Build canonical JSON from Docling native structure.
        
        This is MORE ACCURATE than markdown parsing because:
        - Docling correctly identifies SectionHeaderItem vs TextItem
        - export_to_markdown() sometimes loses section headers
        - Native structure preserves hierarchy information
        
        Returns: canonical_json dict
        """
        # PSEUDOCODE:
        # self.blocks = []
        # self.current_breadcrumb = []
        # 
        # for item, level in docling_result.document.iterate_items():
        #     item_type = type(item).__name__
        #     
        #     if item_type == "SectionHeaderItem":
        #         # Create new section
        #         update breadcrumb
        #         create Section object
        #         append to blocks
        #     
        #     elif item_type == "TextItem":
        #         # Add paragraph to current section
        #         ensure section exists
        #         match bbox with bbox_lookup
        #         split into sentences with sentence_matcher
        #         append to current section.content
        #     
        #     elif item_type == "TableItem":
        #         # Add table to current section
        #         export table to markdown
        #         match bbox
        #         append to current section.content
        #     
        #     elif item_type == "PictureItem":
        #         # Add figure to current section
        #         extract caption
        #         match bbox
        #         get image_base64 from bbox_lookup
        #         append to current section.content
        #     
        #     elif item_type == "ListItem":
        #         # Treat as paragraph with is_list_item flag
        #         same as TextItem processing
        # 
        # return {
        #     "doc_id": self.doc_id,
        #     "metadata": self.metadata,
        #     "blocks": self.blocks,
        #     "processing_stats": {...}
        # }
        
        return {}


class DocumentHealer:
    """
    SHOWCASE: Clean and enhance extracted content
    
    REAL IMPLEMENTATION:
    - Cleans OCR artifacts and noise
    - Flattens tables to searchable text
    - Adds semantic context
    - Validates completeness
    
    FLOW:
    1. For each block:
       - Clean text noise (special chars, OCR artifacts)
       - For tables: flatten to narrative text
       - Add semantic context (breadcrumb + title)
       - Preserve bbox_info and sentences
    2. Return healed JSON
    """
    
    @staticmethod
    def clean_text_noise(text):
        """
        Remove OCR artifacts and normalize text.
        
        Examples:
        - "lanT5" → "Flan-T5"
        - "∗∗∗" → ""
        - "<unk>" → ""
        - Multiple spaces → single space
        """
        # PSEUDOCODE:
        # text = fix_common_ocr_errors(text)
        # text = remove_special_chars(text)
        # text = normalize_whitespace(text)
        # return text.strip()
        
        return text
    
    def flatten_table(self, table_text):
        """
        Convert markdown table to searchable narrative text.
        
        Example:
        | Name | Age | City |
        |------|-----|------|
        | John | 25  | NYC  |
        
        →
        "The Name is John. The Age is 25. The City is NYC"
        """
        # PSEUDOCODE:
        # 1. Parse table rows
        # 2. Extract headers
        # 3. For each data row:
        #    - Create narrative: "The {header} is {value}"
        # 4. Join with " | "
        # return narrative_text
        
        return ""
    
    def heal(self, canonical_json):
        """
        Clean and enhance canonical JSON.
        
        Returns: healed_json dict
        """
        # PSEUDOCODE:
        # healed_blocks = []
        # 
        # for block in canonical_json["blocks"]:
        #     healed_content = []
        #     
        #     for item in block["content"]:
        #         # Clean text
        #         text = clean_text_noise(item["text"])
        #         
        #         # Create healed item
        #         healed_item = {
        #             "type": item["type"],
        #             "text": text,
        #             "bbox_info": item.get("bbox_info"),
        #             "sentences": item.get("sentences")
        #         }
        #         
        #         # For tables: add searchable representation
        #         if item["type"] == "table":
        #             healed_item["searchable_representation"] = flatten_table(text)
        #         
        #         healed_content.append(healed_item)
        #     
        #     # Add semantic context
        #     block["content"] = healed_content
        #     block["semantic_context"] = f"Context: {breadcrumb} | Title: {title}"
        #     healed_blocks.append(block)
        # 
        # return {
        #     ...canonical_json,
        #     "blocks": healed_blocks,
        #     "status": "healed"
        # }
        
        return canonical_json


class PDFProcessor:
    """
    SHOWCASE: Main orchestrator
    
    REAL IMPLEMENTATION:
    - Coordinates all processing layers
    - Returns final healed JSON with bbox info
    
    FLOW:
    1. Extract: PDFExtractor.extract_with_bbox()
    2. Build: CanonicalBuilder.build_from_docling()
    3. Heal: DocumentHealer.heal()
    4. Return: healed JSON + elements_bbox
    """
    
    def __init__(self):
        self.extractor = PDFExtractor()
        self.parser = MarkdownParser()
        self.healer = DocumentHealer()
    
    def process_with_bbox(self, pdf_path):
        """
        Process PDF to healed JSON with bounding boxes.
        
        Returns: {
            "id": file_hash,
            "raw": markdown,
            "can": canonical_json,
            "heal": healed_json,
            "elements_bbox": List[element_dict],
            "words_by_page": Dict[page_no, List[word_dict]]
        }
        """
        # PSEUDOCODE:
        # 1. Extract with Docling
        # markdown, metadata, elements_bbox, words_by_page, docling_result = extractor.extract_with_bbox(pdf_path)
        # 
        # 2. Build canonical JSON
        # canonical = CanonicalBuilder(...).build_from_docling(docling_result)
        # 
        # 3. Heal JSON
        # healed = healer.heal(canonical)
        # 
        # 4. Return all data
        # return {
        #     "id": file_hash,
        #     "raw": markdown,
        #     "can": canonical,
        #     "heal": healed,
        #     "elements_bbox": elements_bbox,
        #     "words_by_page": words_by_page
        # }
        
        return {}


# ============== SINGLETON PATTERN ==============

_global_processor_instance = None

def get_global_processor():
    """
    Get or create global PDFProcessor instance (Singleton pattern).
    
    Why Singleton?
    - Docling initialization is expensive (~2-3 seconds)
    - Reuse same instance across multiple requests
    - Save memory and startup time
    """
    global _global_processor_instance
    if _global_processor_instance is None:
        _global_processor_instance = PDFProcessor()
    return _global_processor_instance


def process_pdf_to_healed_with_bbox(pdf_path):
    """
    Main entry point for PDF processing.
    
    Args:
        pdf_path: Path to PDF file
    
    Returns:
        (healed_json, elements_bbox)
    """
    processor = get_global_processor()
    result = processor.process_with_bbox(pdf_path)
    return result["heal"], result["elements_bbox"]


# ============== USAGE EXAMPLE ==============

if __name__ == "__main__":
    """
    Example usage:
    
    $ python pdf_processor.py sample.pdf
    
    Output:
    - healed_json: Canonical JSON with cleaned text, bboxes, sentences
    - elements_bbox: List of all elements with bounding boxes
    
    The healed JSON is then:
    1. Chunked by chunker service
    2. Embedded by embedding service
    3. Stored in PostgreSQL with pgvector
    4. Used for RAG retrieval with sentence-level highlighting
    """
    import sys
    if len(sys.argv) < 2:
        print("Usage: python pdf_processor.py <pdf_path>")
        sys.exit(1)
    
    healed_json, elements_bbox = process_pdf_to_healed_with_bbox(sys.argv[1])
    print(f"✅ Success! Processed {len(healed_json['blocks'])} blocks")
