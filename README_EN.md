# GPTDJ

[中文](./README.md) | [English](./README_EN.md)

GPTDJ is a web-first, PWA-friendly AI DJ prototype. It is no longer just a visual mock. The project already connects a frontend player, AI chat, NetEase playlist import, real playback bridging, session persistence, and Fish Audio TTS into one working full-stack prototype.

## Current Status

The repository already includes real product behavior:

- single-page player and chat UI
- extracted player panel component for the main playback area
- NetEase QR login and cookie login
- playlist import and local persistence
- real playable audio resolution for imported tracks
- AI chat that can influence queue behavior
- AI reply voice playback
- Redis-backed sessions with local file fallback
- backend outbound proxy support for external providers such as Fish Audio

The current working slice looks like this:

1. Sign in to NetEase
2. Import playlists
3. Browse persisted playlists and tracks
4. Add tracks into the queue
5. Play real audio sources
6. Chat with the AI DJ
7. Play the AI's spoken reply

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
- dedicated `PlayerPanel` component for the main player area
- waveform rendering
- manual queue add/remove behavior
- playback mode switching:
  - loop
  - repeat one
  - shuffle
- bilingual UI (`zh` / `en`)
- day/night themes
- AI chat
- manual and auto AI voice playback
- NetEase playlist and track browsing

### Backend

- chat API
- NetEase login and sync APIs
- persisted playlist and track library APIs
- real playback source resolution API
- Fish Audio TTS APIs
- health and database status APIs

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

## Common Commands

```bash
pnpm dev:web
pnpm dev:server
pnpm build
pnpm lint
pnpm typecheck
```

## Important Notes

### NetEase Playback

- playback is no longer driven by demo audio
- playable imported NetEase tracks use a real playback bridge
- playback still depends on NetEase APIs and a valid session

### Session Storage

- Redis is the primary store
- when Redis is unavailable, the server falls back to a local file
- this improves persistence across backend restarts in development
- active session reads now also refresh TTL, so long-lived active use is more stable

### Session Recovery

- the frontend no longer immediately clears login cookie on every playlist-track session error
- it now tries to restore the current NetEase session first
- only if restore also fails does it clear cookie and local login state

### Fish Audio

- the backend now uses the official Fish Audio SDK
- the frontend tries backend TTS first, then falls back to browser speech
- in this workspace, backend access to Fish Audio requires a proxy
- the latest verified provider response was `402 Insufficient Balance`, which means connectivity is working and the remaining issue is account-side quota/balance

## Current Risks

- `apps/web/app/page.tsx` is still too large, even though the player panel has now been extracted
- shared frontend/backend contracts are not extracted yet
- sync job state is still in-memory
- NetEase and Fish Audio remain external dependency risks
- automated tests are still limited

## Recommended Reading

- [docs/PROJECT_CONTEXT_SUMMARY.md](./docs/PROJECT_CONTEXT_SUMMARY.md)
- [docs/product-brief.md](./docs/product-brief.md)
- [docs/architecture.md](./docs/architecture.md)
- [apps/web/app/page.tsx](./apps/web/app/page.tsx)
- [apps/server/src/index.ts](./apps/server/src/index.ts)

## Bottom Line

GPTDJ is now best understood as a real integrated AI DJ prototype with working playlist import, persistence, real playback bridging, AI queue planning, and spoken AI replies, not just a UI concept.
