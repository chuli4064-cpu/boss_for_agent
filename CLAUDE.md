# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**Agent Dispatch Center** (多智能体协同调度平台, currently v32) — a multi-agent orchestration console. The repo contains **two independent backends** plus a React frontend:

- `server/` — **the current/primary backend**: Node.js + Express + TypeScript, SQLite metadata store, real PostgreSQL/MySQL connectivity. This is what new work targets.
- `backend/` — **legacy Python agent platform** (stdlib-only `http.server`, no framework). Still maintained: it is the only thing covered by CI and tests. Serves the website-agent / action-manifest use case, not the dispatch console.
- `frontend/agent-dispatch-center/` — React 19 + TypeScript + Vite + Tailwind SPA. Builds into `static/boss-console/`, which `server/` then serves.

The two backends are **not** wired together — they are separate apps that happen to share the repo, some API path conventions (`/api/...`), and the `static/` + `data/manifests/` directories. Don't assume a change in one affects the other.

## Commands

### Node backend (`server/`) — primary
```bash
cd server
npm install --cache ../.npm-cache
npm run db:seed     # seed SQLite (server/data/app.db)
npm run dev         # runs src/app.ts via node --experimental-strip-types, port 8000
npm run typecheck   # tsc --noEmit
npm run db:init     # create schema only, no seed data
```
There is no build step — TypeScript runs directly through Node's `--experimental-strip-types`. Serves both the REST API (`/api`) and the built frontend at `http://127.0.0.1:8000`.

### Frontend (`frontend/agent-dispatch-center/`)
```bash
npm install
npm run dev      # vite dev server on 127.0.0.1:5173
npm run build    # tsc --noEmit + vite build -> ../../static/boss-console (index.v<N>.html)
```

### Python backend (`backend/`) — legacy, but the CI-tested path
```bash
python backend/app.py                      # ThreadingHTTPServer on 127.0.0.1:8080
python -m unittest discover -s tests       # run all tests
python -m unittest tests.test_http_api     # single test module
python scripts/validate_manifest.py data/manifests/expense-system.json
```
CI (`.github/workflows/ci.yml`, windows-latest) only exercises the Python side: `py_compile`, unittest discover, manifest validation, and SKILL.md frontmatter checks. **There are no automated tests for `server/` or the frontend** — verify those manually.

PowerShell launch scripts for the multi-service demo stack live in `scripts/` (`start_boss_demo_stack.ps1`, `start_8000_*.ps1`, etc.).

## Architecture — Node backend (`server/`)

Deliberately thin and layered; almost all logic lives in two files:

- `src/app.ts` — Express bootstrap. Loads `.env` manually (no dotenv dep), inits SQLite schema, registers the env-configured PostgreSQL source, mounts `/api`, serves `static/boss-console` as SPA fallback, handles graceful shutdown (closes PG pools + SQLite).
- `src/routes/index.ts` — flat list of every REST route. **This is the API surface map** — read it first to find an endpoint. Routes are thin: each just calls a `mvpService` function via the `send`/`created` wrappers in `controllers/apiController.ts`.
- `src/services/mvpService.ts` (~1400 lines) — **all business logic**: every entity's CRUD (agents, workflows, runs, run steps, tools, knowledge, roles/permissions, database connections) plus dashboard/permission/knowledge aggregations. DB passwords are encrypted here with AES-256-GCM (`encryptSecret`/`decryptSecret`, key derived from `DB_ENCRYPTION_KEY`); the `password` field is never returned to the client.
- `src/services/databaseRuntime.ts` — the live PostgreSQL layer: connection pooling (`pg.Pool` cached per connection), `information_schema` introspection, masked previews, and **read-only SELECT-only** query execution.
- `src/db/` — `index.ts` (SQLite handle via `node:sqlite` `DatabaseSync`, WAL mode, helper query/`makeId`/JSON funcs), `schema.ts`, `seed.ts`.

Key invariants:
- **The frontend never connects to a database and never sees DB credentials.** All DB access is proxied through the backend; secrets stay server-side, encrypted at rest.
- SQLite holds *metadata* (agent/workflow/run definitions, connection configs). Remote PostgreSQL/MySQL connections are the *managed data sources* configured through the Database page.
- `FILL_AGENT_DATABASE_URL` / `FILL_AGENT_DATABASE_NAME` env vars auto-register a real PostgreSQL data source on boot (`bootstrapDatabaseConnectionFromEnv`).

## Architecture — Frontend

- Entry `src/main.tsx` → `routes/AppRoutes.tsx`: `react-router-dom` v7 BrowserRouter. Ten pages (Dashboard, Agents, Workflows/OrchestrationCanvas, Runs, Traces, Tools, Knowledge, Database, Permissions, Settings) wrapped in `components/layout/AppLayout`. Legacy `#hash` URLs are redirected to path routes.
- `src/api/*.ts` — one module per domain, all built on `src/api/client.ts` (typed `get/post/put/patch/del`, `ApiError`, 12s timeout). API base from `VITE_API_BASE_URL`.
- **Mock fallback**: `withMockFallback` + the `src/data/mock*.ts` files let every page render without a backend when `VITE_ENABLE_MOCK_FALLBACK=true` (default). When adding an API call, follow the existing pattern of wrapping the real request with a mock fallback so the UI degrades gracefully.
- `components/<domain>/` holds per-page presentational components; `components/ui/` is the shared primitive kit (Button, Card, Badge, Tabs, etc.). Icons go through `#lucide` (`src/icons/lucide.ts`), not direct `lucide-react` imports.

## Architecture — Python backend (`backend/`)

Service-oriented, all wired in `agent_platform/service.py` (`PlatformServices`), dispatched by a hand-rolled router in `backend/app.py` (`do_GET`/`do_POST`/`do_PATCH` matching path prefixes). Notable services: `registry` (action manifests from `data/manifests/`), `orchestrator` + `model_gateway` (rule-based, designed to be swapped for a real model), `control` (in-memory agent instances/task runs), `run_trace`, `confirmations` (tokens for high-risk actions), `permissions`, `knowledge`, `database`. Runtime state (audit log, knowledge/database stores) is written to `runtime/` as JSONL/JSON.

Security model: backend only executes actions present in a site's manifest; high-risk actions (submit/delete/approve/payment) require `requires_confirm: true` and a confirmation token; all sensitive actions are audited to `runtime/audit-log.jsonl`.

The `embed-site-agent` skill (`skills/`) scaffolds and validates site-agent integrations (action manifests + SDK snippet) for this Python platform — see `skills/embed-site-agent/SKILL.md`.

## Conventions

- Code comments, commit messages, docs, and UI strings are predominantly **Chinese**; match the surrounding language of the file you edit.
- `docs/` contains design and change records (`architecture.md`, `modification-record.md`, `release-manifest.md`, etc.); `agent_dispatch_center_design.md` at root is the product/UX design spec.
- Never commit real DB passwords. `.env` files are local-only; `.env.example` files document the expected keys.
- 用全中文回复我