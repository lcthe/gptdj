# Architecture

## Overview

```text
User
  |
  v
Web PWA (Next.js)
  |-- Player UI
  |-- Chat UI
  |-- Queue / Session UI
  |
  v
API Server (Fastify)
  |-- Auth
  |-- Playlist ingestion
  |-- Session orchestration
  |-- LLM prompt + tool layer
  |-- Realtime updates
  |
  +--> DashScope / Qwen
  +--> Redis
  +--> PostgreSQL
  +--> External music source adapters
```

## Major Modules

### Web

- Radio dashboard
- Player controls
- Chat timeline
- Scene presets
- Session plan display

### Server

- `playlist-source`: normalize imported playlists
- `scene-engine`: map user intent into filtering criteria
- `planner`: build 30m / 2h / all-day playback plans
- `session-engine`: keep queue and "now playing" state
- `dj-script`: generate short DJ copy for transitions

## Data Flow

1. User imports playlist metadata
2. Server normalizes tracks into internal schema
3. User sends a scene request
4. LLM converts request into structured music constraints
5. Planner builds a queue
6. Session engine publishes updates to the player

## Deployment

- Web: Vercel or self-hosted Node
- Server: Linux VM or container
- Redis: cache, queue, session state
- PostgreSQL: users, tracks, plans, sessions

