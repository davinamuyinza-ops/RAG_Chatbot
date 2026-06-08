-- RAG Chatbot — Supabase schema
-- Run this in the Supabase SQL editor for a new project.

-- Enable the pgvector extension (once per project)
create extension if not exists vector;

-- A logical source: one website page or one uploaded PDF
create table if not exists sources (
  id          uuid primary key default gen_random_uuid(),
  type        text not null check (type in ('web', 'pdf')),
  title       text,
  location    text not null,                     -- URL or original filename
  status      text not null default 'pending',   -- pending|processing|ready|failed
  created_at  timestamptz default now()
);

-- Individual embedded chunks belonging to a source
create table if not exists documents (
  id          uuid primary key default gen_random_uuid(),
  source_id   uuid references sources(id) on delete cascade,
  content     text not null,                     -- the chunk text
  embedding   vector(1536),                      -- OpenAI text-embedding-3-small
  metadata    jsonb default '{}',                -- page number, chunk index, url, etc.
  created_at  timestamptz default now()
);

-- Approximate-nearest-neighbour index for fast cosine similarity search
create index if not exists documents_embedding_idx
  on documents
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

-- Index for fetching/deleting all chunks of a source
create index if not exists documents_source_id_idx
  on documents (source_id);
