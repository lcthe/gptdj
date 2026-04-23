# GPTDJ

[中文](./README.md) | [English](./README_EN.md)

GPTDJ is an AI music radio product prototype. The current direction is a web-first, PWA-friendly experience centered on a conversational AI DJ, scene-based playback planning, and a 24/7 online radio feel.

## Overview

This repository currently contains three main parts:

- A web player prototype with a PWA direction
- A backend scaffold for AI orchestration and playback planning
- A set of product and engineering documents that capture ongoing decisions

At this stage, the project already has a monorepo foundation, a homepage visual prototype, basic PWA capabilities, and mock backend APIs. It does not yet include real music platform integration, actual playback orchestration, or a live LLM workflow.

## Repository Layout

```text
gptdj/
├── apps/
│   ├── web/        # Next.js frontend, currently an AI radio console prototype
│   └── server/     # Fastify backend, currently a mock API and orchestration scaffold
├── docs/           # Product, architecture, roadmap, and handoff documentation
├── package.json
└── pnpm-workspace.yaml
```

## Why It Is Structured This Way

- `apps/web`: fast iteration for the AI radio UI, PWA behavior, and product interaction
- `apps/server`: one place to connect music sources, playback plans, session state, and LLM APIs
- `docs`: keeps product thinking, constraints, risks, and next steps visible for both humans and future AI collaborators

## What Has Been Completed

- A `pnpm`-based monorepo scaffold
- Frontend foundation with `Next.js 15 + React 18 + Tailwind CSS`
- Backend foundation with `Fastify + TypeScript`
- A homepage redesigned toward an AI radio control console aesthetic
- Basic PWA support:
  - `manifest.webmanifest`
  - service worker registration
  - offline fallback page
  - icons and Apple Touch Icon
- A project handoff/context document:
  - [Project Context Summary](./docs/PROJECT_CONTEXT_SUMMARY.md)

## MVP Direction

- Import playlist metadata from external music platforms
- Provide a basic player UI and queue
- Support scenes such as study, work, late night, and reset
- Let users adjust playback plans through conversation with the AI DJ
- Present a radio-style experience with now playing, queue updates, and live station presence

## Suggested Stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS, PWA
- Backend: Fastify, TypeScript, Zod
- Planned infrastructure: Redis, PostgreSQL, WebSocket
- Planned LLM integration: Alibaba DashScope / Qwen

## Quick Start

1. Install `Node.js 20+` and `pnpm`
2. Run `pnpm install` in the repository root
3. Prepare environment files:
   - copy `apps/web/.env.example` to `apps/web/.env.local`
   - copy `apps/server/.env.example` to `apps/server/.env`
4. Start the frontend:
   - `pnpm dev:web`
5. Start the backend:
   - `pnpm dev:server`

## Common Commands

- `pnpm dev:web`
- `pnpm dev:server`
- `pnpm build`
- `pnpm lint`
- `pnpm typecheck`

## Core Risk

The hardest part of this product is not the homepage UI or connecting an LLM.

The real challenge is:

- stable access to playlist metadata
- reliable and compliant access to playable audio sources
- clean separation between playlist source, recommendation/planning source, and playback source

That separation should remain a core architecture principle as the project evolves.

## Recommended Reading

- [Project Context Summary](./docs/PROJECT_CONTEXT_SUMMARY.md)
- [Product Brief](./docs/product-brief.md)
- [Architecture](./docs/architecture.md)
- [Roadmap](./docs/roadmap.md)
- [Data Model Draft](./docs/data-model.md)

## Current Status

Right now, GPTDJ is best understood as:

- a clear and promising AI music product prototype
- a visually distinctive web/PWA shell
- an engineering foundation waiting to be connected to real playback, real AI orchestration, and real data sources
