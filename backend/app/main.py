"""FastAPI entrypoint: app instance, CORS, and the /health endpoint.

Phase 0 foundation only — no RAG functionality yet. Run locally with:
    uvicorn app.main:app --reload
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings

app = FastAPI(
    title="RAG Chatbot API",
    description="Backend for the RAG chatbot. Phase 0: foundations.",
    version="0.1.0",
)

# Allow the React frontend (configured via ALLOWED_ORIGINS) to call this API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    """Liveness check. Returns a simple status payload."""
    return {"status": "ok", "service": "rag-chatbot-api", "version": app.version}
