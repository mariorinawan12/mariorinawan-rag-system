"""
Web Search Service - Serper + Jina Reader
==========================================

Cost-optimized web search architecture:
1. Serper.dev - Get Google search results (URLs only)
2. Jina Reader - Scrape content from URLs with token limits



Free tier: 2,500 searches/month (Serper) and 10Million tokens (Jina Reader)
"""
import logging
import httpx
import asyncio
from typing import List, Dict, Any
from app.config import settings

logger = logging.getLogger(__name__)

# Serper API
SERPER_API_URL = "https://google.serper.dev/search"
SERPER_API_KEY = getattr(settings, 'SERPER_API_KEY', None)

# Jina Reader API
JINA_READER_URL = "https://r.jina.ai"
JINA_API_KEY = getattr(settings, 'JINA_API_KEY', None)

# Sites to exclude from search
EXCLUDED_SITES = [
    "youtube.com",
    "tiktok.com",
]


async def _search_serper(query: str, max_results: int = 3) -> List[Dict[str, str]]:
    """
    Search using Serper API to get URLs.
    
    FLOW:
    1. Check SERPER_API_KEY configured
    2. Prepare request:
       - Endpoint: https://google.serper.dev/search
       - Headers: X-API-KEY
       - Payload: {"q": query, "num": max_results}
    3. POST request to Serper
    4. Parse response:
       - Extract "organic" results
       - Filter out video sites (YouTube, TikTok)
       - Return list of {title, url, snippet}
    
    Returns:
        List of {title, url, snippet}
    """
    # if not SERPER_API_KEY:
    #     logger.error("SERPER_API_KEY not set!")
    #     return []
    # 
    # headers = {"X-API-KEY": SERPER_API_KEY, "Content-Type": "application/json"}
    # payload = {"q": query, "num": max_results}
    # 
    # async with httpx.AsyncClient(timeout=10.0) as client:
    #     response = await client.post(SERPER_API_URL, headers=headers, json=payload)
    #     data = response.json()
    #     organic = data.get("organic", [])
    #     
    #     results = []
    #     for item in organic[:max_results]:
    #         url = item.get("link", "")
    #         # Skip video sites
    #         if any(site in url for site in EXCLUDED_SITES):
    #             continue
    #         results.append({"title": item.get("title"), "url": url, "snippet": item.get("snippet")})
    #     
    #     return results
    pass


async def _scrape_with_jina_reader(url: str, max_tokens: int = 3000) -> str:
    """
    Scrape URL content using Jina Reader with token limit.
    
    FLOW:
    1. Prepare Jina Reader request:
       - Endpoint: https://r.jina.ai/{encoded_url}
       - Headers:
         * X-Return-Format: text
         * X-Timeout: 8 seconds
         * X-Max-Tokens: 3000 (limit response size)
         * X-Target-Selector: article, main, .content (focus on main content)
         * X-Remove-Selector: nav, footer, .sidebar, .ads (remove noise)
         * X-Retain-Images: none (text only)
         * Authorization: Bearer {JINA_API_KEY} (optional)
    2. URL encode the target URL
    3. GET request to Jina Reader
    4. Parse response:
       - Extract "data.content"
       - Additional truncation (safety, ~4 chars per token)
    5. Return scraped content
    
    Args:
        url: URL to scrape
        max_tokens: Maximum tokens to return (default 3000)
    
    Returns:
        Scraped content (truncated to max_tokens)
    
    Jina Reader features:
    - Smart content extraction (removes ads, nav, footer)
    - Token limit (cost control)
    - Fast (8s timeout)
    """
    # headers = {
    #     "Accept": "application/json",
    #     "X-Return-Format": "text",
    #     "X-Timeout": "8",
    #     "X-Max-Tokens": str(max_tokens),
    #     "X-Target-Selector": "article, main, .content, #content",
    #     "X-Remove-Selector": "nav, footer, .sidebar, .ads, #comments",
    #     "X-Retain-Images": "none",
    # }
    # 
    # if JINA_API_KEY:
    #     headers["Authorization"] = f"Bearer {JINA_API_KEY}"
    # 
    # import urllib.parse
    # encoded_url = urllib.parse.quote(url, safe='')
    # reader_url = f"{JINA_READER_URL}/{encoded_url}"
    # 
    # async with httpx.AsyncClient(timeout=12.0) as client:
    #     response = await client.get(reader_url, headers=headers)
    #     data = response.json()
    #     content = data.get("data", {}).get("content", "")
    #     
    #     # Additional truncation (safety)
    #     MAX_CHARS = max_tokens * 4
    #     if len(content) > MAX_CHARS:
    #         content = content[:MAX_CHARS] + "\n\n[Content truncated]"
    #     
    #     return content
    pass


