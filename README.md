# Multi-Agent Office

<!-- One sentence: what it is, and that it uses raw LLM API calls with no agent frameworks -->

**Demo video:** <!-- link -->

<!-- Screenshot or GIF of the dashboard: ![Dashboard](docs/dashboard.png) -->

## What it does

<!-- 3-4 lines: add a task -> manager splits it -> 3 workers run the pieces in parallel -> manager checks each result -> summary in chat -->

## Features

<!-- Bullets. Only what exists in the code. -->

## Architecture

```mermaid
flowchart LR
  UI[React dashboard] --> API[Express API]
  API --> DB[(SQLite)]
  %% Add: manager, queue, 3 worker loops, LLM, verifier
```

## How a task flows

<!-- Numbered steps from POST /tasks to the manager's summary in chat -->

## Task state machine

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> in_progress: claimed by a worker
  queued --> failed: planning failed
  in_progress --> done: result approved
  in_progress --> failed: out of retries
  in_progress --> queued: retry or crash recovery
  done --> [*]
  failed --> [*]
```

Invalid transitions throw an error.

## Key design decisions

| Problem | Solution | Why |
|---|---|---|
| Two workers grab the same task | <!-- yours --> | <!-- yours --> |
| LLM is slow or fails | | |
| Server crashes mid-task | | |
| LLM returns bad JSON | | |
| A worker returns bad work | | |
| A half-saved plan | | |
| Developing without spending API quota | | |

## Tech stack

<!-- One line each: Node 22+, Express 5, Prisma 7 + SQLite, zod, React + Vite, Groq API via fetch -->

## API endpoints

| Method | Path | Description |
|---|---|---|
| GET | /health | Server heartbeat |
| GET | /agents | All agents and their status |
| GET | /tasks | All tasks and subtasks |
| POST | /tasks | Create a task; the manager plans it |
| GET | /chat | Chat history |
| POST | /chat | Message the manager |

## Getting started

Requires Node 22 or newer.

```bash
# Backend
cd Backend
npm install
cp .env.example .env
npx prisma migrate deploy
npx prisma generate
npm run seed
npm run dev

# Frontend (second terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. It runs fully in mock mode without an API key.

| Variable | Purpose |
|---|---|
| PORT | Backend port (default 5003) |
| DATABASE_URL | SQLite file, e.g. `file:./dev.db` |
| LLM_MODE | `mock` (no API) or `real` |
| GROQ_API_KEY | Needed only in real mode |
| LLM_MODEL | Model name from your Groq model list |

## Testing failures in mock mode

<!-- Explain what [fail], [hang] and [reject] in a task title do -->

## Problems I hit and how I fixed them

<!-- Each one: problem, cause, fix, in 1-2 lines -->

## Known limitations and future improvements

<!-- Honest list: single process and SQLite, polling, chat doesn't know about tasks, LLM verifying an LLM, same model for all workers, no auth, no automated tests -->

## Author

<!-- Name, LinkedIn, GitHub -->