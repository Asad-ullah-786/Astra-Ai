# ASTRA Project Documentation

ASTRA is a local-first personal assistant for Windows, with an optional hosted Vercel website. The local app can use Ollama, local push-to-talk transcription, approved memory, tasks and safe, allowlisted Windows actions. Hosted deployment has different capabilities and privacy boundaries; it cannot access a visitor's computer without the separately paired Windows companion.

## Features

- React and Vite command center with dashboard, AI chat, conversation archive, voice, system, memory, tasks, calendar, knowledge, automation, research, skills, agents, activity and settings pages.
- FastAPI backend with SQLite locally and PostgreSQL for Vercel.
- Ollama local-model discovery, selection and streaming chat.
- Optional Gemini and OpenAI provider integrations. Their prompts and relevant saved-memory context are sent to the selected provider.
- Explicitly saved personal memories and local knowledge search.
- DuckDuckGo web search with returned source links.
- English and Urdu push-to-talk transcription with a local Faster-Whisper model. Recording starts only after the user acts; wake-word and background listening are not enabled.
- Persistent tasks, calendar entries and local due-task reminders.
- Allowlisted application launching and user-selected single-frame screen capture. Arbitrary shell execution, broad file access, and background browser control are not available.
- Optional Windows companion pairing for a hosted website to request approved local actions and local Ollama chat.

Feature availability depends on environment and configuration. The module directory and Settings page report provider/device status; an unconfigured provider is not necessarily active.

## Application pages

| Page | Route | Purpose |
| --- | --- | --- |
| Dashboard | `/` | Status, system snapshot and shortcuts |
| AI Chat | `/chat` | Chat using the selected provider |
| Agents | `/agents` | Capability directory; not autonomous background agents |
| Voice | `/voice` | User-triggered push-to-talk and spoken replies |
| System | `/system` | Host system readings |
| Memory | `/memory` | Explicitly saved personal memories |
| Tasks | `/tasks` | Persistent task management |
| Calendar | `/calendar` | Month calendar backed by task due dates |
| Conversations | `/conversations` | Search, resume and delete saved chats |
| Knowledge | `/knowledge` | Local knowledge search |
| Automation | `/automation` | Pairing and allowlisted device actions |
| Skills | `/skills` | Capability directory |
| Research | `/research` | Web search |
| Activity | `/activity` | Local activity history |
| Settings | `/settings` | Model, provider, voice and display settings |

## Run locally

See [SETUP.md](SETUP.md) for installation, configuration, local AI and companion setup.

Default development URLs:

- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:8787`
- Swagger UI: `http://127.0.0.1:8787/docs`
- ReDoc: `http://127.0.0.1:8787/redoc`

The local Vite server proxies `/api` and `/ws` to the backend.

## Hosted service

The repository supports a Vercel frontend/API deployment. Hosted deployment requires managed PostgreSQL and server-side secrets. Visitors receive a private guest workspace with a 12-hour browser-session token; closing the tab ends access. Guest records are scoped to that identity and cannot be recovered or moved to another device.

The hosted service does not have a visitor's local hardware readings, microphone audio, Ollama installation, or Windows controls. Its system readings describe the hosted runtime. Production chat uses HTTP streaming rather than WebSockets. The optional Windows companion is a separate, explicitly paired local service.

For deployment environment variables, guest quota, provider billing and companion setup, see the Vercel section in the repository [README](../README.md).

## Storage and privacy

- Local database defaults to `data/astra.db`; the local companion uses its own database.
- Hosted guest data is stored in the configured PostgreSQL database.
- Locally selected Ollama processes chat on the configured Ollama host. A hosted website cannot access visitor `localhost`.
- Gemini/OpenAI calls send conversation context to the selected cloud provider. Keep local Ollama selected for local-only chat.
- Personal memories are saved only through explicit user actions.
- Research terms are sent to DuckDuckGo; activity records completion, not the query.
- Voice recording requires a user action and is processed locally by the local backend. The hosted backend does not provide local Whisper transcription.
- Screen share and camera/microphone permissions are controlled by the browser. Camera preview is not uploaded; screen capture requires an explicit browser share selection.
- Never commit API keys, database URLs, or other secrets.

## Safety limits

- The local backend only binds to loopback addresses and rejects non-local requests.
- Device requests require an approved website origin and a short-lived pairing session.
- Only supported applications and validated public HTTP(S) URLs can be opened.
- ASTRA does not provide arbitrary shell execution, general keyboard/mouse control, or unrestricted file operations.
- Website/editor integration opens supported apps but does not control VS Code Copilot or Cursor Agent.

## Tests

```bat
cd backend
.venv\Scripts\python.exe -m pytest
cd ..\frontend
npm test
npm run build
```

The frontend also has `npm run lint`.

## More documentation

- [Setup Guide](SETUP.md)
- [API Reference](API_REFERENCE.md)
- [Architecture](ARCHITECTURE.md)
- [Implementation Roadmap](ROADMAP.md)
