// Fetch wrapper to the FastAPI backend.
// Base URL comes from VITE_API_BASE_URL (see .env.example), defaulting to localhost.

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export async function getHealth() {
  const res = await fetch(`${API_BASE_URL}/health`);
  if (!res.ok) {
    throw new Error(`Health check failed: HTTP ${res.status}`);
  }
  return res.json();
}

export { API_BASE_URL };
