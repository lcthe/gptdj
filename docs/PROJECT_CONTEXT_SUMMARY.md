# GPTDJ Project Context Summary

## 1. Current Project Snapshot

`GPTDJ` is now a real full-stack prototype rather than a visual shell.

The repository currently includes:

- a `pnpm` monorepo
- a `Next.js 15` web app with a radio-style player, chat, playlist import, and queue management UI
- a `Fastify` API with chat, NetEase login, playlist sync, library read APIs, real audio resolution, and TTS endpoints
- PostgreSQL-backed music metadata persistence
- Redis-backed session storage with durable local file fallback
- NetEase real playback bridging for playable imported tracks
- Fish Audio TTS integration with backend proxy support
- lightweight PWA support on the frontend

The current product direction is still:

- web-first
- PWA-capable
- conversational AI DJ
- import external playlists, then let AI plan and adjust playback
- a radio-console listening experience rather than a generic music dashboard

## 2. Repository Layout

```text
gptdj/
|- apps/
|  |- web/                     # Next.js frontend
|  \- server/                  # Fastify backend
|- docs/                       # Product / architecture / roadmap docs
|- package.json
|- pnpm-workspace.yaml
\- pnpm-lock.yaml
```

Important server areas:

- `apps/server/src/`
- `apps/server/sql/migrations/`
- `apps/server/.env.example`

Important frontend areas:

- `apps/web/app/page.tsx`
- `apps/web/app/layout.tsx`
- `apps/web/app/globals.css`
- `apps/web/app/api/audio/route.ts`
- `apps/web/components/service-worker-register.tsx`
- `apps/web/public/manifest.webmanifest`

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
- `wavesurfer.js` for audio waveform rendering
- a single large client component in `apps/web/app/page.tsx`

### Backend

- `Fastify 5`
- `TypeScript`
- `Zod` for request/env validation
- `pg` for PostgreSQL
- `redis` for primary session storage
- `@neteasecloudmusicapienhanced/api` for NetEase integration
- `fish-audio` official SDK for TTS
- `undici` for global outbound proxy support

### Infrastructure Shape

- PostgreSQL: source accounts, playlists, tracks, plans, sessions
- Redis: primary NetEase session storage
- local file fallback: persisted session fallback when Redis is unavailable
- external LLM providers:
  - `deepseek`
  - `dashscope`
  - `openai`
  - `openai-compatible`
  - `anthropic`

## 4. Frontend State

The frontend is already doing real integration work, not only presenting a mock UI.

### 4.1 Current UX Surface

`apps/web/app/page.tsx` currently includes:

- player UI
- play / pause / previous / next controls
- playback mode switching:
  - loop
  - repeat one
  - shuffle
- waveform visualization through `wavesurfer.js`
- volume control
- live clock / on-air presentation
- queue list with manual add/remove behavior
- bilingual copy support (`zh` / `en`)
- theme switching (`night` / `day`)
- chat UI
- NetEase login and import UI
- persisted playlist browsing UI
- per-message AI voice playback controls

### 4.2 Frontend Runtime Behavior

The page currently:

- calls the backend chat API
- starts NetEase QR login and polls authorization
- supports cookie login
- restores NetEase session from browser cookie
- retries session restoration before clearing cookie when playlist-track loading hits a session error
- loads synced playlists and persisted playlist tracks
- adds selected tracks into the playback queue instead of replacing queue with the entire source playlist
- auto-plays tracks after clicking either:
  - a synced playlist track
  - an item already in the playback queue
- removes queue items manually
- builds dynamic audio proxy URLs for playable NetEase tracks
- plays audio through local `/api/audio` proxy routes
- plays assistant replies through backend TTS first, then falls back to browser `speechSynthesis` if needed

### 4.3 PWA Layer

Current PWA implementation is lightweight but real:

- metadata and icons in `apps/web/app/layout.tsx`
- manifest in `apps/web/public/manifest.webmanifest`
- service worker registration in `apps/web/components/service-worker-register.tsx`
- offline shell files in `apps/web/public/sw.js` and `apps/web/public/offline.html`

Important local-dev behavior:

- service worker registration is intentionally disabled on `localhost`
- old local registrations are actively cleaned up
- this avoids stale `_next` asset caches and phantom 404s during development

## 5. Backend State

The backend already exposes real product APIs.

### 5.1 Current Capabilities

`apps/server/src/index.ts` currently exposes:

- `GET /health`
- `GET /api/db/status`
- `GET /api/tts/voices`
- `POST /api/tts/speak`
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
- TTS endpoints expose Fish Audio voice lookup and speech synthesis
- chat endpoint sends conversation plus optional library context to the configured LLM
- NetEase endpoints handle QR login, cookie login verification, playlist listing, and sync orchestration
- library endpoints read persisted playlists and tracks from PostgreSQL
- audio endpoint resolves a real NetEase playback URL for a synced track id using the authenticated session cookie
- sync jobs are tracked in memory during runtime

