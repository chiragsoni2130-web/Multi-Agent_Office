# Multi-Agent Office

A small team of AI agents that works like an office. You give the manager a task, it splits it up, and three workers handle the pieces at the same time.

It runs on plain LLM API calls. I built the coordination myself (queue, retries, and crash recovery), with no agent frameworks.

## Screenshots

These screenshots were taken in mock mode (`LLM_MODE=mock`), so no real API calls were made. The task output is placeholder text, but the flow, statuses, and failure handling are the real system.

![Workers running a task](docs/dashboard-working.png)
*Three workers handling subtasks in parallel.*

![Work done!](docs/work-done.png)
*A completed task with its combined result and the manager's summary.*

![Failed task](docs/failed-task.png)
*Retries exhausted, with the failure reasons shown.*

![Chat tab](docs/chat-tab.png)
*Summary of tasks given by the manager is shown in the chat tab.*

## How it works

```mermaid
flowchart LR
  UI[React dashboard]
  API[Express API]
  DB[(SQLite)]
  MGR[Manager]
  WORKERS["Three worker loops<br/>researcher, writer, coder"]
  REV[Manager review]
  SUM[Manager summary]
  LLM[LLM API]
  REC["Crash recovery<br/>on startup"]

  UI -->|"add task or chat"| API
  API -->|"tasks, agents, chat<br/>polled every 2s"| UI
  API <-->|"save and read"| DB
  API -->|"plan task"| MGR
  MGR <-->|"split into subtasks"| LLM
  MGR -->|"validated subtasks"| DB
  DB -->|"claim queued subtask"| WORKERS
  WORKERS <-->|"do the work"| LLM
  WORKERS -->|"result"| REV
  REV <-->|"approve or reject"| LLM
  REV -->|"done, retry or failed"| DB
  REV -->|"all subtasks finished"| SUM
  SUM -->|"chat message"| DB
  REC -->|"re-queue unfinished tasks"| DB
```

1. **Submit.** `POST /tasks` validates the title and saves a parent task as `queued`.
2. **Plan.** The manager asks the LLM to split the task into 2-4 subtasks as JSON. The reply is validated with `zod` and saved in one transaction, and the parent moves to `in_progress`. An invalid plan marks the parent `failed`.
3. **Claim.** Each worker loop checks the queue every 2 seconds and claims the oldest due subtask matching its specialty.
4. **Work and review.** The worker calls the LLM with a timeout, then the manager reviews the result.
5. **Outcome.** Approved work is `done`. An error, timeout, or rejection sends the subtask back to the queue after a growing delay (2s, then 4s), up to 2 retries, and then it is `failed`.
6. **Close.** When every subtask has finished, the parent closes as `done` (with the combined results) or `failed` (with the reasons), and the manager posts a summary in chat.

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

Moves made by the queue and workers go through a check that throws on illegal transitions.

## Key design decisions

The queue is the `Task` table, so there is no Redis or message broker.

| Problem | Solution | Why |
|---|---|---|
| Two workers take the same task | Claiming is one conditional update: set `in_progress` only if the task is still `queued`. Closing a parent works the same way | "Find, then update" leaves a gap where both workers see `queued`. One statement lets the database pick the winner |
| LLM is slow or fails | A per-task timeout, then retries with exponential backoff. The delay is stored as `availableAt` and workers only claim due tasks | Sleeping inside a worker would block it and be lost on restart |
| Server crashes mid-task | On startup, `in_progress` tasks are re-queued, agents reset, and finished parents closed | Nothing else would ever move a stuck task |
| LLM returns bad JSON | The JSON is cut out of the reply and validated with `zod` (shape, 2-4 subtasks, known specialty) | A prompt is a request, not a guarantee |
| A worker returns bad work | The manager approves or rejects each result, and a rejection uses the normal retry path | "Done" from a worker isn't proof |
| Half-saved plan | Subtasks are created in a single transaction | A parent with 2 of 3 subtasks would look complete with work missing |
| Developing without API spend | A mock LLM mode with triggers for each failure path | The retry, timeout, and verify paths can be tested offline and on demand |

## Tech stack

- **Backend:** Node.js 22+, Express 5, Prisma 7 with SQLite, `zod`
- **LLM:** Groq API called directly with `fetch`
- **Frontend:** React, Vite, Context API, plain CSS

## API

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Server heartbeat |
| GET | `/agents` | Agents and their status |
| GET | `/tasks` | Tasks and subtasks |
| POST | `/tasks` | Create a task; the manager plans it |
| GET | `/chat` | Chat history |
| POST | `/chat` | Message the manager |

## Getting started

Requires Node 22 or newer. It runs fully in mock mode, so no API key is needed.

```bash
# Backend
cd Backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npx prisma migrate deploy
npx prisma generate
npm run seed
npm run dev

# Frontend (second terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In `.env`, `LLM_MODE` is `mock` or `real`. Real mode also needs `GROQ_API_KEY` and `LLM_MODEL` (a model name from your Groq model list). The other variables are `PORT` (default 5003) and `DATABASE_URL` (`file:./dev.db`).

## Testing failures in mock mode

Add a trigger word to a task title:

| Trigger | Result |
|---|---|
| `[fail]` | The worker throws, so the subtasks retry and then fail |
| `[hang]` | The worker never answers, so the timeout fires (lower `TASK_TIMEOUT_MS` for a quick demo) |
| `[reject]` | The manager rejects the result, so the subtasks retry and then fail |

For crash recovery, stop the server within a second of sending a task, then restart it. The terminal shows `Recovered N stuck tasks`, and the work finishes.

## Problems I hit

- **Only 1 worker started instead of 3.** Two workers had been seeded with the manager role by mistake. Correcting `seed.js` changed nothing, because the seed used `upsert` with an empty `update`, which leaves existing rows untouched. *Fix:* corrected the rows in the database, and put the fields in `update` so reseeding can fix old data.
- **The generated Prisma client landed in the wrong folder.** The generator's `output` path was the default, so the client went to `Backend/generated` and not `src/generated`. Moving it by hand would have broken on the next regenerate. *Fix:* set `output` in the schema, deleted the stray folder, and regenerated.
- **The state machine caught an illegal retry.** A retry tried to move a task `failed → queued` and threw `Invalid task transition`. The cause was the wrong "from" status: a task being retried is still `in_progress`. *Fix:* `in_progress → queued`. The invalid move was rejected before any bad data was written.
- **The parent task never closed, with no error.** `finalizeParent` looked up the parent itself (`where: { id }`) instead of its subtasks (`where: { parentId }`), and a second transition used the wrong "from" status, so its conditional update changed zero rows without complaining. *Fix:* corrected both conditions. Lesson: when something silently does nothing, check the `where` conditions first.
- **The page jumped when switching tabs.** `scrollIntoView` scrolls every scrollable ancestor, including the whole page. *Fix:* set `scrollTop` on the list container instead, which can only move that box.

## Limitations and next steps

- Single process and SQLite. Postgres with row locking (`FOR UPDATE SKIP LOCKED`) would allow several servers to share the queue.
- The dashboard polls every 2 seconds. WebSockets would make updates instant.
- Chat is a direct line to the manager for quick questions. It can't create tasks or remember earlier messages, and adding that is the next feature.
- An LLM reviewing an LLM catches obvious failures, not subtle ones. Passing the rejection reason into the retry would help.
- All workers share one model and differ only in their prompts. There is no authentication and no automated tests.

## Author

**Chirag Soni**: [chiragsoni2130-web](https://github.com/chiragsoni2130-web) | [Chirag Soni](https://www.linkedin.com/in/chiragsony/) | chiragsoni2130@gmail.com