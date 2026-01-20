"""
RunPod Serverless Client - Dual Endpoint Architecture (SHOWCASE)
=================================================================

ARCHITECTURE:
Two separate RunPod endpoints for different workloads:
1. INGEST Endpoint: Late chunking + batch embedding (GPU)
2. DOCLING Endpoint: PDF processing (Docling layout detection)

WHY RUNPOD?
- Late chunking: Span-based pooling on GPU (fast, accurate)
- Docling: Heavy PDF processing (layout detection, table extraction)

CLIENTS:
1. RunPodIngestClient: Late chunking, batch embedding
2. RunPodDoclingClient: PDF processing (Docling)

USAGE:
```python
from app.clients.runpod_client import runpod_ingest_client, runpod_docling_client

# Late chunking
vectors = await runpod_ingest_client.late_chunk(paragraph, sentences)

# Batch embedding (section contexts)
embeddings = await runpod_ingest_client.embed_batch(["3.2 Methodology", "4. Limitations"])

# PDF processing
healed_json, elements_bbox = await runpod_docling_client.process_pdf(pdf_bytes)
```

This is a SHOWCASE version - implementation replaced with FLOW descriptions.
"""
import logging
from typing import Dict, Any, List, Tuple

logger = logging.getLogger(__name__)


# ============================================================================
# 1. RUNPOD INGEST CLIENT - Late Chunking + Batch Embedding
# ============================================================================

