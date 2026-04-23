# GPTDJ Project Context Summary

## 1. Project Positioning

`GPTDJ` is an AI music radio product prototype. The current direction is:

- Web-first, with PWA capability
- A conversational AI DJ experience
- Scene-driven music playback planning, such as study, work, late night, and mood reset
- A visual style closer to an "AI radio control console" than a generic dashboard

The project's core product idea is:

- Import or read playlist metadata from external music platforms
- Let users talk to an AI DJ
- Use the conversation plus scene context to generate or adjust a playback plan
- Present the experience as a 24-hour online AI radio station

This repository is currently a product scaffold plus an early frontend visual prototype, not a fully connected music service.

## 2. Current Repository Structure

```text
gptdj/
├── apps/
│   ├── web/        # Next.js frontend, current UI prototype and PWA shell
│   └── server/     # Fastify backend, current mock API layer
├── docs/           # Product and engineering documentation
├── package.json
└── pnpm-workspace.yaml
```

## 3. Stack and Technical Choices

### Monorepo

- Package manager: `pnpm`
- Workspace file: `pnpm-workspace.yaml`
- Root scripts:
  - `pnpm dev:web`
  - `pnpm dev:server`
  - `pnpm build`
  - `pnpm lint`
  - `pnpm typecheck`

### Frontend

- Framework: `Next.js 15`
- UI: `React 18`
- Language: `TypeScript`
- Styling: `Tailwind CSS`
- App style: App Router structure
- Goal: PWA-style installable web app

### Backend

- Framework: `Fastify`
- Language: `TypeScript`
- Validation direction: `Zod` is part of the intended stack, though not yet heavily used in current APIs

### Planned Infrastructure

- Redis: cache / session / queue state
- PostgreSQL: persistent business data
- WebSocket: realtime playback state and AI DJ events
- LLM provider target: Alibaba DashScope / Qwen

## 4. What Has Already Been Done

### 4.1 Repository Initialization

The repo has already been:

- Initialized as a Git repository
- Committed locally
- Pushed to remote via SSH

Remote direction has already been established, so the project is no longer just a local draft.

### 4.2 Documentation Baseline

These files already exist and describe the initial product direction:

- `docs/product-brief.md`
- `docs/architecture.md`
- `docs/roadmap.md`
- `docs/data-model.md`
- `README.md`

These are useful for product intent, but they are still higher-level. This file is meant to be the practical handoff summary.

### 4.3 Frontend Prototype

The homepage has already been redesigned into an AI radio control console style.

Main file:

- `apps/web/app/page.tsx`

What the current homepage includes:

- A hero section with radio-station feeling
- "Now Playing" area
- Playback control buttons
- AI DJ conversation panel
- Scene selection cards
- Queue panel
- A stronger atmospheric visual design instead of a plain dashboard

Important implementation note:

- The current page is mostly static mock data
- It demonstrates information architecture and visual direction
- It is not yet wired to real backend state or music playback

### 4.4 Visual / Brand Assets

The app icon assets have already been created with the `GJ` text mark.

Current icon files:

- `apps/web/public/icons/icon.svg`
- `apps/web/public/icons/icon-192.png`
- `apps/web/public/icons/icon-512.png`
- `apps/web/public/icons/icon-maskable-512.png`
- `apps/web/public/icons/apple-touch-icon.png`

### 4.5 PWA Foundation

The project has moved beyond only having a manifest.

Current PWA-related files:

- `apps/web/app/layout.tsx`
- `apps/web/components/service-worker-register.tsx`
- `apps/web/public/manifest.webmanifest`
- `apps/web/public/sw.js`
- `apps/web/public/offline.html`

What is already implemented:

- PWA metadata in layout
- Manifest registration
- App icons wired into metadata
- Apple web app metadata
- Frontend service worker registration
- Basic offline shell / offline page fallback
- Basic asset caching strategy in the service worker

This means the project now supports the basic installable-web-app direction.

### 4.6 Backend Scaffold

The backend service already has a minimal runnable structure.

Current backend capabilities include:

- `GET /health`
- `GET /api/scenes`
- `POST /api/plans/preview`

Main file:

- `apps/server/src/index.ts`

Current status of backend:

- Good as a mock orchestration layer
- Not yet connected to database, Redis, or external music platforms
- Not yet connected to an actual LLM provider

## 5. How the Current Implementation Works

### 5.1 Frontend Runtime Model

Current frontend behavior is primarily:

- Static rendering of a styled product concept
- Local service worker registration after client load
- Metadata-based PWA install support

There is not yet:

- Real authentication
- Real audio playback pipeline
- Real queue persistence
- Real chat submission workflow
- Real install CTA logic
- Real server data fetching on the homepage

### 5.2 Service Worker Behavior

Current service worker logic is intentionally simple:

- Cache core shell resources during install
- Clear old caches during activate
- For navigation requests:
  - try network first
  - fall back to cached page or offline page
- For asset requests:
  - return cache first when available
  - otherwise fetch and cache

This is enough for a prototype, but it is not yet production-grade offline architecture.

### 5.3 Backend Runtime Model

Current backend is a lightweight mock API server using Fastify.

Its role right now is:

- Prove the monorepo split is sensible
- Provide placeholder endpoints for scenes and plan preview
- Give the frontend a future integration target

It is currently missing the domain layer that a real product would need:

