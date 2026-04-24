# GPTDJ Project Context Summary

## 1. Project Positioning

`GPTDJ` is no longer just a visual mock. It is now an early end-to-end prototype with:

- a Next.js web frontend
- a Fastify backend
- PostgreSQL persistence
- Redis-backed or in-memory NetEase session persistence
- NetEase QR login and playlist import flow
- an AI chat entry point
- a working demo audio player based on `wavesurfer.js`

The current product direction remains:

- web-first, PWA-capable
- AI DJ conversation plus music control
- playlist import from external music platforms
- a visual language closer to an "AI radio control console" than a generic dashboard

The current reality is:

- playlist metadata import is partially connected
- chat is connected to the backend
- the homepage is interactive
- real music playback source and robust playlist sync are still incomplete

## 2. Current Repository Structure

```text
gptdj/
├── apps/
│   ├── web/        # Next.js frontend, homepage, PWA shell, audio proxy route
│   └── server/     # Fastify backend, chat API, NetEase integration, migrations
├── docs/
├── package.json
└── pnpm-workspace.yaml
```

Important current files:

- `apps/web/app/page.tsx`
- `apps/web/app/globals.css`
- `apps/web/app/api/audio/route.ts`
- `apps/server/src/index.ts`
- `apps/server/src/netease.ts`
- `apps/server/src/music-source-store.ts`
- `apps/server/src/session-store.ts`
- `apps/server/src/migrate.ts`
- `apps/server/sql/migrations/0001_initial_schema.sql`

## 3. Stack and Technical Choices

### Monorepo

- Package manager: `pnpm`
- Workspace: `pnpm-workspace.yaml`

### Frontend

- `Next.js 15`
- `React 18`
- `TypeScript`
- `Tailwind CSS`
- App Router
- PWA shell already wired
- demo player now uses `wavesurfer.js`

### Backend

- `Fastify`
- `TypeScript`
- `Zod` for request/body validation and NetEase response validation
- `pg` / PostgreSQL
- `redis` for session persistence fallbacking to in-memory when unavailable

### Current Model Provider Direction

The original docs mentioned Qwen / DashScope as a likely direction. The actual current local configuration has already shifted toward a DeepSeek-compatible setup in backend env/config. Treat the backend env files as the current source of truth rather than the old product docs.

## 4. What Has Already Been Done

### 4.1 Git / Repo Status

The repository has already been:

- initialized
- committed locally
- pushed to remote

There are also uncommitted local changes in progress right now, including:

- backend NetEase integration files
- SQL migration support
- frontend player and mobile layout updates

Do not assume the working tree is clean.

### 4.2 Frontend Homepage State

The homepage in `apps/web/app/page.tsx` is now an interactive console-style page instead of a static hero mock.

It currently includes:

- player section on top
- chat section below
- right sidebar for NetEase and supporting panels on desktop
- mobile layout adjusted toward a vertically stacked radio-console style
- language toggle
- theme toggle
- a simplified radio-console player layout closer to a compact transport desk than a large hero card

The chat UI already supports:

- AI messages on the left
- user messages on the right
- avatar, display name, and timestamp per message
- scrollable history

The mobile direction has been intentionally changed so the chat area does not occupy too much space:

- chat history is scrollable
- composer stays compact
- player and queue are visually prioritized
- the player transport area is now visually simpler and denser than the earlier large-cover version

### 4.3 Player State

The player has been reworked recently.

Current status:

- native hand-written `<audio>` logic has been replaced with `wavesurfer.js`
- waveform rendering and seeking are active
- current track selection from queue works
- previous / play-pause / next controls work
- queue items can be clicked to switch tracks
- playback volume control is now wired into the actual player instance
- transport button icon alignment has been cleaned up for the compact control layout
- the player visual style has been simplified toward a flatter console-strip presentation

Important implementation details:

- current audio data is still demo audio, not real imported NetEase playable media
- demo audio is proxied through `apps/web/app/api/audio/route.ts`
- the proxy was added because direct `wavesurfer.load(...)` against external demo MP3 URLs caused fetch failures
- the frontend now catches player load failures and shows UI error text instead of throwing a runtime error
- volume level is persisted in browser local storage and re-applied to `wavesurfer` on load

Current limitation:

- this is still a demo playback path
- imported NetEase tracks are not yet mapped to stable playable URLs

### 4.4 NetEase Login and Playlist Import

This is the biggest area that has moved forward compared to the older summary.

The backend now supports:

- QR login start
- QR login polling/check
- login profile lookup
- playlist list fetch
- playlist track fetch
- session creation / lookup / deletion
- async sync job polling
- persistence of source accounts, playlists, and tracks into PostgreSQL

Relevant backend files:

