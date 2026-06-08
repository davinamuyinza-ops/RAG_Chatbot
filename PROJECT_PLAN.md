# RAG Chatbot — Project Plan

A portfolio-quality Retrieval-Augmented Generation (RAG) chatbot that answers
questions grounded in **website content** and **PDF documents**, with citations
back to the source.

**Stack:** OpenAI embeddings · Supabase (pgvector) · FastAPI · React · Railway
(backend) · Vercel (frontend)

---

## 1. Project Architecture

### 1.1 High-Level Flow

There are two distinct paths through the system: **Ingestion** (offline / async,
turns raw sources into searchable vectors) and **Query** (online, answers a user
question in real time).

```
                          ┌──────────────────────────────────────────────┐
                          │                  INGESTION                     │
                          │                                                │
  Website URL ──┐         │   ┌──────────┐   ┌──────────┐   ┌───────────┐ │
                ├──► Loader │──►│  Clean / │──►│  Chunk   │──►│  Embed    │ │
  PDF upload  ──┘         │   │  Extract │   │ (split)  │   │ (OpenAI)  │ │
                          │   └──────────┘   └──────────┘   └─────┬─────┘ │
                          │                                       │       │
                          │                              ┌────────▼──────┐│
                          │                              │  Supabase     ││
                          │                              │  pgvector     ││
                          │                              │  (documents)  ││
                          │                              └────────▲──────┘│
                          └───────────────────────────────────────│───────┘
                                                                   │
   ┌────────────┐        ┌─────────────────────────────┐          │
   │   React     │  HTTPS │          FastAPI            │  similarity search
   │   Frontend  │◄──────►│          Backend            │◄─────────┘
   │  (Vercel)   │  JSON  │         (Railway)           │
   └────────────┘        │                             │
                         │  1. embed question (OpenAI) │
        QUERY            │  2. vector search (Supabase)│
                         │  3. build prompt + context  │
                         │  4. call OpenAI chat model  │
                         │  5. return answer + sources │
                         └─────────────────────────────┘
```

### 1.2 Components

| Component | Responsibility | Technology |
|-----------|----------------|------------|
| **Frontend** | Chat UI, source upload (URL + PDF), display answers with citations, streaming responses | React + Vite, deployed on Vercel |
| **Backend API** | Orchestrates ingestion and query, owns all secrets, talks to OpenAI + Supabase | FastAPI (Python), deployed on Railway |
| **Embeddings** | Convert text chunks and questions into vectors | OpenAI `text-embedding-3-small` (1536 dims) |
| **Vector store** | Store chunks + embeddings, run cosine-similarity search | Supabase Postgres + `pgvector` extension |
| **LLM** | Generate the final grounded answer from retrieved context | OpenAI `gpt-4o-mini` (cost-effective) or `gpt-4o` |
| **Document loaders** | Fetch + extract clean text from web pages and PDFs | `httpx` + `BeautifulSoup` / `trafilatura` for web; `pypdf` / `pdfplumber` for PDF |

### 1.3 Data Model (Supabase)

```sql
-- Enable once per project
create extension if not exists vector;

-- A logical source (one website page or one uploaded PDF)
create table sources (
  id          uuid primary key default gen_random_uuid(),
  type        text not null check (type in ('web', 'pdf')),
  title       text,
  location    text not null,          -- URL or original filename
  status      text not null default 'pending',  -- pending|processing|ready|failed
  created_at  timestamptz default now()
);

-- Individual embedded chunks
create table documents (
  id          uuid primary key default gen_random_uuid(),
  source_id   uuid references sources(id) on delete cascade,
  content     text not null,          -- the chunk text
  embedding   vector(1536),           -- OpenAI text-embedding-3-small
  metadata    jsonb default '{}',     -- page number, chunk index, url, etc.
  created_at  timestamptz default now()
);

-- Approximate-nearest-neighbour index for fast search
create index on documents
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);
```

Retrieval is done with a Postgres function (`match_documents`) callable via
Supabase RPC, returning the top-k chunks above a similarity threshold along with
their `source_id` and metadata for citation.