- playlist import service
- recommendation / planning service
- user accounts
- source adapters
- playback state management
- job / queue processing

## 6. Commands and Local Development

Repository root:

- `/Volumes/GM7/code/gptdj`

Typical setup:

1. Install dependencies with `pnpm install`
2. Create env files:
   - copy `apps/web/.env.example` to `apps/web/.env.local`
   - copy `apps/server/.env.example` to `apps/server/.env`
3. Start frontend with `pnpm dev:web`
4. Start backend with `pnpm dev:server`

Known local URLs used during development:

- Frontend: `http://localhost:3000`
- Backend health: `http://127.0.0.1:4000/health`

Recent verification that has already been completed:

- frontend can run locally
- backend can run locally
- `pnpm --filter @gptdj/web typecheck` passed
- `pnpm --filter @gptdj/web build` passed

## 7. Important Decisions and Constraints

### 7.1 Product Risk

The biggest risk is not the homepage or the AI chat box.

The real risk is:

- obtaining stable playlist data
- obtaining legal / reliable playable audio sources
- separating playlist source from playback source cleanly

Any future architecture should keep these concerns decoupled:

- metadata import
- recommendation / planning
- playback source
- queue orchestration

### 7.2 Web-First Direction

The current direction favors:

- a web app first
- PWA as the first distribution form

Reasoning:

- faster iteration
- easier sharing and testing
- lower delivery overhead than native apps
- enough for an installable "AI radio" experience in early stages

Native app work should only happen later if:

- playback constraints demand it
- notifications / background abilities require it
- mobile retention proves worth the extra cost

### 7.3 Design Direction

The visual language should stay:

- atmospheric
- bold
- console-like
- music-product oriented
- not a generic admin dashboard

Any future UI changes should preserve this identity unless there is a strong product reason to shift.

## 8. Known Issues / Open Questions

### 8.1 Hydration Warning Report

A hydration mismatch warning was reported earlier in the browser, with content resembling:

- `data-demoway-document-id=...`

Assessment at that time:

- likely caused by a browser extension injecting DOM attributes before React hydration
- not clearly caused by project code itself

Suggested validation path if the issue appears again:

- retry in an incognito window
- disable browser extensions
- compare behavior in a clean browser profile

This issue was not fixed in code because it did not appear to be an actual app-side SSR mismatch.

### 8.2 PWA Is Foundational, Not Complete

Current PWA support is enough to demonstrate direction, but still incomplete for a polished product.

Missing or incomplete areas:

- install prompt UI
- better offline state UX
- smarter cache invalidation/versioning
- background sync strategy
- persistent local data model
- media/session integration

## 9. Recommended Next Work

### 9.1 Short-Term Priorities

These are the most practical next steps:

1. Connect homepage mock data to the backend mock API
2. Add a visible "Install App" entry point for the PWA
3. Add client state for chat input, current queue, and selected scene
4. Create a real plan-generation flow from frontend to backend
5. Add a basic audio player abstraction, even if initially backed by demo audio

### 9.2 Product Core Priorities

Once the shell is stable, the real product work should focus on:

1. Playlist import architecture
2. Music-source adapter design
3. Conversational planning prompt design
4. Queue generation and transition rules
5. User/session persistence

### 9.3 Engineering Priorities

Recommended engineering tasks:

1. Add shared types package for frontend/backend contracts
2. Add Zod-backed request/response schemas
3. Introduce structured env validation on both apps
4. Add linting completeness if not fully wired yet
5. Add basic tests for server endpoints and UI smoke paths
6. Add API client utilities in the web app
7. Add state management strategy for player/session/chat

## 10. Suggested Future Architecture Direction

One practical path forward is:

### Phase 1: Interactive Prototype

- keep current Next.js frontend
- keep Fastify backend
- connect scenes and plan preview for real
- add install UX
- add local playback mock

### Phase 2: AI DJ MVP

- connect one LLM provider
- build prompt templates for scene-based planning
- persist plans and session state
- add queue editing and chat-driven re-planning

### Phase 3: Music Source Integration

- add playlist metadata import adapters
- separate metadata layer from playable media layer
- handle account/source constraints explicitly

### Phase 4: Realtime Radio Experience

- add WebSocket updates
- push queue changes live
- sync AI DJ narrative, now playing, and listener actions

## 11. Files a New AI Should Read First

If a new AI agent needs to get productive quickly, read these first:

1. `README.md`
2. `docs/PROJECT_CONTEXT_SUMMARY.md`
3. `docs/product-brief.md`
4. `docs/architecture.md`
5. `apps/web/app/page.tsx`
6. `apps/web/app/layout.tsx`
7. `apps/web/components/service-worker-register.tsx`
8. `apps/web/public/manifest.webmanifest`
9. `apps/web/public/sw.js`
10. `apps/server/src/index.ts`

## 12. Current Bottom Line

The project is currently in a good "direction-setting prototype" phase.

It already has:

- a clear product concept
- a monorepo structure
- a strong homepage visual direction
- a basic backend scaffold
- initial PWA capability

It does not yet have:

- real music platform integration
- real playback orchestration
- real AI conversation workflow
- persistence
- authentication
- production-grade offline or realtime behavior

The best continuation strategy is to treat the current repo as a strong product shell and begin wiring the first real interaction loop end to end.