- `apps/server/src/index.ts`
- `apps/server/src/netease.ts`
- `apps/server/src/music-source-store.ts`
- `apps/server/src/session-store.ts`

The frontend now supports:

- click-to-start QR login
- showing QR only after user action
- polling authorization state
- remembering session via browser cookie
- restoring session after refresh
- logout button
- playlist list display
- persisted track list display for selected playlist

Important behavior detail:

- QR is intentionally hidden until the user clicks connect
- after authorization, the frontend transitions to sync states instead of keeping the QR visible
- session restore, sync-job polling, and library playlist-track reads are now scoped by the current NetEase session header instead of being effectively open reads

### 4.5 Database and Migrations

The project is no longer "not yet connected to database".

Current state:

- PostgreSQL is wired into the backend
- schema name is configurable
- migration runner exists
- migration SQL folder exists

Relevant files:

- `apps/server/src/db.ts`
- `apps/server/src/migrate.ts`
- `apps/server/sql/migrations/0001_initial_schema.sql`

Current schema includes:

- `app_users`
- `music_source_accounts`
- `source_playlists`
- `tracks`
- `source_playlist_tracks`
- `playback_plans`
- `radio_sessions`
- `schema_migrations`

Practical meaning:

- NetEase source account data is persisted into `music_source_accounts`
- imported playlists are persisted into `source_playlists`
- imported songs are persisted into `tracks`
- playlist-song relationships are persisted into `source_playlist_tracks`

### 4.6 Session Persistence

NetEase login no longer depends only on temporary frontend state.

Current session model:

- frontend stores a session id in browser cookie: `gptdj_netease_session`
- backend stores session payload in Redis when available
- backend falls back to in-memory session storage when Redis is unavailable
- logout clears both browser cookie and backend session

Relevant file:

- `apps/server/src/session-store.ts`

### 4.7 Chat Flow

Chat is no longer just visual filler.

Current chat flow:

- frontend sends conversation history to `POST /api/chat`
- backend validates request with Zod
- backend returns assistant reply

This is still a lightweight integration layer, but it is already a real request/response loop.

### 4.8 PWA Foundation

The PWA foundation still exists and remains relevant:

- manifest
- service worker
- installable shell
- offline fallback page

This area was not the main focus of recent work, but it remains present.

## 5. How the Current Implementation Works

### 5.1 Frontend Runtime Model

The frontend is now a hybrid of:

- local UI state
- backend-driven chat state
- backend-driven NetEase session and playlist state
- demo audio playback state in-browser

It is no longer accurate to describe the homepage as "mostly static mock data".

More accurate description:

- chat is real
- NetEase auth/session flow is real
- playlist metadata import flow is real
- playback source is still demo/mock

### 5.2 Backend Runtime Model

The Fastify backend is now doing real orchestration work.

It currently handles:

- health checks
- chat requests
- NetEase QR auth lifecycle
- NetEase session lifecycle
- playlist import
- playlist-track import
- sync job polling
- library playlist-track lookup

It is still missing:

- robust job queue / worker separation
- stable retry and deadlock handling
- real user account binding across first-party app users
- real playback-source orchestration
- websocket realtime state

### 5.3 NetEase Sync Model

The current sync model is:

1. frontend obtains QR
2. frontend polls backend for auth result
3. backend receives NetEase cookie
4. backend loads profile and playlists
5. backend creates a sync job
6. backend persists source account, playlists, and tracks
7. frontend polls sync job status
8. frontend reads persisted playlist tracks from backend

Important nuance:

- track fetch failures do not stop the whole sync
- the backend records warnings per playlist
- the frontend has been adjusted so partial failures should not be surfaced in an overly noisy way

## 6. Commands and Local Development

Repository root:

- `/Volumes/GM7/code/gptdj`

Typical commands:

1. `pnpm install`
2. `pnpm dev:web`
3. `pnpm dev:server`

Useful checks:

- `pnpm --filter @gptdj/web typecheck`
- `pnpm --filter @gptdj/server typecheck` if/when added
- `pnpm --filter @gptdj/web build`

Migration commands:

- `pnpm --filter @gptdj/server exec tsx src/migrate.ts status`
- `pnpm --filter @gptdj/server exec tsx src/migrate.ts up`

Typical local URLs:

- frontend: `http://localhost:3000`
- backend: `http://127.0.0.1:4000`

## 7. Important Decisions and Constraints

### 7.1 Metadata Source vs Playback Source

This is still the most important architectural boundary.

The current project can import NetEase metadata, but playable audio is not yet solved through the same source pipeline.

Keep these layers separate:

- source metadata import
- user library sync
- AI planning
- playback media sourcing
- queue orchestration

### 7.2 Visual Direction

The design direction is now clearer than before:

- dark radio-console atmosphere
- dense but structured control-panel UI
- not a SaaS dashboard
- mobile should be vertically stacked, closer to a handheld radio-console