### 1.4 Key Design Decisions

- **Backend owns all secrets.** The React app never sees the OpenAI or Supabase
  service keys. All embedding and LLM calls go through FastAPI.
- **Citations are first-class.** Every answer returns the source chunks used, so
  the UI can show "Answered from: `report.pdf`, p.4" — critical for a portfolio
  piece demonstrating trustworthy RAG.
- **Idempotent ingestion.** Re-ingesting the same URL/PDF replaces its chunks
  (delete-by-`source_id` then re-insert) to avoid duplicates.
- **Stateless backend.** All state lives in Supabase, so Railway can scale/restart
  freely.

---

## 2. Folder Structure

```
RAG_Chatbot/
├── PROJECT_PLAN.md
├── README.md
├── .gitignore
│
├── backend/                         # FastAPI app — deploys to Railway
│   ├── app/
│   │   ├── main.py                  # FastAPI entrypoint, CORS, routers
│   │   ├── config.py                # env vars / settings (pydantic-settings)
│   │   ├── api/
│   │   │   ├── routes_ingest.py     # POST /ingest/url, /ingest/pdf
│   │   │   ├── routes_chat.py       # POST /chat
│   │   │   └── routes_sources.py    # GET /sources, DELETE /sources/{id}
│   │   ├── services/
│   │   │   ├── loaders.py           # web + pdf text extraction
│   │   │   ├── chunker.py           # text splitting logic
│   │   │   ├── embeddings.py        # OpenAI embedding calls
│   │   │   ├── vectorstore.py       # Supabase insert + match_documents RPC
│   │   │   └── rag.py               # retrieve -> build prompt -> LLM answer
│   │   ├── models/
│   │   │   └── schemas.py           # Pydantic request/response models
│   │   └── core/
│   │       └── clients.py           # OpenAI + Supabase client singletons
│   ├── tests/
│   │   ├── test_chunker.py
│   │   └── test_rag.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── Dockerfile                   # optional; Railway can use nixpacks instead
│   └── railway.json                 # Railway build/deploy config
│
├── frontend/                        # React app — deploys to Vercel
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── components/
│   │   │   ├── ChatWindow.jsx
│   │   │   ├── MessageBubble.jsx
│   │   │   ├── SourceUploader.jsx   # URL input + PDF dropzone
│   │   │   ├── SourceList.jsx       # manage ingested sources
│   │   │   └── Citations.jsx        # show source chunks per answer
│   │   ├── lib/
│   │   │   └── api.js               # fetch wrapper to FastAPI
│   │   ├── hooks/
│   │   │   └── useChat.js
│   │   └── styles/
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example                 # VITE_API_BASE_URL
│   └── vercel.json
│
├── supabase/
│   ├── schema.sql                   # tables + pgvector extension
│   └── match_documents.sql          # similarity-search RPC function
│
└── docs/
    ├── architecture.md
    └── api.md                       # endpoint reference
```

---

## 3. Development Phases

Each phase ends in a testable, demonstrable state.

### Phase 0 — Setup & Foundations
- Create repo structure, `.gitignore`, README skeleton.
- Provision Supabase project; enable `pgvector`; run `schema.sql` and
  `match_documents.sql`.
- Create OpenAI API key; set up `.env.example` files for both apps.
- Scaffold FastAPI app with a `/health` endpoint and CORS.
- Scaffold React app (Vite) that pings `/health`.
- **Exit criteria:** Frontend can reach backend locally; DB schema exists.

### Phase 1 — Ingestion Pipeline (PDF + Web)
- Implement loaders (web scrape + PDF extract).
- Implement chunker (size + overlap, e.g. ~800 tokens / 100 overlap).
- Implement OpenAI embedding service.
- Implement Supabase insert (create `source`, insert `documents`).
- Build `/ingest/url` and `/ingest/pdf` endpoints.
- **Exit criteria:** Posting a URL or PDF results in chunks + embeddings stored
  in Supabase, verifiable in the table editor.

