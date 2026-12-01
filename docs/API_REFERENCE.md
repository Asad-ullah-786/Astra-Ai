# ASTRA API Reference

The API is versioned under `/api/v1`. Local development base URL:

```text
http://127.0.0.1:8787/api/v1
```

OpenAPI/Swagger: `http://127.0.0.1:8787/docs`
ReDoc: `http://127.0.0.1:8787/redoc`

## Authentication

### Local backend

If `ASTRA_API_TOKEN` is empty, local API requests do not require a bearer token. If set, routes using the identity dependency require:

```http
Authorization: Bearer <ASTRA_API_TOKEN>
```

Local APIs still accept only loopback clients and approved local Host headers. Device routes have their own origin and pairing-session checks.

### Vercel hosted backend

Create a guest workspace:

```http
POST /api/v1/auth/guest
```

It returns a bearer `access_token`, account information and `expires_in` (12 hours). Use the access token in the Authorization header for authenticated API calls. Guest access is tab/session scoped. The server-side signing secret is `ASTRA_API_TOKEN`; do not send that secret to clients.

## Endpoint index

All paths below are relative to `/api/v1`. User-data and application routes require local bearer auth when configured and a guest bearer token on Vercel. The `/device/*` routes and `/automation/launch` instead use approved-origin and companion-pairing checks; `/device/pair` uses the one-use pairing code. `/health` is public.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | API/database status; no user login |
| POST | `/auth/guest` | Create hosted guest workspace (Vercel only) |
| GET | `/auth/me` | Current hosted guest identity |
| GET | `/account/usage` | AI usage count and hosted daily allowance |
| GET | `/system` | Runtime system readings |
| GET | `/device/system` | Local companion PC readings |
| GET | `/modules` | Current capability status |
| GET | `/automation/status` | Locally available allowlisted apps |
| GET | `/device/status` | Check local companion endpoint |
| GET | `/device/clients` | Detect supported local AI clients |
| GET | `/device/applications` | Detect allowlisted local apps |
| GET | `/device/ai` | Local companion Ollama status/models |
| POST | `/device/ai/chat` | Local companion Ollama chat |
| POST | `/device/pair` | Exchange one-use code for browser pairing |
| DELETE | `/device/session` | Revoke browser pairing |
| POST | `/device/action` | Launch an allowed app or open validated URL |
| POST | `/automation/launch` | Launch one supported application |
| GET | `/memory` | List saved memories |
| POST | `/memory` | Create a saved memory |
| PATCH | `/memory/{memory_id}` | Update a memory |
| DELETE | `/memory/{memory_id}` | Delete a memory |
| POST | `/research/search` | Search the web |
| GET | `/ai/status` | Ollama and configured cloud provider status |
| PUT | `/ai/model` | Select a verified model |
| DELETE | `/ai/model` | Clear selected model |
| GET | `/activity?limit=50` | List activity (limit 1-200) |
| GET | `/voice/status` | Local voice readiness |
| POST | `/voice/model` | Download/install local voice model |
| POST | `/voice/transcribe` | Transcribe uploaded audio locally |
| GET | `/tasks` | List tasks |
| POST | `/tasks` | Create a task |
| PATCH | `/tasks/{task_id}` | Update task status/details |
| DELETE | `/tasks/{task_id}` | Delete a task |
| GET | `/settings` | Read display name |
| PUT | `/settings` | Save display name |
| GET | `/conversations` | List conversation summaries |
| GET | `/conversations/{conversation_id}` | Read conversation and messages |
| DELETE | `/conversations/{conversation_id}` | Delete conversation |
| POST | `/commands` | Run chat command and return complete response |
| POST | `/commands/local-result` | Save result returned by local companion |
| POST | `/commands/stream` | Stream chat response over HTTP |

## Common request examples

### Chat

```http
POST /api/v1/commands
Content-Type: application/json
Authorization: Bearer <session-token>
```

```json
{
  "text": "Summarize my saved notes",
  "conversation_id": null,
  "response_language": "en"
}
```

`conversation_id` may be `null` to create a conversation. Text length is limited to 4000 characters. `response_language` is optional and accepts a short language tag such as `en` or `ur`.

Optional user-owned provider key headers:

```http
X-Astra-Provider: gemini
X-Astra-Provider-Key: <user-provider-key>
```

`X-Astra-Provider` accepts `gemini` or `openai`; these headers apply to chat endpoints, not provider configuration. Keys must not be put into URLs or committed.

### Select model

```http
PUT /api/v1/ai/model
Content-Type: application/json
```

```json
{"model": "qwen2.5:3b"}
```

Gemini/OpenAI model identifiers use the `gemini:` or `openai:` prefix. The API verifies that the requested model is available before persisting selection.

### Create task

```http
POST /api/v1/tasks
Content-Type: application/json
```

```json
{
  "title": "Review project docs",
  "notes": "Check the API guide",
  "due_at": "2026-12-02T09:00:00+05:00"
}
```

If supplied, `due_at` must include a timezone. Task update uses `PATCH`; completion and in-progress status are represented in the task payload.

### Save memory

```http
POST /api/v1/memory
Content-Type: application/json
```

```json
{
  "title": "Preferred language",
  "content": "Use Urdu for voice replies."
}
```

Memory text is explicitly user-provided. Create/update field sizes are validated by the API.

### Web search

```http
POST /api/v1/research/search
Content-Type: application/json
```

```json
{"query": "FastAPI latest documentation"}
```

Returns the query and results with title, URL and snippet. Search terms are sent to DuckDuckGo.

### Voice transcription

`POST /api/v1/voice/transcribe` accepts multipart form data with `audio` and optional `language` (`auto`, `en`, or `ur`). Maximum upload size is 25 MB. This endpoint is unavailable in Vercel; transcription requires the local voice dependencies and model.

### Pair local companion

```http
POST /api/v1/device/pair
Content-Type: application/json
Origin: https://astra-ai-786.vercel.app
```

```json
{"pairing_code": "A1B2C3D4"}
```

The returned access token is tab-scoped and expires after 12 hours. Subsequent paired device requests include:

```http
X-Astra-Device-Session: <pairing-token>
```

Device action payloads support `launch_app` for an allowlisted application or `open_url` for a validated public HTTP(S) URL. These endpoints are local-companion only, require an approved Origin and do not provide arbitrary command execution.

## Streaming and WebSockets

`POST /commands/stream` streams chat over HTTP using server-sent events. It is the production method because Vercel WebSockets are disabled.

The local development backend also exposes `ws://127.0.0.1:8787/ws/session` for live stats and session events. It is not a production Vercel interface.

## Status codes

- `200`: successful read/update or command
- `201`: resource/session created
- `204`: successful deletion/revocation with no response body
- `401`: missing/invalid bearer token or pairing code
- `403`: disallowed origin, host or client
- `404`: unavailable local-only feature or missing resource
- `413`: voice upload exceeds 25 MB
- `415`: unsupported audio format
- `422`: invalid request or unavailable model selection
- `429`: authentication rate limit or hosted shared-key daily quota
- `502`/`503`: upstream provider, Ollama or local model unavailable
