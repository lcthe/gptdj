import { randomUUID } from "node:crypto";
import { getPool } from "./db";

type ChatSessionSource = {
  sourceType?: string;
  sourceUserId?: string;
};

export type PersistedChatMessage = {
  role: "user" | "assistant";
  content: string;
  plan?: unknown;
  suggestions?: unknown[];
  createdAt?: string;
};

const pool = getPool();

export const createOrUpdateChatSession = async (input: {
  sessionId?: string;
  language: "zh" | "en";
  source?: ChatSessionSource;
}) => {
  const sessionId = input.sessionId || randomUUID();
  const sourceType = input.source?.sourceType || "anonymous";
  const sourceUserId = input.source?.sourceUserId || "";

  await pool.query(
    `
      INSERT INTO chat_sessions (
        id,
        source_type,
        source_user_id,
        language,
        last_message_at,
        updated_at
      )
      VALUES ($1, $2, $3, $4, NOW(), NOW())
      ON CONFLICT (id)
      DO UPDATE SET
        source_type = EXCLUDED.source_type,
        source_user_id = EXCLUDED.source_user_id,
        language = EXCLUDED.language,
        last_message_at = NOW(),
        updated_at = NOW()
    `,
    [sessionId, sourceType, sourceUserId, input.language]
  );

  return sessionId;
};

export const appendChatMessages = async (sessionId: string, messages: PersistedChatMessage[]) => {
  if (!messages.length) {
    return;
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    for (const message of messages) {
      await client.query(
        `
          INSERT INTO chat_messages (
            chat_session_id,
            role,
            content,
            plan_json,
            suggestions_json,
            created_at
          )
          VALUES ($1, $2, $3, $4::jsonb, $5::jsonb, COALESCE($6::timestamptz, NOW()))
        `,
        [
          sessionId,
          message.role,
          message.content,
          message.plan ? JSON.stringify(message.plan) : null,
          JSON.stringify(message.suggestions || []),
          message.createdAt || null
        ]
      );
    }

    await client.query(`UPDATE chat_sessions SET last_message_at = NOW(), updated_at = NOW() WHERE id = $1`, [sessionId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const listChatSessionMessages = async (sessionId: string) => {
  const result = await pool.query<{
    role: "user" | "assistant";
    content: string;
    plan_json: unknown;
    suggestions_json: unknown;
    created_at: string;
  }>(
    `
      SELECT role, content, plan_json, suggestions_json, created_at
      FROM chat_messages
      WHERE chat_session_id = $1
      ORDER BY created_at ASC, id ASC
    `,
    [sessionId]
  );

  return result.rows.map((row) => ({
    role: row.role,
    content: row.content,
    plan: row.plan_json,
    suggestions: Array.isArray(row.suggestions_json) ? row.suggestions_json : [],
    createdAt: row.created_at
  }));
};

export const listRecentChatMessages = async (sessionId: string, limit = 12) => {
  const result = await pool.query<{
    role: "user" | "assistant";
    content: string;
  }>(
    `
      SELECT role, content
      FROM (
        SELECT id, role, content, created_at
        FROM chat_messages
        WHERE chat_session_id = $1
        ORDER BY created_at DESC, id DESC
        LIMIT $2
      ) recent
      ORDER BY created_at ASC, id ASC
    `,
    [sessionId, limit]
  );

  return result.rows.map((row) => ({
    role: row.role,
    content: row.content
  }));
};

export const getChatSession = async (sessionId: string) => {
  const result = await pool.query<{
    id: string;
    source_type: string;
    source_user_id: string;
    language: "zh" | "en";
    created_at: string;
    updated_at: string;
    last_message_at: string;
  }>(
    `
      SELECT id, source_type, source_user_id, language, created_at, updated_at, last_message_at
      FROM chat_sessions
      WHERE id = $1
      LIMIT 1
    `,
    [sessionId]
  );

  const row = result.rows[0];

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    sourceType: row.source_type,
    sourceUserId: row.source_user_id,
    language: row.language,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastMessageAt: row.last_message_at
  };
};

export type ChatMemoryProfile = {
  favoriteArtists: string[];
  favoriteGenres: string[];
  favoriteScenarios: string[];
  dislikes: string[];
  responseTone: string;
};

const defaultProfile = (): ChatMemoryProfile => ({
  favoriteArtists: [],
  favoriteGenres: [],
  favoriteScenarios: [],
  dislikes: [],
  responseTone: ""
});

export const getChatMemoryProfile = async (source: ChatSessionSource) => {
  const sourceType = source.sourceType || "anonymous";
  const sourceUserId = source.sourceUserId || "";
  const result = await pool.query<{
    summary: string;
    profile_json: ChatMemoryProfile | null;
  }>(
    `
      SELECT summary, profile_json
      FROM chat_memory_profiles
      WHERE source_type = $1 AND source_user_id = $2
      LIMIT 1
    `,
    [sourceType, sourceUserId]
  );

  const row = result.rows[0];

  if (!row) {
    return {
      summary: "",
      profile: defaultProfile()
    };
  }

  return {
    summary: row.summary || "",
    profile: {
      ...defaultProfile(),
      ...(row.profile_json || {})
    }
  };
};

export const upsertChatMemoryProfile = async (input: {
  source: ChatSessionSource;
  language: "zh" | "en";
  summary: string;
  profile: ChatMemoryProfile;
}) => {
  const sourceType = input.source.sourceType || "anonymous";
  const sourceUserId = input.source.sourceUserId || "";

  await pool.query(
    `
      INSERT INTO chat_memory_profiles (
        source_type,
        source_user_id,
        language,
        summary,
        profile_json,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5::jsonb, NOW())
      ON CONFLICT (source_type, source_user_id)
      DO UPDATE SET
        language = EXCLUDED.language,
        summary = EXCLUDED.summary,
        profile_json = EXCLUDED.profile_json,
        updated_at = NOW()
    `,
    [sourceType, sourceUserId, input.language, input.summary, JSON.stringify(input.profile)]
  );
};
