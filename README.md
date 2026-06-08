# RAG Chatbot

A portfolio-quality Retrieval-Augmented Generation (RAG) chatbot that answers
questions grounded in **website content** and **PDF documents**, returning
citations back to the source.

> See [`PROJECT_PLAN.md`](./PROJECT_PLAN.md) for the full architecture,
> development phases, MVP scope, and stretch goals.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React + Vite → **Vercel** |
| Backend | FastAPI (Python) → **Railway** |
| Embeddings | OpenAI `text-embedding-3-small` |
| Vector store | Supabase Postgres + `pgvector` |
| LLM | OpenAI `gpt-4o-mini` |

## Repository Layout

```
RAG_Chatbot/
├── backend/    # FastAPI API (ingestion + RAG query)
├── frontend/   # React chat UI
├── supabase/   # Database schema + similarity-search RPC
└── docs/       # Architecture and API reference
```

## Getting Started

> Project is in scaffolding stage — application logic is not implemented yet.

### Prerequisites
- Python 3.11+
- Node.js 18+
- A Supabase project (with `pgvector` enabled)
- An OpenAI API key

### Setup (outline)
1. **Supabase** — run `supabase/schema.sql` in the SQL editor.
2. **Backend** — copy `backend/.env.example` → `backend/.env` and fill in keys.
3. **Frontend** — copy `frontend/.env.example` → `frontend/.env`.

## Status

- [x] Project plan
- [x] Folder structure & scaffolding
- [ ] Phase 1 — Ingestion pipeline
- [ ] Phase 2 — Retrieval & answering
- [ ] Phase 3 — Frontend chat experience
- [ ] Phase 4 — Deployment
- [ ] Phase 5 — Polish
