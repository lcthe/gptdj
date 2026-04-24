import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "redis";
import { env } from "./config/env";

type NeteaseSessionPayload = {
  id: string;
  cookie: string;
  profile: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  };
  createdAt: string;
};

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const SESSION_KEY_PREFIX = "gptdj:netease:session:";
const FALLBACK_STORE_DIR = path.resolve(process.cwd(), ".runtime");
const FALLBACK_STORE_FILE = path.join(FALLBACK_STORE_DIR, "netease-sessions.json");

const inMemorySessions = new Map<string, { payload: NeteaseSessionPayload; expiresAt: number }>();

type BasicRedisClient = {
  isOpen: boolean;
  connect: () => Promise<void>;
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string, options: { EX: number }) => Promise<unknown>;
  del: (key: string) => Promise<unknown>;
  quit: () => Promise<unknown>;
  on: (event: string, listener: (...args: unknown[]) => void) => unknown;
};

let redisClient: BasicRedisClient | null = null;
let redisConnectPromise: Promise<BasicRedisClient | null> | null = null;
let fileStoreLoaded = false;
let fileStoreWritePromise: Promise<void> = Promise.resolve();
let lastRedisError = "";

const getExpiresAt = () => Date.now() + SESSION_TTL_SECONDS * 1000;

const pruneExpiredSessions = () => {
  const now = Date.now();

  for (const [sessionId, stored] of inMemorySessions.entries()) {
    if (stored.expiresAt <= now) {
      inMemorySessions.delete(sessionId);
    }
  }
};

const persistFallbackStore = async () => {
  pruneExpiredSessions();

  await mkdir(FALLBACK_STORE_DIR, { recursive: true });

  const serialized = JSON.stringify(
    Array.from(inMemorySessions.entries()).map(([sessionId, stored]) => ({
      sessionId,
      payload: stored.payload,
      expiresAt: stored.expiresAt
    })),
    null,
    2
  );

  await writeFile(FALLBACK_STORE_FILE, serialized, "utf-8");
};

const queueFallbackStoreWrite = () => {
  fileStoreWritePromise = fileStoreWritePromise
    .then(() => persistFallbackStore())
    .catch(() => undefined);

  return fileStoreWritePromise;
};

const loadFallbackStore = async () => {
  if (fileStoreLoaded) {
    return;
  }

  fileStoreLoaded = true;

  try {
    const raw = await readFile(FALLBACK_STORE_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Array<{
      sessionId: string;
      payload: NeteaseSessionPayload;
      expiresAt: number;
    }>;

    for (const item of parsed) {
      if (!item?.sessionId || !item?.payload || typeof item.expiresAt !== "number") {
        continue;
      }

      if (item.expiresAt <= Date.now()) {
        continue;
      }

      inMemorySessions.set(item.sessionId, {
        payload: item.payload,
        expiresAt: item.expiresAt
      });
    }
  } catch {
    // Ignore missing or invalid fallback store files and start clean.
  }
};

const getMemorySession = (sessionId: string) => {
  const stored = inMemorySessions.get(sessionId);

  if (!stored) {
    return null;
  }

  if (stored.expiresAt <= Date.now()) {
    inMemorySessions.delete(sessionId);
    return null;
  }

  return stored.payload;
};

const setMemorySession = (payload: NeteaseSessionPayload) => {
  inMemorySessions.set(payload.id, {
    payload,
    expiresAt: getExpiresAt()
  });
};

const refreshRedisSession = async (client: BasicRedisClient, payload: NeteaseSessionPayload) => {
  await client.set(`${SESSION_KEY_PREFIX}${payload.id}`, JSON.stringify(payload), {
    EX: SESSION_TTL_SECONDS
  });
};

const getRedisClient = async () => {
  if (redisClient?.isOpen) {
    return redisClient;
  }

  if (redisConnectPromise) {
    return redisConnectPromise;
  }

  redisConnectPromise = (async () => {
    try {
      const client = createClient({
        url: env.REDIS_URL
      }) as unknown as BasicRedisClient;

      client.on("error", () => undefined);
      await client.connect();
      lastRedisError = "";
      redisClient = client;
      return client;
    } catch (error) {
      lastRedisError = error instanceof Error ? error.message : "Unknown Redis connection error";
      redisConnectPromise = null;
      redisClient = null;
      return null;
    }
  })();

  return redisConnectPromise;
};

export const createNeteaseSession = async (input: { cookie: string; profile: NeteaseSessionPayload["profile"] }) => {
  const payload: NeteaseSessionPayload = {
    id: randomUUID(),
    cookie: input.cookie,
    profile: input.profile,
    createdAt: new Date().toISOString()
  };

  const client = await getRedisClient();

  if (client) {
    await client.set(`${SESSION_KEY_PREFIX}${payload.id}`, JSON.stringify(payload), {
      EX: SESSION_TTL_SECONDS
    });
  } else {
    await loadFallbackStore();
    setMemorySession(payload);
    await queueFallbackStoreWrite();
  }

  return payload.id;
};

export const getNeteaseSession = async (sessionId: string) => {
  const client = await getRedisClient();

  if (client) {
    const raw = await client.get(`${SESSION_KEY_PREFIX}${sessionId}`);

    if (!raw) {
      return null;
    }

    const payload = JSON.parse(raw) as NeteaseSessionPayload;
    await refreshRedisSession(client, payload);
    return payload;
  }

  await loadFallbackStore();
  const payload = getMemorySession(sessionId);

  if (payload) {
    setMemorySession(payload);
    await queueFallbackStoreWrite();
  }

  return payload;
};

export const clearNeteaseSession = async (sessionId: string) => {
  const client = await getRedisClient();

  if (client) {
    await client.del(`${SESSION_KEY_PREFIX}${sessionId}`);
  }

  await loadFallbackStore();
  inMemorySessions.delete(sessionId);
  await queueFallbackStoreWrite();
};

export const closeSessionStore = async () => {
  await queueFallbackStoreWrite();

  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
};

export const initializeSessionStore = async () => {
  const client = await getRedisClient();

  if (!client) {
    await loadFallbackStore();
  }

  return client;
};

export const getSessionStoreStatus = () => {
  pruneExpiredSessions();

  let redisHost = "unknown";
  let redisPort = "unknown";

  try {
    const redisUrl = new URL(env.REDIS_URL);
    redisHost = redisUrl.hostname || "unknown";
    redisPort = redisUrl.port || "6379";
  } catch {
    redisHost = "invalid";
    redisPort = "invalid";
  }

  return {
    mode: redisClient?.isOpen ? "redis" : "file-fallback",
    redis: {
      configured: Boolean(env.REDIS_URL),
      connected: Boolean(redisClient?.isOpen),
      host: redisHost,
      port: redisPort,
      error: lastRedisError
    },
    fallback: {
      loaded: fileStoreLoaded,
      file: FALLBACK_STORE_FILE,
      sessionCount: inMemorySessions.size
    }
  };
};
