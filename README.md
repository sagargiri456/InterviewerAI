# InterviewerAI — AI-Powered Technical Mock Interview Platform

An end-to-end, voice-enabled technical mock interview platform that conducts adaptive 5-question interviews grounded in a candidate's PDF resume and a role-filtered RAG knowledge base, then produces structured evaluation reports.

> **Live Deployment & Demo**
> - **Frontend (Vercel):** `[Add Live Vercel URL]`
> - **Backend API Health (Render):** `[Add Render URL]/api/health`
> - **Demo Video (Loom):** `[Add Loom Video URL]`

![FastAPI](https://img.shields.io/badge/FastAPI-0.165-009688?style=flat&logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat&logo=typescript&logoColor=white)
![SQLAlchemy](https://img.shields.io/badge/SQLAlchemy-2.1-D71F00?style=flat)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL%20%2F%20SQLite-Neon-4169E1?style=flat&logo=postgresql&logoColor=white)
![ChromaDB](https://img.shields.io/badge/ChromaDB-1.5-FF6F00?style=flat)
![OpenAI](https://img.shields.io/badge/OpenAI-LLM%20%7C%20Whisper%20%7C%20TTS-412991?style=flat&logo=openai&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=flat&logo=tailwindcss&logoColor=white)

---

## Key Engineering Features

- **Resume-Grounded Adaptive Questioning:** Extracts and normalizes text from uploaded PDF resumes (`PyMuPDF`, capped at 6,000 characters and 5 MB upload size, rejecting scanned/image-only PDFs) and generates 5 progressive questions (warm-up on Q1 to system design/problem-solving on Q5) tailored to the selected role (`python_developer`, `react_developer`, `fullstack_developer`) and prior Q&A history.
- **Role-Filtered RAG Pipeline:** Retrieves top-3 reference chunks from a local persistent `ChromaDB` collection (`role_knowledge`) using OpenAI `text-embedding-3-small` embeddings and metadata filtering (`where={"role": role}`). Includes an idempotent ingestion pipeline (`backend/app/scripts/ingest_knowledge.py`) and graceful fallback to base LLM knowledge if the vector store is empty or unavailable.
- **End-to-End Voice Interview Mode:** Captures candidate microphone audio in the browser via `MediaRecorder` (`audio/webm`), transcribes speech via OpenAI `whisper-1` (`POST /api/voice/transcribe`), populates an editable transcript before submission (with seamless text fallback), and auto-synthesizes interviewer questions via OpenAI `tts-1` (`POST /api/voice/speak`) with `AbortController`-guarded playback.
- **Structured Evaluation & Session Persistence:** Evaluates the full 5-question transcript using low-temperature (`0.2`) JSON-mode completions (`response_format={"type": "json_object"}`) validated by Pydantic (`ReportResponse`) with automatic single-retry recovery, persisting scores (`1–10`), summaries, strengths, and improvement areas per user.
- **Production-Hardened Backend:** Layered FastAPI architecture (`routers` → `services` → `models` → `schemas`), `bcrypt` + `PyJWT` authentication with per-user session ownership enforcement, `slowapi` IP rate limiting (`429 Too Many Requests`), dynamic `ALLOWED_ORIGINS` CORS, security response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`), and a startup guard blocking weak `JWT_SECRET_KEY` values in production.

---

## System Architecture & Request Flow

```mermaid
flowchart LR
    subgraph Browser["Frontend (Next.js 16 + React 19 + Tailwind)"]
        UI["Pages: /login, /signup, /, /interview/[id], /report/[id], /history"]
        VoiceUI["VoiceRecorder (MediaRecorder) + QuestionCard (Audio TTS)"]
        Client["lib/api.ts (Bearer JWT + AbortController)"]
        UI --> Client
        VoiceUI --> Client
    end

    subgraph API["Backend (FastAPI + Uvicorn)"]
        MW["CORS + Security Headers + slowapi Limiter"]
        Auth["core/deps.py & core/security.py (PyJWT + bcrypt)"]
        Routers["routers/ (auth, interview, voice)"]
        Services["services/ (interview, llm, rag, resume, voice)"]
        MW --> Routers
        Routers --> Auth
        Routers --> Services
    end

    subgraph Data["Persistence & Vector Store"]
        DB[("SQLite (dev) / Neon PostgreSQL (prod)")]
        Chroma[("ChromaDB (role_knowledge)")]
    end

    subgraph OpenAI["OpenAI APIs"]
        Chat["Chat Completions (DEFAULT_MODEL)"]
        Emb["Embeddings (text-embedding-3-small)"]
        Whisper["STT (whisper-1)"]
        TTS["TTS (tts-1)"]
    end

    Client -- "HTTPS / REST (JSON, FormData, MP3)" --> MW
    Services -- "SQLAlchemy ORM" --> DB
    Services -- "where={role}" --> Chroma
    Services --> Chat
    Services --> Emb
    Services --> Whisper
    Services --> TTS
```

### Separation of Concerns (`backend/app/`)
- **`routers/`**: HTTP transport, multipart/JSON validation (file type, 5 MB PDF / 10 MB audio limits), `slowapi` rate-limit decorators, and exception-to-HTTP status mapping (`400`, `401`, `404`, `409`, `413`, `415`, `422`, `502`).
- **`services/`**: Pure business and integration logic—PDF parsing (`resume.py`), session orchestration (`interview.py`), prompt construction & Pydantic-validated JSON evaluation (`llm.py`), vector retrieval (`rag.py`), and STT/TTS wrappers (`voice.py`).
- **`models/` & `schemas/`**: SQLAlchemy relational models (`User`, `InterviewSession`, `QAItem`, `Report`) decoupled from Pydantic v2 I/O contracts.
- **`core/`**: Cross-cutting concerns—JWT hashing/signing (`security.py`), `HTTPBearer` dependency injection (`deps.py`), and IP rate limiter (`limiter.py`).

---

## Engineering Decisions & Trade-offs

| Area | Decision | Rationale & Trade-off |
| :--- | :--- | :--- |
| **Voice Pipeline** | Decoupled `/api/voice/transcribe` and `/api/voice/speak` endpoints from `/api/interviews/{id}/answers` | Candidates can review/edit Whisper transcripts before submitting, and interviews still work seamlessly via text if mic permissions fail or TTS is blocked. Costs two lightweight media calls instead of a stateful WebSocket stream. |
| **RAG Ingestion** | Deterministic chunk IDs (`{role}__{stem}__chunk_{idx}`) with `collection.upsert()` and 600-char / 100-overlap chunking | Guarantees idempotency across re-runs without creating duplicate vectors. Runs as an explicit CLI step (`ingest_knowledge.py`) rather than on every server boot so API cold starts stay fast. |
| **Dual Database Support** | Conditional `check_same_thread` and automatic `postgres://` / `postgresql://` → `postgresql+psycopg2://` normalization in `database.py` | Zero-config SQLite locally while supporting Neon PostgreSQL in production without switching driver packages (SQLAlchemy 2.1 defaults bare `postgresql://` to `psycopg` v3, whereas `requirements.txt` ships `psycopg2-binary`). |
| **Auth Token Storage** | JWT stored in `localStorage` (`frontend/lib/auth.ts`) and sent via `Authorization: Bearer` headers | Simplifies cross-origin SPA deployment between Vercel (frontend) and Render (backend) without third-party cookie/SameSite friction; moving to `HttpOnly; Secure; SameSite=None` cookies is the next hardening step against XSS. |
| **Answer Durability** | Commit the 5th answer to the DB *before* calling `evaluate_interview()` | If OpenAI evaluation fails or times out (`502 Bad Gateway`), the candidate's final answer is preserved and the session remains resumable instead of losing progress. |
| **Frontend TTS Playback** | `AbortController` + monotonic request ID ref + deferred effect timer in `QuestionCard.tsx` | Prevents React Strict Mode's development double-mount or rapid state updates from firing duplicate `/api/voice/speak` requests and playing overlapping audio simultaneously. |

---

## Project Structure

```text
interviewer-ai/
├── backend/
│   ├── app/
│   │   ├── .env.example                 # Backend environment template
│   │   ├── config.py                    # Pydantic BaseSettings (loads backend/app/.env)
│   │   ├── database.py                  # SQLAlchemy engine, URL normalization, SessionLocal
│   │   ├── main.py                      # FastAPI app, CORS, security headers, rate limiter
│   │   ├── core/
│   │   │   ├── deps.py                  # HTTPBearer get_current_user dependency
│   │   │   ├── limiter.py               # slowapi Limiter (key_func=get_remote_address)
│   │   │   └── security.py              # bcrypt hashing & PyJWT encode/decode
│   │   ├── models/                      # SQLAlchemy ORM models
│   │   │   ├── user.py
│   │   │   ├── session.py
│   │   │   ├── qa_item.py
│   │   │   └── report.py
│   │   ├── routers/                     # API route handlers (/api/*)
│   │   │   ├── auth.py
│   │   │   ├── interview.py
│   │   │   └── voice.py
│   │   ├── schemas/                     # Pydantic v2 request/response contracts
│   │   │   ├── auth.py
│   │   │   ├── interview.py
│   │   │   ├── report.py
│   │   │   └── voice.py
│   │   ├── scripts/
│   │   │   └── ingest_knowledge.py      # Idempotent Markdown -> ChromaDB ingestion CLI
│   │   └── services/                    # Business logic & external integrations
│   │       ├── interview.py
│   │       ├── llm.py
│   │       ├── rag.py
│   │       ├── resume.py
│   │       └── voice.py
│   ├── knowledge/                       # Role-grouped Markdown knowledge base (18 files)
│   │   ├── python/                      # 6 files -> role: python_developer
│   │   ├── react/                       # 4 files -> role: react_developer
│   │   └── fullstack/                   # 8 files -> role: fullstack_developer
│   └── requirements.txt
└── frontend/
    ├── app/
    │   ├── page.tsx                     # Role selection & resume upload (SetupPage)
    │   ├── login/page.tsx               # User login
    │   ├── signup/page.tsx              # User registration + auto-login
    │   ├── history/page.tsx             # Past interview sessions & scores
    │   ├── interview/[id]/page.tsx      # Active Q&A session (voice + text)
    │   └── report/[id]/page.tsx         # Post-interview evaluation report
    ├── components/
    │   ├── AuthGuard.tsx                # Client-side auth gate & top navigation
    │   ├── QuestionCard.tsx             # Progress bar, TTS playback, answer form
    │   ├── ResumeUpload.tsx             # PDF type/size (5 MB) validation input
    │   └── VoiceRecorder.tsx            # MediaRecorder audio capture & Whisper STT
    ├── lib/
    │   ├── api.ts                       # Typed fetch client, Bearer injection, 401 redirect
    │   └── auth.ts                      # localStorage JWT helpers
    ├── next.config.ts                   # Next.js + Turbopack Tailwind config
    └── package.json
```

---

## API Endpoints Overview

All router endpoints are mounted under `/api`.

| Group | Method & Path | Auth | Rate Limit | Purpose |
| :--- | :--- | :---: | :---: | :--- |
| **Auth** | `POST /api/auth/signup` | Public | `5/minute` | Register a new user (`email`, `password` min 8 chars) |
| **Auth** | `POST /api/auth/login` | Public | `10/minute` | Verify credentials and issue a JWT bearer token |
| **Auth** | `GET /api/auth/me` | Bearer | — | Return the authenticated user's `id` and `email` |
| **Interviews** | `POST /api/interviews` | Bearer | `5/hour` | Upload PDF resume + `role`, run RAG + LLM, create session & Q1 |
| **Interviews** | `GET /api/interviews` | Bearer | — | List the current user's past and in-progress interviews |
| **Interviews** | `GET /api/interviews/{session_id}` | Bearer | — | Fetch session metadata and ordered Q&A history |
| **Interviews** | `POST /api/interviews/{session_id}/answers` | Bearer | — | Save answer; generate Q2–Q5 or trigger final evaluation after Q5 |
| **Interviews** | `GET /api/interviews/{session_id}/report` | Bearer | — | Retrieve structured report (`overall_score`, `summary`, `strengths`, `improvements`) |
| **Voice** | `POST /api/voice/transcribe` | Bearer | — | Transcribe uploaded audio (`webm`/`mp3`/`wav`/`m4a`, max 10 MB) via Whisper |
| **Voice** | `POST /api/voice/speak` | Bearer | — | Synthesize question text (`1–2000` chars) to `audio/mpeg` via OpenAI TTS |
| **System** | `GET /api/health` | Public | — | Health check returning `{"status": "ok", "environment": ...}` |

---

## Local Setup & Installation

### Prerequisites
- Python `3.11+`
- Node.js `20+` and `npm`
- An OpenAI API key

### 1. Clone the Repository
```bash
git clone https://github.com/sagargiri456/InterviewerAI.git
cd interviewer-ai
```

### 2. Backend Setup
```bash
cd backend
python -m venv .venv
```
Activate the virtual environment:
- **Windows (PowerShell):** `.\.venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source .venv/bin/activate`

Install dependencies:
```bash
pip install -r requirements.txt
```

Create `backend/app/.env` (note that `backend/app/config.py` loads `.env` from inside `backend/app/`, template at `backend/app/.env.example`):

```env
# Required
PROJECT_NAME=InterviewerAI
DATABASE_URL=sqlite:///./interviewer_ai.db
OPENAI_API_KEY=sk-your-openai-api-key
DEFAULT_MODEL=gpt-4o-mini

# Optional / Production Overrides
ENVIRONMENT=development
DEBUG=false
CHROMA_PATH=./chroma_db
COLLECTION_NAME=role_knowledge
EMBEDDING_MODEL=text-embedding-3-small
JWT_SECRET_KEY=replace-with-a-long-random-secret
JWT_EXPIRE_MINUTES=1440
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

> **Note:** When `ENVIRONMENT=production`, `backend/app/main.py` disables `/docs` and raises a `RuntimeError` if `JWT_SECRET_KEY` is empty or contains `change-this` or `dev-secret`.

Populate the ChromaDB vector store from `backend/knowledge/` (run from `backend/`):
```bash
python -m app.scripts.ingest_knowledge
```

Start the FastAPI server (from `backend/`):
```bash
uvicorn app.main:app --reload
```
API docs are available in development at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup
Open a new terminal:
```bash
cd frontend
npm install
```

Create `frontend/.env.local`:
```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api
```

Start the Next.js development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Future Improvements

- **Streaming Question Generation (SSE):** Stream LLM tokens directly to `QuestionCard` to reduce perceived latency between submitting an answer and seeing/hearing the next question.
- **`HttpOnly` Cookie Authentication:** Replace `localStorage` bearer tokens with `HttpOnly`, `Secure` cookies and CSRF protection for stronger defense against XSS.
- **Automated Test Suite & CI:** Add `pytest` unit/integration tests (mocking OpenAI calls and testing rate limits, JWT ownership boundaries, and evaluation schema retries) alongside Playwright E2E checks in GitHub Actions.
- **Dynamic Follow-up Probing:** Allow the LLM to trigger targeted 1-turn follow-up probes when a candidate gives an incomplete or ambiguous answer before advancing to the next core topic.
