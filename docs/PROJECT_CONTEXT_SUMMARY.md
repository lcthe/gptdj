# GPTDJ Project Context Summary

## 1. Current Project Snapshot

`GPTDJ` is no longer only a visual prototype.

The repository already contains:

- a `pnpm` monorepo
- a `Next.js 15` web app with a fairly complete single-page radio/player UI
- a `Fastify` API service with chat, NetEase login, playlist sync, session, and persisted library APIs
- PostgreSQL-backed music-source persistence
- Redis-backed session storage with in-memory fallback
- a NetEase-backed real audio resolution path for playable imported tracks
- basic PWA support on the frontend

The product direction is still the same:

- web-first
- PWA-capable
- conversational AI DJ
- playlist import plus AI-assisted playback planning
- a radio-console style listening experience instead of a generic music dashboard

## 2. Repository Layout

```text
gptdj/
├─ apps/
│  ├─ web/                     # Next.js frontend
│  └─ server/                  # Fastify backend
├─ docs/                       # Product / architecture / roadmap docs
├─ package.json
├─ pnpm-workspace.yaml
└─ pnpm-lock.yaml
```

Important server subfolders:

- `apps/server/src/`
- `apps/server/sql/migrations/`

Important frontend files:

- `apps/web/app/page.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/globals.css`
- `apps/web/components/service-worker-register.tsx`
- `apps/web/public/manifest.webmanifest`
- `apps/web/public/sw.js`

## 3. Stack Actually In Use

### Workspace

- package manager: `pnpm@9`
- workspace config: `pnpm-workspace.yaml`
- root scripts:
  - `pnpm dev:web`
  - `pnpm dev:server`
  - `pnpm build`
  - `pnpm lint`
  - `pnpm typecheck`

### Frontend

- `Next.js 15.0.0`
- `React 18.3.1`
- `TypeScript`
- `Tailwind CSS`
- single-page client-heavy UI in `apps/web/app/page.tsx`
- `wavesurfer.js` is used for audio waveform rendering

### Backend

- `Fastify 5`
- `TypeScript`
- `Zod` for request/env validation
- `pg` for PostgreSQL
- `dotenv` for environment loading
- Redis client usage in session storage
- NetEase integration via `@neteasecloudmusicapienhanced/api`

### Infrastructure Shape

- PostgreSQL: persistent storage for source accounts, playlists, tracks, plans, sessions
- Redis: NetEase session storage
- in-memory session fallback when Redis is unavailable
- external LLM providers:
  - `deepseek`
  - `dashscope`
  - `openai`
  - `openai-compatible`
  - `anthropic`

## 4. Frontend State

The frontend has moved well beyond a static landing page.

### 4.1 Current UX Surface

`apps/web/app/page.tsx` now contains one large client-side experience with:

- player UI
- play / pause / previous / next controls
- waveform visualization through `wavesurfer.js`
- volume control
- live clock / on-air presentation
- queue list
- bilingual copy support (`zh` / `en`)
- theme switching (`night` / `day`)
- chat UI
- NetEase login and import UI
- persisted playlist browsing UI

### 4.2 Frontend Runtime Behavior

The page is still implemented as a monolithic component, but it already performs real integration work:

- calls backend chat API
- starts NetEase QR login
- polls QR authorization result
- submits cookie login
- restores NetEase session from browser cookie
- loads synced playlists
- loads playlist tracks from persisted library
- updates player queue using returned chat plan data
- builds dynamic audio proxy URLs for playable NetEase tracks
- plays audio through the local `/api/audio` proxy route

### 4.3 PWA Layer

Current PWA-related implementation is real but still lightweight:

- metadata and icons in `apps/web/app/layout.tsx`
- manifest in `apps/web/public/manifest.webmanifest`
- service worker registration in `apps/web/components/service-worker-register.tsx`
- offline shell files in `apps/web/public/sw.js` and `apps/web/public/offline.html`

Current PWA status:

- installable shell direction is in place
- offline strategy is basic
- there is no advanced install funnel, versioning strategy, or background sync flow yet
- in local development, service worker registration is intentionally disabled and existing registrations are cleaned up to avoid stale `_next` asset caches on `localhost`

## 5. Backend State

The backend is no longer just a mock API layer.

### 5.1 Current Capabilities

`apps/server/src/index.ts` exposes:

- `GET /health`
- `GET /api/db/status`
- `POST /api/chat`
- `GET /api/scenes`
- `POST /api/plans/preview`
- `POST /api/netease/qr/start`
- `POST /api/netease/qr/check`
- `POST /api/netease/login/status`
- `POST /api/netease/playlists`
- `POST /api/netease/sync`
- `GET /api/netease/session/:sessionId`
- `DELETE /api/netease/session/:sessionId`
- `GET /api/netease/sync-jobs/:jobId`
- `GET /api/library/playlists`
- `GET /api/library/playlists/:sourcePlaylistId/tracks`
- `GET /api/audio/track/:sourceTrackId`

