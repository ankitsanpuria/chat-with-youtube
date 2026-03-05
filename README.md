# Chat with YouTube

> A personal experiment — I'm building this to explore RAG, LangChain agents, vector databases, and the Bun ecosystem hands-on. Not production-ready.

**Topics I'm covering through this project:**

- **RAG (Retrieval-Augmented Generation)** — chunking, embedding, similarity search, and grounding LLM answers in retrieved context
- **LangChain / LangGraph** — building agents with tools, wiring retrieval into an agent loop
- **Vector databases** — using pgvector on Postgres (Neon) for storing and querying embeddings
- **Bun runtime** — using Bun as a server runtime and package manager with workspaces
- **Hono** — lightweight HTTP framework for building API routes on Bun
- **OpenAI APIs** — embeddings (`text-embedding-*`) and chat completions (`ChatOpenAI`)
- **External transcript APIs** — integrating Supadata to fetch YouTube transcripts programmatically

---

## What it does

Paste a YouTube URL, and chat with its transcript. The app fetches the transcript, embeds it, stores it in a vector DB, and uses an LLM agent to answer your questions.

**Stack**

| Layer | Tech |
|---|---|
| Frontend | React + TypeScript + Vite |
| Backend | Bun + Hono + LangChain |
| Transcripts | [Supadata](https://supadata.ai) |
| Vector DB | [Neon Postgres](https://neon.tech) + pgvector |
| LLM | OpenAI |

---

## RAG Pipeline

1. **Ingest** — Submit a YouTube URL → Supadata fetches transcript → chunks are embedded with OpenAI and stored in Neon Postgres via pgvector.
2. **Retrieve** — Your question triggers a similarity search over the stored chunks for that video.
3. **Generate** — The LangChain agent uses the retrieved chunks as context to answer with `ChatOpenAI`.

Key files:

- [server/src/services/agent/embeddings.js](server/src/services/agent/embeddings.js) — embeddings + pgvector store
- [server/src/services/agent/retrieval-tool.js](server/src/services/agent/retrieval-tool.js) — similarity search tool
- [server/src/services/agent/agent.js](server/src/services/agent/agent.js) — agent wiring
- [server/src/services/supadata/api.js](server/src/services/supadata/api.js) — Supadata client

---

## Setup

**Prerequisites:** Bun, a Supadata API key, a Neon Postgres DB with pgvector, and an OpenAI API key.

```sh
cp .env.example server/.env
# Fill in the values, then:
bun install
bun run dev
```

| Service | Default |
|---|---|
| Client | http://localhost:5173 |
| Server | http://localhost:4002 |

**Required env vars** (in `server/.env`):

```
OPENAI_API_KEY
SUPADATA_BASE_URL=https://api.supadata.ai/v1
SUPADATA_API_KEY
NEON_URL
PORT=4002
```

---

## Caveats

This is a sandbox / learning project. Expect:

- Minimal error handling and no observability
- No auth, rate limiting, or multi-tenant safety
- Schemas and APIs may change at any time
