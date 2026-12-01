# ASTRA Architecture

## System overview

```text
React + Vite browser
   |  HTTP /api/v1/*, local WebSocket /ws/session
   v
FastAPI backend
   |-- account/authentication and local-only checks
   |-- API routes and Pydantic schemas
   |-- chat, provider, memory, task, research, voice, automation services
   |-- local SQLite or hosted PostgreSQL
   |
   +-- optional Ollama, Gemini, OpenAI, DuckDuckGo
   |
   +-- optional paired Windows companion for hosted browser requests
```

## Repository layout

| Path | Responsibility |
| --- | --- |
| `frontend/src/App.tsx` | Client routes |
| `frontend/src/pages/` | Dashboard and feature pages |
| `frontend/src/context/` | Shared frontend state and backend connections |
| `frontend/src/services/api.ts` | HTTP/WebSocket client and token handling |
| `backend/app/main.py` | FastAPI app, lifecycle, CORS and middleware |
| `backend/app/config.py` | Environment and deployment configuration |
| `backend/app/api/router.py` | Versioned REST API endpoints |
| `backend/app/api/schemas.py` | Request/response validation |
| `backend/app/security/` | Local access, guest sessions and identity checks |
| `backend/app/database/` | SQLAlchemy models, SQLite/PostgreSQL engine and migrations |
| `backend/app/services/` | Chat, model clients, tasks, memory, voice, research, automation and activity |
| `backend/app/ai/` | Provider selection and Ollama/Gemini/OpenAI integration |
| `backend/app/websocket/` | Local real-time session and system statistics |
| `docs/` | User, API, setup and implementation docs |

## Frontend to backend

During development, Vite binds to `127.0.0.1:5173`. It proxies `/api` to `http://127.0.0.1:8787` and `/ws` to `ws://127.0.0.1:8787`.

The frontend service layer manages API calls, account/API credentials and HTTP streaming. The shared app provider refreshes health, status, activity, settings, tasks and conversations. The page components call domain endpoints and report provider errors in the interface.

## Chat and AI providers

1. Frontend submits a user prompt to `/commands` or `/commands/stream`.
2. The API resolves the user's selected model and optional per-request Gemini/OpenAI key.
3. Chat service loads bounded conversation history and relevant approved memories.
4. The selected provider generates a response; model errors are returned rather than replaced with a fake AI response.
5. User and assistant messages are stored under the local workspace or hosted guest identity.

Local Ollama is the default private option. Gemini/OpenAI are optional and receive prompt/context only when selected. The hosted API can use operator-configured project keys or a user-supplied key. Hosted shared-key usage is limited to 20 messages per guest per UTC day.

## Database and identity

Local mode uses async SQLAlchemy with SQLite at `data/astra.db` by default, foreign key enforcement and WAL mode. The local companion uses a separate database. Startup creates missing tables and applies supported compatibility migrations.

Vercel mode requires managed PostgreSQL. Guest accounts are random, tab/session-scoped identities; signed tokens expire after 12 hours. Conversation, task, activity, memory and settings records are scoped to the guest. Existing unowned records are not exposed as guest data.

## Voice

Local push-to-talk records only after explicit user action. Audio is sent to the loopback API, decoded/transcribed using Faster-Whisper and removed from temporary processing storage. Voice recording does not imply wake-word or continuous listening. Hosted Vercel does not run local transcription; supported browsers may use their own speech recognition service for hosted voice input.

Spoken responses use voices exposed by the browser/operating system, not a bundled local TTS engine.

## Research, memory and productivity

- Memories are explicit CRUD records and may be added as context to local chat.
- Local knowledge search uses stored project data; it is not a general web crawler.
- Research sends search terms to DuckDuckGo and returns source URLs.
- Tasks and calendar entries share persisted task/due-date data.
- The local backend runs a reminder worker. Serverless Vercel does not run an always-on reminder worker.

## Local device companion

The companion runs the local API and prints a one-use pairing code to its console. The hosted website exchanges the code for a short-lived, browser-tab session. The local API checks the approved origin and pairing token before providing device actions.

Allowed device functions are intentionally narrow: launch allowlisted apps, open validated public HTTP(S) URLs, query local AI/client availability, and route Ollama chat. Browser-controlled media features still require explicit browser permission. There is no arbitrary shell, unrestricted file access, or general remote desktop control.

## Deployment differences

| Capability | Local | Vercel |
| --- | --- | --- |
| Database | SQLite | Managed PostgreSQL required |
| Authentication | Optional configured bearer token | Required guest session |
| System readings | Local computer | Hosted runtime; companion needed for local PC |
| WebSockets | Enabled for local live stats/session | Disabled; use HTTP streaming |
| Ollama | Local Ollama URL | Separately hosted HTTPS Ollama only, if configured |
| Voice transcription | Local Faster-Whisper | Not provided by serverless backend |
| Reminders | Local worker | No always-on worker |
| Windows actions | Local explicit allowlist | Only through separately paired companion |

## Security boundaries

- Backend startup refuses non-loopback bind hosts.
- Local middleware validates request host and client address.
- CORS is restricted to configured origins.
- Hosted account tokens are signed using a server-only secret.
- Device pairing codes are one-use and short-lived; paired sessions expire.
- Device actions validate applications/URLs before execution.
- Provider keys must remain secrets and should never be committed or exposed as frontend build variables.
