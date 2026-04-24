CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(255) PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_users (
  id BIGSERIAL PRIMARY KEY,
  display_name VARCHAR(255) NOT NULL,
  avatar_url TEXT NOT NULL DEFAULT '',
  locale VARCHAR(32) NOT NULL DEFAULT 'zh-CN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS music_source_accounts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  source_type VARCHAR(64) NOT NULL,
  source_user_id VARCHAR(128) NOT NULL,
  nickname VARCHAR(255) NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  cookie_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_type, source_user_id)
);

CREATE TABLE IF NOT EXISTS source_playlists (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  source_account_id BIGINT REFERENCES music_source_accounts(id) ON DELETE CASCADE,
  source_type VARCHAR(64) NOT NULL,
  source_playlist_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  cover_url TEXT NOT NULL DEFAULT '',
  track_count INTEGER NOT NULL DEFAULT 0,
  snapshot_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_type, source_playlist_id)
);

CREATE TABLE IF NOT EXISTS tracks (
  id BIGSERIAL PRIMARY KEY,
  source_type VARCHAR(64) NOT NULL,
  source_track_id VARCHAR(128) NOT NULL,
  title VARCHAR(255) NOT NULL,
  artist VARCHAR(255) NOT NULL DEFAULT '',
  album VARCHAR(255) NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  duration_ms INTEGER NOT NULL DEFAULT 0,
  tags_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  playable_status VARCHAR(64) NOT NULL DEFAULT 'unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_type, source_track_id)
);

CREATE TABLE IF NOT EXISTS source_playlist_tracks (
  id BIGSERIAL PRIMARY KEY,
  playlist_id BIGINT NOT NULL REFERENCES source_playlists(id) ON DELETE CASCADE,
  track_id BIGINT NOT NULL REFERENCES tracks(id) ON DELETE CASCADE,
  position_index INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (playlist_id, track_id),
  UNIQUE (playlist_id, position_index)
);

CREATE TABLE IF NOT EXISTS playback_plans (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  scenario VARCHAR(128) NOT NULL DEFAULT '',
  prompt TEXT NOT NULL DEFAULT '',
  plan_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS radio_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES app_users(id) ON DELETE SET NULL,
  current_track_id BIGINT REFERENCES tracks(id) ON DELETE SET NULL,
  queue_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(64) NOT NULL DEFAULT 'idle',
  started_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_music_source_accounts_source
  ON music_source_accounts(source_type, source_user_id);

CREATE INDEX IF NOT EXISTS idx_source_playlists_account
  ON source_playlists(source_account_id);

CREATE INDEX IF NOT EXISTS idx_tracks_source
  ON tracks(source_type, source_track_id);

CREATE INDEX IF NOT EXISTS idx_source_playlist_tracks_playlist
  ON source_playlist_tracks(playlist_id, position_index);
