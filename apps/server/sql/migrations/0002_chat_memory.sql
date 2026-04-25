CREATE TABLE IF NOT EXISTS chat_sessions (
  id VARCHAR(64) PRIMARY KEY,
  source_type VARCHAR(64) NOT NULL DEFAULT 'anonymous',
  source_user_id VARCHAR(128) NOT NULL DEFAULT '',
  language VARCHAR(16) NOT NULL DEFAULT 'zh',
  title VARCHAR(255) NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGSERIAL PRIMARY KEY,
  chat_session_id VARCHAR(64) NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role VARCHAR(16) NOT NULL,
  content TEXT NOT NULL,
  plan_json JSONB,
  suggestions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chat_memory_profiles (
  id BIGSERIAL PRIMARY KEY,
  source_type VARCHAR(64) NOT NULL DEFAULT 'anonymous',
  source_user_id VARCHAR(128) NOT NULL DEFAULT '',
  language VARCHAR(16) NOT NULL DEFAULT 'zh',
  summary TEXT NOT NULL DEFAULT '',
  profile_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_type, source_user_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_source
  ON chat_sessions(source_type, source_user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session
  ON chat_messages(chat_session_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_chat_memory_profiles_source
  ON chat_memory_profiles(source_type, source_user_id);