### 5.3 Runtime Design Notes

- CORS is enabled with `origin: true`
- Fastify logging supports pretty output via `pino-pretty`
- request bodies are validated with `Zod`
- NetEase auth uses `x-gptdj-session-id`
- sync-job state is process-local
- NetEase session restore is intentionally less destructive than before:
  - only clear backend session on explicit identity-invalid responses
  - avoid treating generic upstream failures as forced logout
- startup logs now include:
  - database target
  - session-store mode and Redis connectivity
  - network proxy state
  - Fish Audio TTS configuration

## 6. LLM Integration Status

The LLM path is wired and already influences queue behavior.

### 6.1 Current Chat Flow

`apps/server/src/chat.ts`:

- validates incoming messages and optional library context
- builds a language-aware system prompt
- injects synced playlists and current queue context when available
- supports both plain conversational replies and structured queue plans

### 6.2 Queue Planning Model

The structured reply format currently supports:

- `keep_queue`
- `append_queue`
- `replace_queue`

Returned plans can include:

- plan title
- reason
- track list with source ids and metadata

This means the project already has an end-to-end shape for:

- user message
- LLM response
- optional queue mutation plan
- frontend queue update

## 7. NetEase Integration Status

This remains the most substantial product feature in the repository.

### 7.1 Implemented Flow

`apps/server/src/netease.ts` and `apps/web/app/page.tsx` together support:

- generating QR login keys and QR images
- checking QR authorization state
- cookie-based login verification
- fetching the logged-in profile
- fetching user playlists
- choosing which playlists to import
- syncing selected playlists into PostgreSQL
- reloading synced playlists later from the local library
- resolving playable NetEase audio through `song_url_v1`

### 7.2 Sync Behavior

Sync jobs currently:

- run in-process
- use concurrency `1`
- persist each playlist and its tracks into PostgreSQL
- collect warnings when individual playlist-track fetches fail
- allow partial success

### 7.3 Playback Source Status

The project has moved beyond demo playback for imported tracks.

Current playback model:

- frontend stores synced playlist metadata in UI state
- playable imported tracks are converted into `/api/audio?trackId=...&sessionId=...` proxy URLs
- the web app proxy asks the backend to resolve a real NetEase audio URL
- the backend uses the authenticated NetEase session cookie to fetch the playable source URL
- `wavesurfer.js` plays the proxied stream in the browser

Current limitations:

- only tracks that NetEase reports as playable can be used
- playback still depends on live NetEase URL resolution
- this is a practical bridge, not yet a generalized multi-source playback architecture

## 8. Fish Audio TTS Status

Fish Audio is now integrated on the backend and partially surfaced in the frontend.

### 8.1 Current Implementation

Current backend pieces:

- `apps/server/src/fish-audio.ts`
- `GET /api/tts/voices`
- `POST /api/tts/speak`

Current frontend behavior:

- assistant messages can be played manually
- auto-read mode exists
- frontend first tries backend Fish Audio TTS
- if backend TTS fails, frontend falls back to browser-native speech synthesis

### 8.2 Important Operational Reality

For this workspace and network environment:

- browser access to Fish Audio may succeed because the browser uses a local proxy
- backend direct access to `https://api.fish.audio` does not reliably work without proxying
- after enabling backend proxying, Fish Audio requests reach the provider successfully
- the latest observed provider error was `402 Insufficient Balance`

This means the main Fish Audio connectivity issue in this workspace was network/proxy related, not SDK wiring.

## 9. Session Storage

`apps/server/src/session-store.ts` now uses:

- Redis first
- local file fallback second

Current behavior:

- NetEase session payload is stored under `gptdj:netease:session:*`
- session TTL is 30 days
- active reads refresh TTL again, so active sessions are extended instead of passively counting down
- if Redis connection fails, the server falls back to local file persistence
- fallback file currently lives under `.runtime/netease-sessions.json`

This is better than pure in-memory fallback because:

- sessions can survive backend restart in local/dev mode
- accidental Redis unavailability does not immediately destroy all sessions
- active usage now better matches the user's expectation of "stay logged in while I keep using the app"

But it still has limits:

- multi-instance deployment would not share fallback state
- file fallback is a resilience feature, not a production-grade distributed session strategy

## 10. Data Persistence Model

### 10.1 Database Connection

`apps/server/src/db.ts`:

- creates a PostgreSQL pool from `DATABASE_URL`
- sets `search_path` to `${DATABASE_SCHEMA},public`
- exposes a health check

