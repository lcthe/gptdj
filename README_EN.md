# GPTDJ

[中文](./README.md) | [English](./README_EN.md)

GPTDJ is a web-first, PWA-friendly AI DJ prototype. It is no longer just a visual mock. The project now connects a frontend player, AI chat, NetEase playlist import, real playback bridging, session persistence, chat memory, and Fish Audio TTS into one working full-stack prototype.

## Current Status

The repository already includes real product behavior:

- single-page player and chat UI
- NetEase QR login and cookie login
- playlist import and database persistence
- real playable audio resolution for imported tracks
- AI chat, queue planning, and suggestion cards
- AI spoken replies
- Redis-backed session storage with local file fallback
- persisted chat sessions with restore after refresh
- long-term listener memory summaries

The current working slice looks like this:

1. Sign in to NetEase
2. Import playlists
3. Browse persisted playlists and tracks
4. Add tracks into the queue
5. Play real audio sources
6. Chat with GPTDJ
7. Let the AI continue planning the queue
8. Refresh and restore the chat with remembered taste context

## Repository Layout

```text
gptdj/
|- apps/
|  |- web/        # Next.js frontend
|  \- server/     # Fastify backend
|- docs/          # Product, architecture, and context docs
|- package.json
|- pnpm-workspace.yaml
\- pnpm-lock.yaml
```

## Tech Stack

Frontend:

- Next.js 15
- React 18
- TypeScript
- Tailwind CSS
- wavesurfer.js

Backend:

- Fastify 5
- TypeScript
- Zod
- PostgreSQL
- Redis
- Fish Audio SDK
- undici

External integrations:

- NetEase Cloud Music
- DeepSeek / DashScope / OpenAI-compatible LLMs
- Fish Audio TTS

## Implemented Capabilities

### Frontend

- radio-style player UI
- linked player, chat, and NetEase sidebar flows
- waveform rendering
- queue add/remove behavior and playback mode switching
- AI suggestion cards
- manual and auto AI voice playback
- bilingual UI (`zh` / `en`)
- day/night themes
- local persistence of `chatSessionId` for chat restore

### Backend

- chat API
- NetEase login and sync APIs
- persisted playlist and track library APIs
- real playback source resolution API
- Fish Audio TTS APIs
- health and database status APIs
- persisted chat sessions and chat messages
- long-term listener memory summaries and structured preference updates

## Chat Memory Design

The current chat memory has two layers:

- short-term session memory
  - every user message and assistant reply is written to the database
  - the frontend stores a `chatSessionId`
  - chat history can be restored after refresh
- long-term listener memory
  - the server extracts stable preferences from conversations
  - this includes favorite artists, styles, scenarios, dislikes, and preferred response tone
  - the memory summary is injected back into the system prompt on future chats

The database now includes these tables:

- `chat_sessions`
- `chat_messages`
- `chat_memory_profiles`

### Why vector retrieval is not enabled yet

Right now, the most important problems are:

- chat history should not be lost
- refresh should restore the session
- the AI should remember stable listener taste

PostgreSQL plus structured summaries already solves that well and is easier to debug.

Vector retrieval becomes more valuable later for cases like:

- semantic recall from much older chats
- reconnecting a song with a past personal story
- relevant retrieval from a large memory corpus

So the current strategy is:

- build message persistence and structured long-term memory first
- add a vector layer only when recall needs become richer

## Local Development

### 1. Install dependencies

```bash
pnpm install
```

### 2. Prepare env files

Set up:

- `apps/server/.env`
- `apps/web/.env.local`

Server env reference:

- [apps/server/.env.example](./apps/server/.env.example)

If your backend cannot directly reach external providers in your network environment, enable the backend proxy:

```env
SERVER_PROXY_ENABLED=true
SERVER_PROXY_URL=http://127.0.0.1:6324
```

To disable it:

```env
SERVER_PROXY_ENABLED=false
```

### 3. Start the apps

```bash
pnpm dev:server
pnpm dev:web
```

Default local endpoints:

- web: `http://localhost:3000`
- server: `http://localhost:4000`
- health: `http://localhost:4000/health`

### 4. Run database migrations

```bash
pnpm --filter @gptdj/server db:migrate
pnpm --filter @gptdj/server db:migrate:status
```

The chat-memory tables are created through migrations.

## Common Commands

```bash
pnpm dev:web
pnpm dev:server
pnpm build
pnpm lint
pnpm typecheck
pnpm --filter @gptdj/server db:migrate
```

## Important Notes

### NetEase Playback

- playback is no longer driven by demo audio
- playable imported NetEase tracks use a real playback bridge
- playback still depends on NetEase APIs and a valid session

### Session Storage

- Redis is the primary store
- when Redis is unavailable, the server falls back to a local file
- active session reads refresh TTL so active use is more stable

### Chat Session Restore

- the chat API now returns `chatSessionId`
- the frontend stores it locally
- the page can restore the current chat history after refresh

### Long-Term Listener Memory

- each completed turn can update a memory summary
- signed-in users are grouped by NetEase uid
- anonymous users are grouped by `chatSessionId`
- memory currently focuses on structured summaries, not vector retrieval

### Fish Audio

- the backend uses the official Fish Audio SDK
- the frontend tries backend TTS first, then falls back to browser speech
- in this workspace, backend access to Fish Audio requires a proxy

## Current Risks

- `apps/web/app/page.tsx` is still fairly large
- shared frontend/backend contracts are not fully extracted yet
- long-term memory still depends on LLM summarization and needs stronger guardrails against false memory
- sync job state is still in-memory
- NetEase and Fish Audio remain external dependency risks
- automated tests are still limited

## Recommended Reading

- [docs/PROJECT_CONTEXT_SUMMARY.md](./docs/PROJECT_CONTEXT_SUMMARY.md)
- [docs/product-brief.md](./docs/product-brief.md)
- [docs/architecture.md](./docs/architecture.md)
- [apps/server/src/index.ts](./apps/server/src/index.ts)
- [apps/server/src/chat-memory-store.ts](./apps/server/src/chat-memory-store.ts)

## Bottom Line

GPTDJ is now best understood as a real integrated AI DJ prototype with working playlist import, persistence, real playback bridging, AI queue planning, spoken replies, chat recovery, and long-term taste memory.