Recent player/mobile changes were specifically made to preserve this identity.

### 7.3 State Persistence Direction

The project has already moved toward persistence:

- DB-backed library data
- Redis/in-memory-backed sessions
- browser cookie for session restore

The next persistence layer should likely include:

- first-party app user identity
- saved playback plans
- saved chat/radio sessions

## 8. Known Issues / Open Questions

### 8.1 NetEase Playlist Track Sync Is Not Fully Stable

This is the biggest known backend issue right now.

Observed problems already encountered:

- some playlist-track payloads returned `code=200` but failed schema validation
- some fields such as artist or album name can be null/missing in real payloads
- some playlists were skipped with warnings rather than fully imported
- a database deadlock was observed during playlist sync

Example class of failure already seen:

- `validation=invalid-shape`
- `deadlock detected`

Interpretation:

- integration exists
- edge cases are real
- sync robustness still needs dedicated work

### 8.2 Frontend "Authorized, syncing playlists..." Could Stall

This behavior was reported earlier because:

- backend sync warnings/failures were not being surfaced cleanly
- the frontend could remain in a syncing state while import issues were happening

This has been improved, but the sync flow should still be treated as an active debugging area rather than a solved subsystem.

### 8.3 Player Is Still Demo-Backed

The player looks much better than before and is more stable than the custom `<audio>` version, but:

- it still uses demo audio
- it still depends on a web proxy route for sample audio
- it is not yet wired to imported library tracks

### 8.4 Hydration Warning

A hydration mismatch warning was reported earlier with content like:

- `data-demoway-document-id=...`

That issue still appears most likely to be browser-extension related rather than app-side SSR logic. No strong evidence currently suggests a real app-side hydration bug was the root cause.

## 9. Recommended Next Work

### 9.1 Highest-Value Near-Term Work

1. Stabilize NetEase playlist-track sync
2. Fix deadlock behavior during sync persistence
3. Relax or normalize NetEase track payload parsing for null/missing fields
4. Connect imported tracks to a real playback-source strategy
5. Decide whether the player should keep demo audio as fallback when real media is unavailable

### 9.2 Frontend Priorities

1. Continue polishing mobile layout against the radio-console reference direction
2. Refine player control proportions and waveform presentation
3. Improve queue-to-player relationship once real tracks can play
4. Keep chat area scrollable/compact on small screens

### 9.3 Backend Priorities

1. Add better sync retry / transaction strategy
2. Reduce deadlock risk in playlist persistence
3. Add structured job persistence instead of in-memory sync jobs only
4. Tighten env validation and operational logging
5. Add tests around NetEase response normalization and persistence logic

## 10. Suggested Future Architecture Direction

### Phase 1: Stabilize Current Prototype

- keep current Next.js + Fastify split
- keep current console-style homepage
- harden NetEase sync and persistence
- keep demo player working reliably

### Phase 2: Real Playback Bridge

- define playback source abstraction
- map imported metadata to playable sources
- support unavailable/unplayable track states cleanly

### Phase 3: AI DJ Product Layer

- deepen LLM prompting
- persist plans and conversation context
- add queue editing and re-planning

### Phase 4: Realtime Radio Experience

- websocket/live session state
- collaborative or listener-synced playback context
- live AI DJ status updates

## 11. Files a New AI Should Read First

If a new AI agent needs to continue the work quickly, read in this order:

1. `README.md`
2. `docs/PROJECT_CONTEXT_SUMMARY.md`
3. `apps/server/src/index.ts`
4. `apps/server/src/netease.ts`
5. `apps/server/src/music-source-store.ts`
6. `apps/server/src/session-store.ts`
7. `apps/server/sql/migrations/0001_initial_schema.sql`
8. `apps/web/app/page.tsx`
9. `apps/web/app/globals.css`
10. `apps/web/app/api/audio/route.ts`

## 12. Current Bottom Line

`GPTDJ` is now best described as an early full-stack prototype rather than a pure UI scaffold.

It already has:

- a clear product identity
- a strong homepage visual direction
- backend chat integration
- NetEase QR login
- session restore and logout
- minimal session-scoped access control around NetEase session, sync-job, and library reads
- DB-backed playlist and track persistence
- migration support
- a working demo player based on `wavesurfer.js`
- compact transport-style player UI with working queue selection and volume control
- mobile layout direction aligned with the radio-console idea

It still does not have:

- a stable real-world NetEase sync pipeline
- a solved playback-source strategy
- first-party user/account model fully wired through
- robust background job infrastructure
- realtime radio session orchestration

The right continuation strategy is:

- treat the current repo as a real integration prototype
- stabilize import and persistence first
- keep the player usable with demo audio while designing the real playback bridge