### 10.2 Migrations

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

### 10.3 Current Persistence Coverage

Already persisted:

- imported music-source accounts
- source playlists
- playlist tracks
- track metadata
- fallback session state on disk when Redis is unavailable

Not persisted yet:

- resolved audio URLs
- playback-source cache records
- durable sync-job status

## 11. Environment and Configuration

### 11.1 Server Env Variables In Use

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
- `SERVER_PROXY_ENABLED`
- `SERVER_PROXY_URL`
- `FISH_AUDIO_API_KEY`
- `FISH_AUDIO_BASE_URL`
- `FISH_AUDIO_REFERENCE_ID`
- `FISH_AUDIO_MODEL`

### 11.2 Current Local Reality

In this workspace:

- `apps/server/.env` already points to real external infrastructure
- service credentials and provider keys exist locally
- docs must not copy secrets
- local backend proxying is now configurable from `.env`

Current proxy pattern:

- set `SERVER_PROXY_ENABLED=true`
- set `SERVER_PROXY_URL=http://127.0.0.1:6324`
- restart backend

When disabled:

- set `SERVER_PROXY_ENABLED=false`

## 12. Commands and Practical Workflow

### 12.1 Root Commands

- `pnpm install`
- `pnpm dev:web`
- `pnpm dev:server`
- `pnpm build`
- `pnpm lint`
- `pnpm typecheck`

### 12.2 Typical Local Startup

1. Install dependencies with `pnpm install`
2. Prepare `apps/server/.env`
3. If external providers require proxy access, configure `SERVER_PROXY_ENABLED` and `SERVER_PROXY_URL`
4. Start server with `pnpm dev:server`
5. Start web with `pnpm dev:web`
6. Sign in to NetEase and import at least one playlist before expecting real track playback

Expected local endpoints:

- web: `http://localhost:3000`
- server: `http://localhost:4000`
- health: `http://localhost:4000/health`

### 12.3 Practical Verification Already Performed

Recently verified in this workspace:

- `pnpm --filter @gptdj/server typecheck`
- `pnpm --filter @gptdj/server build`
- `pnpm --filter @gptdj/web typecheck`
- backend proxy configuration successfully changed Fish Audio failure mode from connection timeout to provider-side `402 Insufficient Balance`
- frontend session recovery flow was tightened so playlist-track loading now tries to restore session before clearing cookie
- frontend playback flow was tightened so clicking tracks more reliably adds them to queue and auto-plays them

## 13. Recent Milestones

Recent important Git history:

- `4c508af` `Add Fish Audio TTS support and proxy config`
- `9a9733e` `Add NetEase playback bridge and update project context`
- `60a0d2e` `feat: extend ai playlist planning workflow`

What these recent milestones mean:

- imported playable NetEase tracks can now resolve real audio sources
- frontend queue behavior is more user-controlled instead of auto-loading whole playlists
- session persistence is stronger than before because of file fallback
- session persistence is also stronger because active reads now refresh TTL
- frontend player is beginning to separate into dedicated UI components such as `apps/web/components/player-panel.tsx`
- backend TTS and outbound proxy control are now first-class parts of the project

## 14. Current Risks and Gaps

### 14.1 Architecture / Code Shape

- `apps/web/app/page.tsx` is still very large and mixes UI, player logic, chat logic, NetEase flows, TTS logic, and state management, although the player panel has now been extracted into its own component
- shared API types are still duplicated between frontend and backend
- sync-job state is still process-local

### 14.2 Product / Platform Risks

- NetEase access stability remains a major dependency risk
- legal and provider-independent playback sourcing is still unresolved
- Fish Audio TTS currently depends on provider availability, proxy reachability, and account balance

### 14.3 Operational Risks

- local proxy assumptions may differ across machines
- file-based session fallback is not a replacement for a proper distributed session layer
- some real external dependencies now matter in daily dev:
  - PostgreSQL
  - Redis
  - NetEase API availability
  - Fish Audio availability
  - configured LLM provider availability

## 15. Best Next Steps

### 15.1 Engineering Priorities

1. Split `apps/web/app/page.tsx` into focused components and hooks.
2. Create a shared types/contracts package for API shapes.
3. Add package scripts for DB migration and operational checks.
4. Persist sync-job state more durably or explicitly scope it to local dev only.
5. Add tests for chat API, NetEase sync flow, session restore, and TTS routes.

### 15.2 Product Priorities

1. Harden the current NetEase playback bridge into a clearer playback-source abstraction.
2. Decide how AI plans should add, replace, or suggest tracks relative to user-managed queue state.
3. Clarify whether NetEase is the only initial source or just the first adapter.
4. Decide how AI voice should behave when Fish Audio is unavailable or quota-limited.