class RunPodIngestClient:
    """
    Client for RunPod INGEST Endpoint.
    
    HANDLES:
    - late_chunk: Span-based pooling for single paragraph
    - late_chunk_batch: Batch processing for multiple paragraphs
    - embed_batch: Standard document embedding (section contexts)
    
    WHY GPU?
    - Late chunking: Complex span-based pooling (faster on GPU)
    - Batch embedding: Process many section contexts at once
    
    TIMEOUT: 120 seconds (heavy workload)
    """
    
    def __init__(self):
        """
        Initialize INGEST client.
        
        FLOW:
        1. Load API key and endpoint ID from settings
        2. Build base URL: https://api.runpod.ai/v2/{endpoint_id}
        3. Build headers with Authorization Bearer token
        4. Set timeout to 120 seconds
        5. Log warning if not configured
        
        PSEUDOCODE:
        
        from app.config import settings
        
        self.api_key = settings.RUNPOD_API_KEY
        self.endpoint_id = settings.RUNPOD_INGEST_ENDPOINT_ID
        self.timeout = 120
        
        if not self.api_key or not self.endpoint_id:
            logger.warning("RunPod INGEST endpoint not configured")
        
        self.base_url = f"https://api.runpod.ai/v2/{self.endpoint_id}"
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        """
        pass

    async def _post_sync(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Send sync request to RunPod (wait for result).
        
        FLOW:
        1. Build URL: {base_url}/runsync
        2. Wrap payload in {"input": payload} if needed
        3. POST with aiohttp:
           - Headers: Authorization Bearer
           - Timeout: 120 seconds
           - Max retries: 3 (with exponential backoff)
        4. Parse response:
           - Check status code (200 = success)
           - Extract output from response
           - Handle errors (retry or raise)
        5. Return response data
        
        RETRY LOGIC:
        - Attempt 1: Wait 2s
        - Attempt 2: Wait 4s
        - Attempt 3: Wait 8s
        - After 3 attempts: Raise exception
        
        PSEUDOCODE:
        
        url = f"{self.base_url}/runsync"
        max_retries = 3
        retry_delay = 2
        
        for attempt in range(max_retries):
            async with aiohttp.ClientSession() as session:
                try:
                    if "input" not in payload:
                        payload = {"input": payload}
                    
                    async with session.post(url, json=payload, headers=self.headers, timeout=self.timeout) as resp:
                        if resp.status != 200:
                            text = await resp.text()
                            raise Exception(f"RunPod Error: {text}")
                        
                        data = await resp.json()
                        
                        if "error" in data:
                            raise Exception(f"RunPod Job Error: {data['error']}")
                        
                        output = data.get("output", {})
                        if output == [] or output == {}:
                            if attempt < max_retries - 1:
                                await asyncio.sleep(retry_delay)
                                retry_delay *= 2
                                continue
                        
                        return data
                
                except asyncio.TimeoutError:
                    if attempt < max_retries - 1:
                        await asyncio.sleep(retry_delay)
                        retry_delay *= 2
                        continue
                    raise Exception("RunPod request timed out")
                except Exception as e:
                    if attempt < max_retries - 1:
                        await asyncio.sleep(retry_delay)
                        retry_delay *= 2
                        continue
                    raise
        
        raise Exception("RunPod request failed after all retries")
        """
        pass

    async def check_health(self) -> bool:
        """
        Check INGEST endpoint health.
        
        FLOW:
        1. Send health_check action
        2. Check if response status == "ok"
        3. Return True/False
        
        PSEUDOCODE:
        
        try:
            payload = {"action": "health_check"}
            result = await self._post_sync(payload)
            return result.get("output", {}).get("status") == "ok"
        except:
            return False
        """
        pass

    async def warmup(self) -> None:
        """
        Send warmup request to INGEST endpoint.
        
        PURPOSE: Wake up serverless worker (cold start mitigation)
        
        FLOW:
        1. Build URL: {base_url}/run (async, don't wait)
        2. Send health_check action
        3. Timeout: 5 seconds (fire and forget)
        4. Log success/failure
        
        PSEUDOCODE:
        
        try:
            url = f"{self.base_url}/run"
            payload = {"input": {"action": "health_check"}}
            
            logger.info("Warming up INGEST endpoint...")
            async with aiohttp.ClientSession() as session:
                async with session.post(url, json=payload, headers=self.headers, timeout=5) as resp:
                    if resp.status == 200:
                        logger.info("INGEST warmup sent")
        except Exception as e:
            logger.warning(f"INGEST warmup failed: {e}")
        """
        pass

    async def embed_batch(self, texts: List[str], is_query: bool = False) -> List[List[float]]:
        """
        Batch embedding for documents (section contexts).
        
        FLOW:
        1. Build payload:
           - action: "embed_batch"
           - texts: List of section context strings
           - is_query: False (document mode)
        2. Send to RunPod via _post_sync()
        3. Extract embeddings from output
        4. Return list of vectors
        
        Used for: Section context embedding (section_vector column)
        Example: ["3.2 Methodology", "4. Limitations", "5.1 Results"]
        
        PSEUDOCODE:
        
        payload = {
            "action": "embed_batch",
            "texts": texts,
            "is_query": is_query
        }
        data = await self._post_sync(payload)
        output = data.get("output", {})
        return output.get("embeddings", [])
        """
        pass

    async def late_chunk(
        self, 
        paragraph_text: str, 
        sentence_texts: List[str], 
        prefix_len: int = 0
    ) -> List[List[float]]:
        """
        Late chunk: Server-side span-based pooling.
        
        FLOW:
        1. Build payload:
           - action: "late_chunk"
           - paragraph_text: Full paragraph (may include section prefix)
           - sentence_texts: Original sentence texts
           - prefix_len: Length of prefix for offset adjustment
        2. Send to RunPod
        3. RunPod worker:
           - Tokenizes paragraph with offset_mapping
           - Finds sentence positions in paragraph
           - Maps char spans to token spans
           - Pools tokens for each sentence
           - Normalizes vectors
        4. Extract vectors from output
        5. Return list of sentence vectors
        
        Args:
            paragraph_text: Full paragraph (may include prefix)
            sentence_texts: Original sentence texts (without prefix)
            prefix_len: Length of prefix added to paragraph
        
        Returns:
            List of vectors (one per sentence, 1024 dim)
        
        PSEUDOCODE:
        
        payload = {
            "action": "late_chunk",
            "paragraph_text": paragraph_text,
            "sentence_texts": sentence_texts,
            "prefix_len": prefix_len
        }
        data = await self._post_sync(payload)
        output = data.get("output", {})
        return output.get("vectors", [])
        """
        pass

    async def late_chunk_batch(self, paragraphs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Batch late chunk: Process multiple paragraphs in one request.
        
        FLOW:
        1. Build payload:
           - action: "late_chunk_batch"
           - paragraphs: List of {
               "paragraph_text": str,
               "sentence_texts": List[str],
               "section_context": str
             }
        2. Send to RunPod
        3. RunPod worker:
           - Processes all paragraphs in parallel
           - Returns results in same order
        4. Extract results from output
        5. Return list of results
        
        Args:
            paragraphs: List of paragraph dicts
        
        Returns:
            List of results: [{
                "vectors": List[List[float]],
                "paragraph_id": str
            }, ...]
        
        PSEUDOCODE:
        
        payload = {
            "action": "late_chunk_batch",
            "paragraphs": paragraphs
        }
        data = await self._post_sync(payload)
        output = data.get("output", {})
        return output.get("results", [])
        """
        pass


# ============================================================================
# 2. RUNPOD DOCLING CLIENT - PDF Processing
# ============================================================================

class RunPodDoclingClient:
    """
    Client for RunPod DOCLING Endpoint.
    
    HANDLES:
    - PDF processing: Docling layout detection, table structure extraction
    
    INPUT: PDF bytes (base64 encoded)
    OUTPUT: (healed_json, elements_bbox) - EXACT SAME as local pdf_processor
    
    TIMEOUT: 300 seconds (5 minutes for large PDFs)
    """
    
    def __init__(self):
        """
        Initialize DOCLING client.
        
        FLOW:
        1. Load API key and endpoint ID from settings
        2. Build base URL: https://api.runpod.ai/v2/{endpoint_id}
        3. Build headers with Authorization Bearer token
        4. Set timeout to 300 seconds (5 minutes)
        5. Log warning if not configured
        
        PSEUDOCODE:
        
        from app.config import settings
        
        self.api_key = settings.RUNPOD_API_KEY
        self.endpoint_id = settings.RUNPOD_DOCLING_ENDPOINT_ID
        self.timeout = 300
        
        if not self.api_key or not self.endpoint_id:
            logger.warning("RunPod DOCLING endpoint not configured")
            self.base_url = None
            self.headers = {}
        else:
            self.base_url = f"https://api.runpod.ai/v2/{self.endpoint_id}"
            self.headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
        """
        pass

    def is_configured(self) -> bool:
        """
        Check if Docling endpoint is configured.
        
        FLOW:
        1. Check if endpoint_id and api_key exist
        2. Return True/False
        
        PSEUDOCODE:
        
        return bool(self.endpoint_id and self.api_key)
        """
        pass

    async def _post_sync(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """
        Send sync request to RunPod Docling endpoint.
        
        FLOW: Same as IngestClient._post_sync but with:
        - Longer timeout (300s for large PDFs)
        - Fewer retries (2 instead of 3)
        - Longer retry delay (5s instead of 2s)
        
        PSEUDOCODE:
        
        if not self.base_url:
            raise Exception("RunPod DOCLING endpoint not configured")
        
        url = f"{self.base_url}/runsync"
        max_retries = 2
        retry_delay = 5
        
        for attempt in range(max_retries):
            async with aiohttp.ClientSession() as session:
                try:
                    if "input" not in payload:
                        payload = {"input": payload}
                    
                    logger.info(f"Sending PDF to RunPod Docling (attempt {attempt+1})...")
                    
                    async with session.post(url, json=payload, headers=self.headers, timeout=self.timeout) as resp:
                        if resp.status != 200:
                            text = await resp.text()
                            raise Exception(f"RunPod Error: {text}")
                        
                        data = await resp.json()
                        
                        if "error" in data:
                            raise Exception(f"RunPod Job Error: {data['error']}")
                        
                        return data
                
                except asyncio.TimeoutError:
                    if attempt < max_retries - 1:
                        await asyncio.sleep(retry_delay)
                        continue
                    raise Exception("Docling request timed out")
                except Exception as e:
                    if attempt < max_retries - 1:
                        await asyncio.sleep(retry_delay)
                        continue
                    raise
        
        raise Exception("Docling request failed")
        """
        pass

    async def check_health(self) -> bool:
        """
        Check DOCLING endpoint health.
        
        FLOW:
        1. Check if configured
        2. Send health_check action
        3. Check if response status == "ok"
        4. Return True/False
        
        PSEUDOCODE:
        
        if not self.is_configured():
            return False
        try:
            payload = {"action": "health_check"}
            result = await self._post_sync(payload)
            return result.get("output", {}).get("status") == "ok"
        except:
            return False
        """
        pass

    async def process_pdf(self, pdf_bytes: bytes) -> Tuple[Dict, List]:
        """
        Process PDF via RunPod Docling worker.
        
        FLOW:
        1. Encode PDF to base64
        2. Build payload:
           - action: "process_pdf"
           - pdf: base64 string
        3. Send to RunPod
        4. RunPod worker:
           - Decodes PDF
           - Runs Docling layout detection
           - Extracts tables, figures, text blocks
           - Returns healed_json + elements_bbox
        5. Extract healed_json and elements_bbox from output
        6. Return tuple
        
        Args:
            pdf_bytes: Raw PDF file bytes
        
        Returns:
            Tuple of (healed_json, elements_bbox)
            - healed_json: Document structure with blocks
            - elements_bbox: Bounding boxes for all elements
        
        PSEUDOCODE:
        
        import base64
        
        pdf_base64 = base64.b64encode(pdf_bytes).decode('utf-8')
        
        payload = {
            "action": "process_pdf",
            "pdf": pdf_base64
        }
        
        logger.info(f"Sending PDF to RunPod Docling ({len(pdf_bytes)//1024}KB)...")
        
        data = await self._post_sync(payload)
        output = data.get("output", {})
        
        if "error" in output:
            raise Exception(f"Docling processing failed: {output['error']}")
        
        healed_json = output.get("healed_json", {})
        elements_bbox = output.get("elements_bbox", [])
        
        logger.info(f"RunPod Docling complete: {len(healed_json.get('blocks', []))} blocks")
        
        return healed_json, elements_bbox
        """
        pass


# ============================================================================
# GLOBAL INSTANCES
# ============================================================================

runpod_ingest_client = RunPodIngestClient()
runpod_docling_client = RunPodDoclingClient()
