import { useEffect, useState } from "react";
import { getHealth, API_BASE_URL } from "./lib/api.js";

// Phase 0 page: ping the backend /health endpoint and display its status.
export default function App() {
  const [state, setState] = useState({ status: "loading", detail: null });

  useEffect(() => {
    let cancelled = false;

    getHealth()
      .then((data) => {
        if (!cancelled) setState({ status: "online", detail: data });
      })
      .catch((err) => {
        if (!cancelled) setState({ status: "offline", detail: err.message });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const color =
    state.status === "online" ? "#16a34a" : state.status === "offline" ? "#dc2626" : "#6b7280";

  const label =
    state.status === "online"
      ? "Online"
      : state.status === "offline"
      ? "Offline"
      : "Checking…";

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 560,
        margin: "4rem auto",
        padding: "0 1rem",
        lineHeight: 1.5,
      }}
    >
      <h1>RAG Chatbot</h1>
      <p style={{ color: "#6b7280" }}>Phase 0 — foundation check.</p>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.6rem",
          marginTop: "1.5rem",
          padding: "1rem",
          border: "1px solid #e5e7eb",
          borderRadius: 8,
        }}
      >
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: "50%",
            backgroundColor: color,
            display: "inline-block",
          }}
        />
        <span>
          Backend status: <strong style={{ color }}>{label}</strong>
        </span>
      </div>

      {state.status === "online" && (
        <pre
          style={{
            marginTop: "1rem",
            background: "#f9fafb",
            border: "1px solid #e5e7eb",
            borderRadius: 8,
            padding: "1rem",
            fontSize: 13,
            overflowX: "auto",
          }}
        >
          {JSON.stringify(state.detail, null, 2)}
        </pre>
      )}

      {state.status === "offline" && (
        <p style={{ color: "#dc2626", marginTop: "1rem" }}>
          Could not reach the backend at <code>{API_BASE_URL}</code>.<br />
          {state.detail}
        </p>
      )}
    </main>
  );
}