### 15.3 UX Priorities

1. Break the current single-page UI into clearer information zones and reusable modules.
2. Improve install / offline UX for the PWA.
3. Expose sync progress, partial failures, session mode, and provider failures more clearly.
4. Add clearer TTS and proxy error messaging for non-technical users.

## 16. Files Worth Reading First

For a new engineer or AI agent, these are the highest-value entry points:

1. `README.md`
2. `docs/PROJECT_CONTEXT_SUMMARY.md`
3. `docs/product-brief.md`
4. `docs/architecture.md`
5. `apps/web/app/page.tsx`
6. `apps/web/app/layout.tsx`
7. `apps/web/components/player-panel.tsx`
8. `apps/web/app/api/audio/route.ts`
9. `apps/server/src/index.ts`
10. `apps/server/src/chat.ts`
11. `apps/server/src/netease.ts`
12. `apps/server/src/fish-audio.ts`
13. `apps/server/src/network-proxy.ts`
14. `apps/server/src/music-source-store.ts`
15. `apps/server/src/session-store.ts`
16. `apps/server/sql/migrations/0001_initial_schema.sql`

## 17. Bottom Line

Current GPTDJ is best understood as:

- a real full-stack prototype rather than a concept shell
- a web/PWA-first AI DJ product experiment
- a repository with one meaningful vertical slice already working:
  - import NetEase playlists
  - persist music metadata
  - feed library context into chat
  - let the UI update queue state from LLM output
  - resolve and play real NetEase audio for playable imported tracks
  - optionally read assistant replies aloud through backend TTS

It is still missing the hardest product parts:

- provider-independent playable audio sourcing
- stronger domain boundaries and component boundaries
- durable distributed sync/session architecture
- production-grade testing, quotas, and operational polish

But the project has now clearly crossed from "prototype shell" into "real integrated prototype with external dependencies".

## 18. Latest Update (2026-04-25)

This document was refreshed again after the latest round of session, playback, and TTS integration fixes.

### 18.1 Session and Login Stability

Current session behavior is now intentionally more conservative:

- the browser-side cookie is not cleared simply because one playlist-track request fails
- the frontend first tries to restore the NetEase session
- only if restore also fails on explicit session-invalid cases does the UI clear cookie and local login state
- backend session invalidation is now limited to explicit identity-invalid responses instead of generic upstream failures

This means the current intended flow is:

1. restore session
2. retry the protected request
3. only clear login state if restore confirms the session is truly invalid

### 18.2 Playlist and Queue Behavior

The playlist/queue model is no longer "open one playlist and replace the whole current queue".

Current expected behavior:

- synced playlists are browsed from the persisted library
- clicking a playlist track adds that selected song into the player queue
- clicking a queue item should switch to that item and auto-play it
- queue content is now user-managed more directly through add/remove actions
- empty states are preferred over demo placeholder tracks

### 18.3 Player Component and Playback Modes

The main player surface has been partially extracted out of the oversized page component.

New relevant frontend structure:

- `apps/web/components/player-panel.tsx`

Current player additions include:

- icon-based playback mode switch
- supported modes:
  - `loop`
  - `single`
  - `shuffle`
- playback mode persistence via local storage
- next/previous/natural-finish behavior aligned with the selected mode

### 18.4 Fish Audio and Proxy Reality

Fish Audio is now integrated through the official SDK, not only ad-hoc HTTP calls.

Current operational notes:

- backend Fish requests can be routed through an optional `.env` proxy
- proxy control is done with:
  - `SERVER_PROXY_ENABLED`
  - `SERVER_PROXY_URL`
- in this workspace, direct backend access to Fish Audio was unreliable without proxying
- after proxy was enabled, requests reached Fish successfully and returned a provider-side `402 Insufficient Balance`

That confirms the current blocker is no longer basic SDK wiring, but provider access conditions such as network route and account balance.

### 18.5 Current Practical State

As of this update, the repository should be understood as having these active characteristics:

- real NetEase playlist import and persisted library browsing
- real NetEase playback source bridging for playable tracks
- Redis-first session storage with local file fallback
- active session TTL refresh on successful reads
- less destructive session recovery logic across backend and frontend
- player queue behavior closer to a normal user-controlled playlist
- AI reply voice playback through backend TTS first, with browser fallback second

### 18.6 Still Worth Watching

The following areas still deserve continued verification during development:

- whether NetEase session cookies remain valid across hard refresh and backend restart in all edge cases
- whether queue auto-play remains reliable after every async WaveSurfer reload path
- whether playlist-track reads ever still hit a false logout path
- whether Fish Audio availability and proxy assumptions differ on another machine or network
