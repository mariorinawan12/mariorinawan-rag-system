# RAG System - My First Full-Stack AI Project

A chat system where you can upload PDFs and ask questions about them. Built this to learn about RAG development, LLM implementation, frontend development, backend development, and cloud deployment.

🔗 **Try it here**: [https://mariorinawan-rag.pages.dev/](https://mariorinawan-rag.pages.dev/)

---

## What This Does

Upload documents (PDF, Word, PowerPoint, text files) → Ask questions → Get answers with citations. The LLM get data for generation from your documents and answers based on what's actually in them, not just making stuff up.

**Cool features I added:**
- **Clickable citations** - Every answer shows which document/page it came from. Click the citation and boom - PDF viewer opens at that exact page
- **File management UI** - Built a Finder-style interface (like macOS) to organize your documents. Create folders, add tags, set files/folders as favourite.
- **Quality vs Fast mode** - Upload in Knowledge Base = quality mode (Docling + late chunking). Upload in Chat = fast mode first (instant), then quality mode runs in background. Best of both worlds
- **Multiple file formats** - Upload .pdf, .docx, .pptx, .txt (I use LibreOffice to convert everything to PDF first)
- **JIT image analysis** - Documents with images? Images files ?  I save them but only analyze when they appear in search results. Way cheaper than analyzing everything upfront
- **Web search** - If your documents don't have the answer, it searches Google and includes web results
- **Multi-provider LLM** - I use 3 different LLM providers (OpenAI for query rewriting, Groq for image analysis, Grok for main generation). Keeps costs low and avoids rate limits
- **Multi-provider embeddings** - BGE-M3/Jina for quality, OpenAI/Voyage for speed. Pick based on what you need

---

## How I Built This

### The Problem I Tried to Solve

I wanted to tackle the real challenges of document processing for RAG systems. The core problem: how do you reliably process messy, real-world documents (PDFs, Word, PPT, TXT) that often have broken structures, complex layouts, tables, and images - then store them in a way that LLMs can actually retrieve useful information?

I also wanted to explore LLMs beyond just text generation - using them as intelligent tools for structure fixing, query rewriting, and vision processing. The biggest challenge was processing tables and images from PDFs in a cost-efficient way. I used Docling for document understanding, but had to build custom pipelines around it to handle edge cases and optimize for both quality and speed.

### The Architecture

```
Frontend (React)
    ↓
Orchestrator (Node.js) - handles users, files, auth
    ↓
RAG Backend (Python) - document processing, vector search, LLM calls
```

**Why split it?**
- Orchestrator: lightweight, handles users/auth/files
- RAG Backend: orchestrates ML tasks (calls APIs, no local models)

### Tech I Used

**Frontend**
- React 
- Vite 
- Redux 
- PDF.js - for the PDF viewer (clickable citations feature)

**Backend (Orchestrator)**
- Node.js + Express - comfortable with JavaScript
- PostgreSQL - stores user data, documents metadata
- MinIO - file storage 
- JWT - for login tokens

**RAG Backend (Python)**
- FastAPI 
- PostgreSQL with pgvector - stores document chunks as vectors
- **Two ingestion modes** (automatic based on context):
  - **Quality Mode** (Knowledge Base uploads): Docling hierarchical extraction → late chunking (embed full doc, then split vectors) → BGE-M3 (RunPod) or Jina API
  - **Fast Mode** (Chat uploads): Simple extraction → naive chunking (split text, then embed) → OpenAI/Voyage → quality mode runs in background
- **RunPod Serverless** - for quality mode (pay per second, $0 when idle):
  - Docling worker - hierarchical PDF extraction (preserves structure: headings, tables, lists)
  - BGE-M3 worker - late chunking embeddings (1024 dimensions, better context)
- **Multiple LLM providers** (smart routing based on task):
  - OpenAI GPT-4 - query rewriting and utility tasks
  - Groq (Llama Vision) - image analysis (JIT when images appear in results)
  - Grok (xAI) - main answer generation
- **Multiple embedding providers**:
  - BGE-M3 via RunPod - quality mode (1024 dim, late chunking)
  - Jina AI - quality mode alternative (API-based, easier than RunPod, straightforward late chunking)
  - OpenAI/Voyage - fast mode (naive chunking)

**Deployment**
- AWS Lightsail - 2 instances (free tier)
- Cloudflare Pages - hosts the React app (free)
- Docker - so it works the same everywhere
- Nginx - reverse proxy
---

## What I Learned

### Things That Were Hard

1. **Vector Search** - Took me a while to understand how embeddings work. Basically: convert text to numbers, then find similar numbers. Simple concept, tricky implementation.

2. **Streaming Responses** - Making the AI response appear word-by-word like ChatGPT. Had to learn about Server-Sent Events (SSE).

3. **API-Based Architecture** - Instead of loading ML models locally (which eats RAM), I use API calls to RunPod, Jina, OpenAI. This keeps my VPS lightweight (~700MB total) and lets me use powerful models without expensive hardware.

4. **Docling Integration** - This was the hardest part. Docling outputs complex hierarchical JSON with document structure (headings, tables, lists, figures). Had to transform this into a format my chunker service could use - building canonical JSON, healing broken structures, mapping page numbers to chunks, preserving hierarchy, preserving bbox for citation.

5. **Building RunPod Workers** - GitHub Actions can't build large Docker images (timeout + storage limits). Had to spin up an EC2 instance just to build the Docling and BGE-M3 images, then push to Docker Hub. Not ideal but it works.

6. **Late Chunking** - This was mind-bending at first. Instead of splitting text then embedding (naive), you embed the texts first THEN split the vectors into smaller vektors. Preserves way more context but implementing it was tricky. Had to understand how vector splitting works and handle edge cases. Worth it for quality mode though.

7. **Cost** - I combine free API key with paid API key for cost effective system

8. **Deployment** - Localhost works, production breaks. Learned about environment variables, CORS, SSL certificates, and why "it works on my machine" is a meme.

9. **Multiple LLM Providers** - Each provider has different APIs, rate limits, pricing. Had to choose the right one for each task.

10. **Document Conversion** - Converting Word/PowerPoint to PDF isn't as simple as I thought. LibreOffice headless mode works but it's janky. Sometimes formatting breaks. Good enough for now though.

11. **PDF Viewer Integration** - Getting the PDF viewer to open at the exact page from citations was tricky. Had to parse page numbers from chunks and pass them through the whole pipeline. Also handling PDF.js worker threads was confusing at first.

### Things I'm Proud Of

- It actually works! You can access it from internet
- Costs almost nothing to run (free tier + cheap APIs)
- Handles multiple users at the same time
- Has proper authentication
- Streaming responses feel smooth
- **Clickable citations** - Click and jump straight to the source. Took a while to get the PDF viewer working right
- **File management UI** - Spent way too much time making it look like macOS Finder. Worth it though, looks clean
- **Smart ingestion UX** - Chat uploads are fast (fast mode) but quality mode runs in background. Knowledge Base uploads just use quality mode. Took some thinking to get the UX right
- JIT image analysis - saved me a ton of money (only analyze images that users actually ask about)
- Supports multiple file formats - not just PDF, also Word, PowerPoint, text files, and Images
- Multi-provider setup - if one API is down or expensive, I can switch to another. Also helps with rate limits
- Smart routing - different tasks go to different providers automatically (query rewriting → OpenAI, image analysis → Groq, main generation → Grok)

### Things I'd Do Differently

- Over-engineered some parts (did I really need late chunking and docling?)
- Should've written tests (debugging production is scary)
- Should've just use 1 Lightsail instance 
- Stuck on some flow just to achieve better result
- Documentation could be better


---

## Project Structure

```
mario-rag-portfolio/
├── frontend/                    # React app
│   ├── src/
│   │   ├── components/
│   │   │   ├── Chat/           # Chat interface
│   │   │   └── KnowledgeBase/  # Document management
│   │   ├── services/           # API calls
│   │   └── store/              # Redux state
│   └── package.json
│
├── orchestrator/                # Node.js backend
│   ├── app/
│   │   ├── controllers/        # Handle requests
│   │   ├── services/           # Business logic
│   │   ├── middleware/         # Auth, validation
│   │   └── routes/             # API endpoints
│   └── server.js
│
└── engine-showcase/             # Python RAG backend (architecture only)
    ├── app/
    │   ├── pipelines/          # RAG pipeline (ingest → retrieve → generate)
    │   ├── services/           # Document processing, embeddings, search, LLM calls
    │   ├── repositories/       # PostgreSQL queries (store/retrieve vectors)
    │   └── runpod-workers/     # GPU workers (Docling for PDFs, BGE-M3 for embeddings)
    └── main.py
```

**Note**: The `engine-showcase` folder shows the architecture but not the actual implementation (that's private). The live demo uses the real implementation.

---

## How It Works

### 1. Upload Document (Ingest Pipeline)

**Knowledge Base Upload** (Quality Mode - 30-60s):
- User uploads file (.pdf, .docx, .pptx, .txt) in Knowledge Base
- If not PDF → convert to PDF using LibreOffice
- Orchestrator saves to MinIO
- **Docling** (RunPod serverless GPU) extracts text with hierarchical structure
  - Cold start: ~15s (annoying but saves money)
  - Processing: ~20-30s depending on PDF complexity
  - Preserves document structure (section, paragraph, table,  figures)
- **Late chunking** - embed all combined texts from one root section first, then split vectors to become sentence vector.
- Uses BGE-M3 (RunPod) or Jina API
- Store chunks + vectors in PostgreSQL with pgvector
- **Images saved but NOT analyzed yet** (JIT optimization)

**Chat Upload** (Fast Mode → Quality Mode):
- User uploads file in Chat (wants instant response)
- Same upload flow
- **Fast mode first**: Simple PDF extraction → naive chunking (split text first, then embed) → OpenAI/Voyage embeddings (5-10s)
- User can start asking questions immediately
- **Quality mode in background**: Docling hierarchical extraction → late chunking → BGE-M3 (30-60s)
- Quality results replace fast results when ready
- Best of both worlds: instant feedback + quality results

### 2. Ask Question (Retrieval + Generation)
- User types question
- RAG Backend creates embedding for question (using same provider as document)
- **Retrieve**: Search for similar chunks (vector search with pgvector)
- Also does keyword search (PostgreSQL full-text search)
- Combines results and reranks them (Voyage AI reranker)
- **If results include images**: Analyze images NOW with Groq Maverick Vision (JIT - Just In Time)
- **Generate**: Send top chunks + optional image analysis to LLM
- LLM picks the right provider (OpenAI/Groq/Grok) and generates answer
- **Returns answer with citations** - includes document name, page number, chunk ID
- Streams back to user word-by-word (SSE)
- User can click citation → PDF viewer opens at exact page

### 3. Web Search (if activated)
- Search Google via Serper API
- Extract content from top 3 results (Jina Reader)
- Include web content in context for LLM
- LLM generates answer with citations from web sources

---

## Costs

Running this costs me about $0-5/month:
- AWS Lightsail: $0 (free tier, 2 instances)
- Cloudflare Pages: $0 (free tier)
- Domain for backend api dns (mariorag.fun): $2/year
- APIs: ~$3/month (varies with usage)
  - OpenAI: ~$2 (GPT-4.1 mini for quick tasks)
  - Grok: ~$1-2 (Grok 4.1 fast non reasoning for llm generation)
  - Groq: ~$0 (free tier for Maverick Vision, used for image analysis)
  - Jina AI: ~$0 (free 10 millions token) (embeddings + web content extraction) - main embedding provider now
  - Serper: ~$0 (free 2500 websearch) (Google search API)
  - Voyage AI: ~$0 (free 200 millions token) (reranking search results)
  - RunPod Serverless: ~$0.001 for 1 docs

**Why RunPod Serverless?** No warm instances = no idle costs. Cold start sucks (10-20s) but for personal and demo usage its way cheaper than having one warm runpod worker.

**Budget Constraints**: Since this is a portfolio project with limited budget, I had to add daily quotas per user and rate limits on the live demo. Not ideal for UX, but keeps costs manageable.

---

## Challenges & Solutions

### Challenge 1: Cost vs Quality
**Problem**: Loading ML models locally = expensive VPS (8GB+ RAM). Using APIs = recurring costs.
**Solution**: Hybrid approach - use free tiers (Jina 10M tokens, Voyage 200M tokens, Groq for vision free) + serverless (RunPod $0 when idle).

### Challenge 2: Slow PDF Processing
**Problem**: Quality mode takes 30-60 seconds (Docling extraction + late chunking + BGE-M3 embeddings).
**Solution**: Made it context-aware. Upload in Knowledge Base = quality mode (user expects to wait). Upload in Chat = fast mode first (instant response), then quality mode runs in background and replaces it. User gets instant feedback but still gets quality results later.

### Challenge 3: Expensive Web Search API
**Problem**: Jina Search API = minimum 10.000 tokens for 1 url.
**Solution**: Use Serper (free 2500 request) + Jina Reader (can limit token for each url) 

### Challenge 4: Cold Starts
**Problem**: RunPod serverless takes 10-20s to spin up GPU (cold start).
**Solution**: Accept the tradeoff. Cold start = annoying but saves money. But I make two flow for this, right now I use Jina embedding for late chunking process which is faster, but I still have the functionality to switch to Runpod endpoint for late chunking using BGE M3.

### Challenge 5: Image Analysis Costs
**Problem**: Analyzing every image during upload = expensive and slow.
**Solution**: Save images but don't analyze. Only analyze when image appears in search results (JIT - Just In Time). Most images never get queried anyway.

### Challenge 6: Multiple File Formats
**Problem**: Users want to upload Word, PowerPoint, not just PDF.
**Solution**: Convert everything to PDF first using LibreOffice. Then process as normal. Hacky but works.

### Challenge 7: API Costs & Rate Limits
**Problem**: Using only OpenAI = expensive + hit rate limits fast.
**Solution**: Built a router that picks the right provider for each task:
- OpenAI for query rewritting task
- Groq for vision processing task
- Grok for main generation task
- Docling + BGE-M3 / Jina for quality-pipeline (better accuracy)
- PymuPDF + OpenAI / Voyage for fast-pipeline (faster, cheaper)

---

## What's Next

If I had more time, I'd add:
- [ ] Better logging and error message
- [ ] Support for more file types (Excel, CSV, etc.)
- [ ] Support for mobile (currently unusable for mobile device)
- [ ] Admin dashboard (for monitoring user activity)
- [ ] Unit test (currently just black box testing)

---

## Notes

This is my first real full-stack project. I'm sure there are better ways to do things, but I learned a ton building this.

**About this repo**: The frontend and orchestrator code here is the actual codebase, but refactored for the public repo. It may have bugs and might not run locally without issues. The engine code (`engine-showcase/`) is intentionally made as an architecture showcase - not the actual implementation. The live demo at [mariorinawan-rag.pages.dev](https://mariorinawan-rag.pages.dev/) runs the full production version with the real engine code.

If you're a recruiter/interviewer: I'm happy to walk through the code and explain any decisions I made. I know it's not perfect, but I'm proud of what I built and learned.

---

## Author

**Mario Rinawan**

Fresh grad trying to learn new things. Built this to learn and showcase what I can do.

- Live Demo: [https://mariorinawan-rag.pages.dev/](https://mariorinawan-rag.pages.dev/)
- Email: [mariorinawan@gmail.com]
- Phone: 08111474638

---

## License

This is a portfolio project. Feel free to look around and learn from it, but please don't copy it wholesale for your own portfolio.

---

**Thanks for checking out my project!** If you have feedback or suggestions, I'd love to hear them.
