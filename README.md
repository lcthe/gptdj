# GPTDJ

GPTDJ is an AI music radio project scaffold for a PWA-style web player, an orchestration API service, and product docs focused on playlist import, scene-based playback, and conversational planning.

## Monorepo Layout

```text
gptdj/
├── apps/
│   ├── web/        # Next.js PWA-style player UI
│   └── server/     # Fastify API for AI orchestration, plans, playlists
├── docs/           # Product, architecture, roadmap, data model drafts
├── package.json
└── pnpm-workspace.yaml
```

## Why This Shape

- `apps/web`: fast iteration for a Claude.fm-style radio interface
- `apps/server`: one place to connect music sources, Redis, Postgres, and LLM APIs
- `docs`: keep product and engineering decisions visible from day one

## MVP Scope

- Import user playlist metadata from external music sources
- Basic player UI and playback queue
- AI scene selection such as study, work, focus, sleep
- Conversational playlist planning
- Radio-style session state with "Now Playing" and queue updates

## Suggested Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS, PWA manifest
- Backend: Fastify, TypeScript, Zod, Redis, PostgreSQL
- AI: Alibaba DashScope / Qwen
- Realtime: WebSocket

## Quick Start

1. Install pnpm and Node.js 20+
2. Run `pnpm install`
3. Copy env templates:
   - `apps/web/.env.example` to `apps/web/.env.local`
   - `apps/server/.env.example` to `apps/server/.env`
4. Start services:
   - `pnpm dev:web`
   - `pnpm dev:server`

## Important Risk

The core product risk is not the UI or LLM integration. It is compliant, stable access to playlist data and playable audio sources. Design the system so playlist source, recommendation source, and playback source can be swapped independently.

See [product brief](./docs/product-brief.md), [architecture](./docs/architecture.md), and [roadmap](./docs/roadmap.md).

