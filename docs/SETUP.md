# ASTRA Setup Guide

This guide covers the local Windows application. Hosted deployment is configured separately in Vercel and requires PostgreSQL plus server-side secrets.

## Requirements

- Windows 10/11
- Python version specified by `backend/.python-version` (Python 3.12; Python 3.11 or newer is supported)
- Node.js and npm
- Ollama for local model chat

Voice transcription uses the Python dependencies in `backend/requirements.txt` and downloads the local Faster-Whisper model the first time it is installed.

## Install

From the repository root:

```bat
py -3.12 -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd frontend
npm install
cd ..
```

## Start ASTRA

```bat
start_astra.bat
```

The launcher starts the API and Vite development server in separate terminal windows. Open `http://127.0.0.1:5173`.

The backend prints a one-time device pairing code in its console. The code expires after five minutes and can be used once to pair a browser with the local companion/device API.

Manual start:

```bat
cd backend
.venv\Scripts\python.exe -m app.main
```

In another terminal:

```bat
cd frontend
npm run dev
```

API docs: `http://127.0.0.1:8787/docs`.

## Local model (Ollama)

1. Install Ollama from [ollama.com/download](https://ollama.com/download).
2. Download a model, for example:

   ```bat
   ollama pull qwen2.5:3b
   ```

3. Ensure Ollama is running and `ollama list` shows the model.
4. Open ASTRA Settings, check the Ollama connection, select an installed model and apply it.
5. Chat in AI Chat.

Do not expose a local Ollama server directly to the public internet. Model generation needs additional RAM beyond the model file size.

## Optional Gemini/OpenAI providers

For local backend use, set either or both server-side variables in `backend/.env`, then restart the backend:

```env
GEMINI_API_KEY=your-gemini-key
OPENAI_API_KEY=your-openai-key
```

ASTRA checks the configured provider and lists available models in Settings. Prompts and relevant memory context are sent to whichever cloud provider/model is selected. Use an Ollama model for local-only chat.

The UI also supports a user's own Gemini or OpenAI key for chat; that key is sent with chat requests and held by the browser in session storage. Provider companies may bill according to their account and terms.

## Voice setup

1. Open the Voice page and install/download the local speech model if the page reports it is not ready.
2. Grant microphone permission when the browser prompts.
3. Start recording explicitly with the push-to-talk control.

Audio is submitted to the local backend for transcription, temporarily processed, then deleted. Supported transcription languages include English and Urdu; automatic language detection is available. The hosted backend cannot run the local voice model. Wake-word and background listening are not enabled.

## Optional cloud/website use

The production site is `https://astra-ai-786.vercel.app`. To pair with a local Windows companion:

1. Download the repository (or latest companion archive), extract it.
2. Run `install_companion.bat` once.
3. Run `start_companion.bat` and leave its console open.
4. Copy the one-use pairing code printed in the console.
5. On the ASTRA website, open Automation and pair this browser with that code.

Pairing is tab-scoped and expires after 12 hours. Restart the companion for another pairing code. Only allowlisted app launches and validated public website opening are available; arbitrary shell commands are not supported. The browser may ask for local-network permission.

The hosted service cannot use a visitor's local Ollama or report that visitor's PC system stats without a paired local companion. For using Ollama through the hosted website, the operator must configure a separately hosted public HTTPS Ollama service; do not make a local Ollama server public.

## Vercel deployment (operator)

The root `vercel.json` configures the Vercel deployment. Set the Vercel project's Root Directory to the repository root. Configure:

- `ASTRA_DATABASE_URL`: pooled managed PostgreSQL connection URL. `DATABASE_URL` and `POSTGRES_URL` are accepted aliases.
- `ASTRA_API_TOKEN`: unique secret at least 32 characters long. It signs guest sessions and must never be exposed to visitors or frontend build variables.
- `GEMINI_API_KEY` and/or `OPENAI_API_KEY`: optional project provider keys used for shared-key chat.
- `ASTRA_OLLAMA_URL`: optional public HTTPS address of a separately hosted Ollama service.
- `ASTRA_OLLAMA_API_KEY`: optional gateway bearer key for the hosted Ollama service.

Each guest gets up to 20 shared-key AI messages per UTC day. After the allowance, guests can provide their own Gemini/OpenAI key. Project-owned keys and guest quotas are server-side. Production WebSockets are disabled; the frontend uses HTTP streaming.

## Useful configuration variables

| Variable | Default | Description |
| --- | --- | --- |
| `ASTRA_ENV` | `development` | Environment label |
| `ASTRA_HOST` | `127.0.0.1` | Local bind host; non-local binds are refused |
| `ASTRA_PORT` | `8787` | Backend port |
| `ASTRA_LOG_LEVEL` | `INFO` | Log verbosity |
| `ASTRA_API_TOKEN` | empty locally | Optional local bearer token; required as a strong signing secret in Vercel |
| `ASTRA_DATABASE_URL` | local SQLite | SQLite locally or PostgreSQL for Vercel |
| `ASTRA_CORS_ORIGINS` | local UI and production ASTRA origin | Comma-separated allowed browser origins |
| `ASTRA_STATS_INTERVAL` | `2` | Local WebSocket system-stats interval, seconds |
| `ASTRA_OLLAMA_URL` | `http://127.0.0.1:11434` | Ollama server base URL |
| `ASTRA_OLLAMA_API_KEY` | empty | Optional Ollama gateway key |
| `GEMINI_API_KEY` | empty | Optional Gemini server key |
| `OPENAI_API_KEY` | empty | Optional OpenAI server key |

Configuration is loaded from `backend/.env` and process environment variables.

## Tests and checks

```bat
cd backend
.venv\Scripts\python.exe -m pytest
cd ..\frontend
npm test
npm run lint
npm run build
```

## Troubleshooting

- **Backend unavailable:** check the backend terminal and `logs/astra.log`; confirm port 8787 is free.
- **Frontend unavailable:** install Node dependencies with `npm install`; confirm port 5173 is free.
- **Ollama unavailable:** start Ollama and verify the selected model with `ollama list`.
- **Voice not ready:** install backend requirements and download the local voice model from Voice settings.
- **401 on local API:** if `ASTRA_API_TOKEN` is configured, enter the same value in ASTRA Settings.
- **Companion pairing fails:** restart the companion for a fresh code, pair within five minutes, and verify browser local-network permission.
- **Cloud database error:** Vercel requires managed PostgreSQL; SQLite is intentionally rejected in hosted mode.
