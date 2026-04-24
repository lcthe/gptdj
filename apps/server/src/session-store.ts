import { randomUUID } from "node:crypto";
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
    expiresAt: Date.now() + SESSION_TTL_SECONDS * 1000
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
      redisClient = client;
      return client;
    } catch {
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
    setMemorySession(payload);
  }

  return payload.id;
};

export const getNeteaseSession = async (sessionId: string) => {
  const client = await getRedisClient();

  if (client) {
    const raw = await client.get(`${SESSION_KEY_PREFIX}${sessionId}`);
    return raw ? (JSON.parse(raw) as NeteaseSessionPayload) : null;
  }

  return getMemorySession(sessionId);
};

export const clearNeteaseSession = async (sessionId: string) => {
  const client = await getRedisClient();

  if (client) {
    await client.del(`${SESSION_KEY_PREFIX}${sessionId}`);
  }

  inMemorySessions.delete(sessionId);
};

export const closeSessionStore = async () => {
  if (redisClient?.isOpen) {
    await redisClient.quit();
  }
};