### 5.2 What These APIs Do

- health and DB endpoints verify process and database connectivity
- chat endpoint sends conversation plus optional library context to the configured LLM
- NetEase endpoints handle QR login, cookie login verification, playlist listing, and sync orchestration
- library endpoints read persisted playlists and tracks back from PostgreSQL
- audio endpoint resolves a real NetEase playback URL for a synced track id using the authenticated session cookie
- sync jobs are tracked in memory during server runtime

### 5.3 Runtime Design Notes

- CORS is enabled with `origin: true`
- Fastify logging supports pretty output via `pino-pretty`
- request bodies are validated with `Zod`
- session auth for NetEase endpoints uses `x-gptdj-session-id`
- active sync-job state is kept in a process-local `Map`

## 6. LLM Integration Status

The LLM path is already wired in the server.

### 6.1 Current Chat Flow

`apps/server/src/chat.ts`:

- validates incoming messages and optional library context
- builds a language-aware system prompt
- can inject synced playlist and queue context into the prompt
- supports two response styles:
  - plain conversational reply
  - structured JSON reply containing a queue plan

### 6.2 Queue Planning Model

The structured reply format already supports:

- `keep_queue`
- `append_queue`
- `replace_queue`

Returned plans include:

- plan title
- reason
- track list with source ids and metadata

This means the project already has an end-to-end shape for:

- user message
- LLM response
- optional structured queue mutation
- frontend queue update

### 6.3 Provider Resolution

`apps/server/src/llm-config.ts` resolves provider settings from env and maps defaults for:

- `dashscope`
- `deepseek`
- `openai`
- `anthropic`

`LLM_BASE_URL` can override the default endpoint.

## 7. NetEase Integration Status

This is currently the most substantial real product feature in the repo.

### 7.1 Implemented Flow

`apps/server/src/netease.ts` and `apps/web/app/page.tsx` together support:

- generating QR login key and image
- checking QR authorization status
- verifying login status from cookie
- fetching the user profile
- fetching user playlists
- selecting playlists to import
- syncing playlist tracks into the project database
- reloading synced playlists later from the local library
- resolving playable audio for imported tracks through `song_url_v1`

### 7.2 Sync Behavior

Sync jobs currently:

- run in-process
- use concurrency `1`
- persist each playlist and its tracks into PostgreSQL
- collect warnings when individual playlist track fetches fail
- allow partial success

### 7.3 Important Constraint

The project currently depends on third-party NetEase APIs and browser-derived cookies / QR login. That is one of the biggest product and engineering risks in the codebase.

### 7.4 Playback Source Status

The project has now moved beyond demo playback for imported tracks.

Current playback model:

- frontend stores synced playlist metadata locally in UI state
- playable imported tracks are converted into `/api/audio?trackId=...&sessionId=...` proxy URLs
- the web app proxy asks the backend to resolve a real NetEase audio URL for the given track
- the backend uses the authenticated NetEase session cookie to fetch the playable source URL
- `wavesurfer.js` then plays the proxied stream in the browser

Current limitations:

- only tracks that NetEase reports as playable can be turned into live audio
- playback still depends on third-party NetEase URL resolution succeeding at request time
- this is a practical playback bridge, not yet a generalized multi-source media architecture

## 8. Data Persistence Model

### 8.1 Database Connection

`apps/server/src/db.ts`:

- creates a PostgreSQL pool from `DATABASE_URL`
- sets `search_path` to `${DATABASE_SCHEMA},public`
- exposes a health check

### 8.2 Migrations

There is a custom migration runner in `apps/server/src/migrate.ts`.

Current migration folder:

- `apps/server/sql/migrations/0001_initial_schema.sql`

Current schema includes:

- `schema_migrations`
- `app_users`
- `music_source_accounts`
- `source_playlists`
- `tracks`
- `source_playlist_tracks`
- `playback_plans`
- `radio_sessions`

### 8.3 Current Persistence Coverage

Already persisted:

- imported music source accounts
- source playlists
- playlist tracks
- track metadata

Not persisted yet:

- resolved audio URLs
- playback-source cache records

Defined in schema but not deeply exercised yet:

- app users
- playback plans
- radio sessions

## 9. Session Storage

`apps/server/src/session-store.ts` uses:

- Redis first
- in-memory fallback second

Current behavior:

- NetEase session payload is stored under `gptdj:netease:session:*`
- session TTL is 30 days
- if Redis connection fails, the server silently falls back to process memory

This is useful for local development, but in production it has consequences:

- in-memory sessions disappear on restart
- multi-instance deployment would not share fallback session state

## 10. Environment and Configuration

### 10.1 Server Env Variables

Current server env validation expects:

- `PORT`
- `HOST`
- `APP_NAME`
- `LOG_LEVEL`
- `LOG_PRETTY`
- `REDIS_URL`
- `DATABASE_URL`
- `DATABASE_SCHEMA`
- `LLM_PROVIDER`
- `LLM_MODEL`
- `LLM_BASE_URL`
- `LLM_API_KEY`
- `DEEPSEEK_API_KEY`
- `DASHSCOPE_API_KEY`

### 10.2 Current Local Reality

In this workspace, `apps/server/.env` is already present and points to non-local infrastructure rather than only localhost defaults.

That means:

- this repo is being used against a real external Redis/PostgreSQL environment
- environment safety matters
- docs and scripts should avoid assuming a blank local-only setup

Do not store secrets in docs. Keep only variable names and usage patterns here.

## 11. Commands and Practical Development Workflow

### 11.1 Root Commands

- `pnpm install`
- `pnpm dev:web`
- `pnpm dev:server`
- `pnpm build`
- `pnpm lint`
- `pnpm typecheck`

### 11.2 Typical Local Startup

1. Install dependencies with `pnpm install`
2. Prepare `apps/server/.env`
3. Start server with `pnpm dev:server`
4. Start web with `pnpm dev:web`
5. Sign in to NetEase and import at least one playlist before expecting real track playback

Expected dev endpoints:

- web: `http://localhost:3000`
- server: `http://localhost:4000`
- health: `http://localhost:4000/health`

### 11.3 Database Migration

There is a migration runner, but no root convenience script is currently exposed for it.

Current migration entrypoint:

- `apps/server/src/migrate.ts`

This is an area worth formalizing with package scripts next.

## 12. What Is Outdated In The Older Summary

The previous version of this document understated the current implementation level.

It was outdated in several important ways:

- backend is not only mock anymore
- PostgreSQL integration is real
- Redis-backed session storage is real
- LLM config and provider routing are real
- NetEase login and playlist sync are real
- frontend is not only static mock UI anymore
- imported playable tracks can now use a real NetEase-backed playback path instead of demo audio

The project is still pre-MVP, but it now has a meaningful vertical slice.

## 13. Current Risks and Gaps

### 13.1 Architecture / Code Shape

- `apps/web/app/page.tsx` is very large and mixes UI, player logic, chat logic, NetEase flows, and state management
- shared API types are duplicated between frontend and backend instead of living in a shared package
- sync job state is process-local and will not survive restarts

### 13.2 Product / Platform Risks

- NetEase access stability is a major dependency risk
- legal / playable audio sourcing is still unresolved
- real playback currently depends on NetEase URL resolution and session validity

### 13.3 Operational Risks

- Redis fallback to memory may hide infrastructure problems during development
- database migrations exist but developer ergonomics are incomplete
- some environment and dependency assumptions may drift if `pnpm install` is not rerun after package changes

## 14. Best Next Steps

### 14.1 Engineering Priorities

1. Split `apps/web/app/page.tsx` into focused components and hooks.
2. Create a shared types/contracts package for API request and response shapes.
3. Add package scripts for DB migration commands.
4. Persist sync-job state more durably or explicitly scope it to local dev only.
5. Add tests for chat API, NetEase sync flow, and persisted library reads.

### 14.2 Product Priorities

1. Convert imported playlist data into a more reliable playback-planning loop.
2. Harden the current NetEase playback bridge into a clearer playback-source abstraction.
3. Decide how queue plans should be saved, reused, or edited by the user.
4. Clarify whether NetEase is the only initial source or just the first adapter.

### 14.3 UX Priorities

1. Break the current single-page UI into clearer information zones.
2. Improve install / offline UX for the PWA.
3. Expose sync progress, partial failures, and library freshness more clearly.
4. Add better error states around LLM config and external service failures.

## 15. Files Worth Reading First

For a new engineer or AI agent, these are the highest-value entry points:

1. `README.md`
2. `docs/PROJECT_CONTEXT_SUMMARY.md`
3. `docs/product-brief.md`
4. `docs/architecture.md`
5. `apps/web/app/page.tsx`
6. `apps/web/app/layout.tsx`
7. `apps/server/src/index.ts`
8. `apps/server/src/chat.ts`
9. `apps/server/src/netease.ts`
10. `apps/server/src/music-source-store.ts`
11. `apps/server/src/session-store.ts`
12. `apps/server/sql/migrations/0001_initial_schema.sql`

## 16. Bottom Line

Current GPTDJ is best understood as:

- a real full-stack prototype rather than only a concept shell
- a web/PWA-first AI DJ product experiment
- a repository with one meaningful end-to-end slice already working:
  - import NetEase playlists
  - persist music metadata
  - feed library context into chat
  - let the UI update queue state from LLM output
  - resolve and play real NetEase audio for playable imported tracks

It is still missing the hardest product parts:

- stable and provider-independent playable audio sourcing
- robust domain boundaries
- durable realtime/session architecture
- production-grade testing and operational polish

But it now has enough real surface area that future work should be planned as feature hardening and refactoring, not only greenfield scaffolding.