async def search_web(
    query: str,
    max_results: int = 3,
    exclude_video_sites: bool = True
) -> Dict[str, Any]:
    """
    Search the web using Serper + Jina Reader.
    
    FLOW:
    1. Call _search_serper(query, max_results)
       - Get list of URLs from Google search
    2. If no results:
       - Return empty results
    3. For each URL (parallel):
       - Call _scrape_with_jina_reader(url, max_tokens=3000)
       - Scrape content with token limit
    4. Build results:
       - Citation number: W-1, W-2, W-3
       - Title, URL, content
       - Use snippet as fallback if scraping failed
    5. Return formatted results
    
    Architecture:
    1. Serper API - Get Google search results (URLs)
    2. Jina Reader - Scrape content from each URL (max 3k tokens each)
    
    Cost per search:
    - Serper: $0.0003
    - Jina Reader: 3 URLs × 3k tokens × $0.02/1M = $0.0006
    - Total: ~$0.0009 per search
    
    Old cost (Jina Search): $0.20 per search
    Savings: 222x cheaper!
    
    Args:
        query: Search query
        max_results: Number of results (default 3, max 3)
        exclude_video_sites: Exclude YouTube, TikTok (default True)
    
    Returns:
        {
            "results": [
                {
                    "citation_number": "W-1",
                    "title": "...",
                    "url": "...",
                    "content": "...",
                    "is_web": True
                }
            ]
        }
    """
    # Enforce max 3 URLs (cost control)
    max_results = min(max_results, 3)
    
    # Step 1: Get URLs from Serper
    # search_results = await _search_serper(query, max_results)
    # if not search_results:
    #     return {"results": []}
    
    # Step 2: Scrape content from each URL in parallel
    # scrape_tasks = [_scrape_with_jina_reader(item["url"], max_tokens=3000) for item in search_results]
    # contents = await asyncio.gather(*scrape_tasks)
    
    # Step 3: Build results
    # results = []
    # for i, (item, content) in enumerate(zip(search_results, contents)):
    #     # Use snippet if scraping failed
    #     if not content or len(content) < 100:
    #         content = item["snippet"]
    #     
    #     results.append({
    #         "citation_number": f"W-{i+1}",
    #         "title": item["title"],
    #         "url": item["url"],
    #         "content": content,
    #         "is_web": True
    #     })
    # 
    # return {"results": results}
    pass


def format_web_context(results: List[Dict[str, Any]]) -> str:
    """
    Format web search results into context string for LLM.
    
    FLOW:
    1. Return empty if no results
    2. For each result:
       - Extract citation_number, title, url, content
       - Format as: [W-1] Title\nURL: ...\nContent: ...
    3. Join all parts with double newline
    4. Return formatted context
    
    Format:
    [W-1] Title: ...
    URL: ...
    Content: ...
    
    [W-2] Title: ...
    URL: ...
    Content: ...
    """
    # if not results:
    #     return ""
    # 
    # parts = []
    # for r in results:
    #     citation = r.get("citation_number", "W-?")
    #     title = r.get("title", "No title")
    #     url = r.get("url", "")
    #     content = r.get("content", "")
    #     
    #     part = f"[{citation}] {title}\nURL: {url}\n{content}"
    #     parts.append(part)
    # 
    # return "\n\n".join(parts)
    pass