### Phase 2 — Retrieval & Answering (RAG core)
- Implement `match_documents` RPC call (top-k retrieval).
- Build the RAG prompt: system instruction + retrieved context + question.
- Add grounding guardrail ("answer only from context; if unknown, say so").
- Build `/chat` endpoint returning answer + source citations.
- **Exit criteria:** A question returns a grounded answer with citations via API
  (test with curl/Postman).

### Phase 3 — Frontend Chat Experience
- Chat window with message history.
- Source uploader (URL field + PDF dropzone) wired to ingest endpoints.
- Source list with delete.
- Citation display under each answer.
- Loading / error states.
- **Exit criteria:** Full end-to-end flow works locally in the browser.

### Phase 4 — Deployment
- Deploy backend to **Railway** (env vars, start command, healthcheck).
- Deploy frontend to **Vercel** (set `VITE_API_BASE_URL` to Railway URL).
- Lock CORS on backend to the Vercel domain.
- Smoke-test production end-to-end.
- **Exit criteria:** Public URL where anyone can ingest a source and chat.

### Phase 5 — Polish & Portfolio Readiness
- README with architecture diagram, screenshots/GIF, live demo link.
- Seed demo data so the deployed app is non-empty for visitors.
- Basic rate limiting / input validation.
- Loading skeletons, empty states, mobile responsiveness.
- **Exit criteria:** A recruiter can open the link and understand the project in
  under a minute.

---

## 4. MVP Scope

The smallest version that is genuinely useful and demo-worthy.

**In scope:**
- Ingest **one website URL** (single page) → stored as embedded chunks.
- Ingest **one PDF** (upload) → stored as embedded chunks.
- Ask questions; backend retrieves top-k chunks and answers with OpenAI.
- Answers include **citations** (which source + chunk).
- Simple React chat UI with a source uploader.
- Deployed: backend on Railway, frontend on Vercel.

**Explicitly NOT in MVP:**
- No user accounts / auth.
- No multi-page website crawling (single URL only).
- No streaming responses (simple request/response is fine).
- No conversation memory across questions (each question is independent).
- No re-ranking, hybrid search, or query rewriting.

**MVP definition of done:** A visitor adds a PDF or URL, asks a question, and
gets a correct, cited answer — live on the internet.

---

## 5. Stretch Goals

Ordered roughly by value-to-effort for a portfolio piece.

1. **Streaming responses** — token-by-token answer via SSE for a polished feel.
2. **Conversation memory** — multi-turn chat with history-aware retrieval
   (rewrite follow-up questions using prior context).
3. **Website crawling** — given a root URL, crawl and ingest multiple pages
   (with depth/page limits).
4. **Hybrid search** — combine pgvector semantic search with Postgres full-text
   (`tsvector`) for better recall on keyword-heavy queries.
5. **Re-ranking** — re-rank retrieved chunks (e.g. with a cross-encoder or an
   LLM scoring pass) before answering.
6. **Source management dashboard** — view, re-index, and delete sources;
   ingestion status indicators.
7. **Citations with highlights** — click a citation to see the exact chunk text
   that supported the answer.
8. **Multi-format ingestion** — `.docx`, `.txt`, `.md`, pasted raw text.
9. **Auth + per-user knowledge bases** — Supabase Auth so each user has a private
   document set.
10. **Evaluation harness** — a small Q&A test set to measure answer quality /
    retrieval precision as you change chunking or models.
11. **Cost & usage telemetry** — track token usage and embedding/LLM cost per
    request.

---

## Appendix — Environment Variables

**Backend (`backend/.env`):**
```
OPENAI_API_KEY=
SUPABASE_URL=
SUPABASE_SERVICE_KEY=
EMBEDDING_MODEL=text-embedding-3-small
CHAT_MODEL=gpt-4o-mini
ALLOWED_ORIGINS=http://localhost:5173
```

**Frontend (`frontend/.env`):**
```
VITE_API_BASE_URL=http://localhost:8000
```
