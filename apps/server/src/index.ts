import Fastify from "fastify";
import cors from "@fastify/cors";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { env } from "./config/env";
import {
  appendChatMessages,
  createOrUpdateChatSession,
  getChatMemoryProfile,
  getChatSession,
  listChatSessionMessages,
  listRecentChatMessages,
  upsertChatMemoryProfile
} from "./chat-memory-store";
import { checkDatabaseHealth, closeDatabase } from "./db";
import { chatRequestSchema, generateChatReply } from "./chat";
import {
  getFishAudioBase,
  getFishAudioModel,
  hasFishAudioReferenceId,
  isFishAudioConfigured,
  listFishAudioVoices,
  synthesizeFishAudioSpeech
} from "./fish-audio";
import { configureNetworkProxy } from "./network-proxy";
import {
  checkNeteaseQrLogin,
  createNeteaseQrLogin,
  getNeteaseLoginProfile,
  getNeteasePlaylistTracks,
  getNeteaseTrackAudioSource,
  getNeteaseUserPlaylists
} from "./netease";
import {
  persistNeteasePlaylist,
  listPersistedPlaylistTracks,
  listPersistedSourcePlaylists,
  upsertNeteaseSourceAccount
} from "./music-source-store";
import { inferMemoryProfile } from "./memory-inference";
import {
  clearNeteaseSession,
  closeSessionStore,
  createNeteaseSession,
  getNeteaseSession,
  getSessionStoreStatus,
  initializeSessionStore
} from "./session-store";

const neteaseCookieBodySchema = z.object({
  cookie: z.string().min(1)
});

const neteaseSyncStartBodySchema = z.object({
  playlistIds: z.array(z.number().int().positive()).min(1)
});

const neteaseQrCheckBodySchema = z.object({
  key: z.string().min(1)
});

const fishTtsBodySchema = z.object({
  text: z.string().min(1),
  language: z.enum(["zh", "en"]).optional(),
  referenceId: z.string().min(1).optional()
});

type NeteaseSyncWarning = {
  playlistId: number;
  playlistName: string;
  error: string;
};

type NeteaseSyncJob = {
  id: string;
  sessionId: string;
  sourceUserId: string;
  status: "queued" | "running" | "saving" | "completed" | "failed";
  phase: "fetching" | "saving" | "completed" | "failed";
  profile: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  };
  totalPlaylists: number;
  processedPlaylists: number;
  warningCount: number;
  warnings: NeteaseSyncWarning[];
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  persisted?: {
    sourceAccountId: number;
    playlistCount: number;
    trackCount: number;
  };
  error?: string;
};

const app = Fastify({
  logger: env.LOG_PRETTY
    ? {
        level: env.LOG_LEVEL,
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            singleLine: false,
            translateTime: "yyyy-mm-dd HH:MM:ss.l",
            ignore: "hostname",
            hideObject: true,
            messageFormat: "{msg}"
          }
        }
      }
    : {
        level: env.LOG_LEVEL
      }
});

const formatLogContext = (context: Record<string, string | number | undefined>) => {
  return Object.entries(context)
    .filter(([, value]) => value !== undefined && value !== "")
    .map(([key, value]) => `${key}=${value}`)
    .join(" | ");
};

const getDatabaseTarget = () => {
  try {
    const databaseUrl = new URL(env.DATABASE_URL);

    return {
      host: databaseUrl.hostname,
      port: databaseUrl.port || "5432",
      database: databaseUrl.pathname.replace(/^\//, "") || "unknown",
      user: decodeURIComponent(databaseUrl.username) || "unknown",
      schema: env.DATABASE_SCHEMA
    };
  } catch {
    return {
      host: "unknown",
      port: "unknown",
      database: "unknown",
      user: "unknown",
      schema: env.DATABASE_SCHEMA
    };
  }
};

const neteaseSyncJobs = new Map<string, NeteaseSyncJob>();
const NETEASE_SESSION_HEADER = "x-gptdj-session-id";
const NETEASE_PLAYLIST_SYNC_CONCURRENCY = 1;

const updateNeteaseSyncJob = (jobId: string, updater: (job: NeteaseSyncJob) => void) => {
  const job = neteaseSyncJobs.get(jobId);

  if (!job) {
    return;
  }

  updater(job);
  job.updatedAt = new Date().toISOString();
};

const serializeNeteaseSyncJob = (job: NeteaseSyncJob) => ({
  id: job.id,
  status: job.status,
  phase: job.phase,
  totalPlaylists: job.totalPlaylists,
  processedPlaylists: job.processedPlaylists,
  warningCount: job.warningCount,
  warnings: job.warnings,
  startedAt: job.startedAt,
  updatedAt: job.updatedAt,
  completedAt: job.completedAt,
  persisted: job.persisted,
  error: job.error
});

const getRequestSessionId = (request: { headers: Record<string, unknown> }) => {
  const rawHeader = request.headers[NETEASE_SESSION_HEADER];

  if (Array.isArray(rawHeader)) {
    return rawHeader[0] || "";
  }

  return typeof rawHeader === "string" ? rawHeader : "";
};

const requireNeteaseSession = async (
  request: { headers: Record<string, unknown> },
  reply: { status: (code: number) => unknown }
) => {
  const sessionId = getRequestSessionId(request);

  if (!sessionId) {
    reply.status(401);

    return {
      ok: false as const,
      error: "Missing NetEase session"
    };
  }

  const session = await getNeteaseSession(sessionId);

  if (!session) {
    reply.status(401);

    return {
      ok: false as const,
      error: "Session not found"
    };
  }

  return {
    ok: true as const,
    sessionId,
    session
  };
};

const findNeteaseSyncJobByUserId = (sourceUserId: string) => {
  for (const job of neteaseSyncJobs.values()) {
    if (String(job.profile.uid) !== sourceUserId) {
      continue;
    }

    if (job.status === "completed" || job.status === "failed") {
      continue;
    }

    return job;
  }

  return null;
};

const shouldInvalidateNeteaseSession = (message?: string) => {
  return message === "No NetEase user id found in login status";
};

const mapWithConcurrency = async <TInput, TOutput>(
  items: TInput[],
  concurrency: number,
  mapper: (item: TInput, index: number) => Promise<TOutput>
) => {
  const limit = Math.max(1, concurrency);
  const results = new Array<TOutput>(items.length);
  let cursor = 0;

  const worker = async () => {
    while (cursor < items.length) {
      const currentIndex = cursor;
      cursor += 1;
      results[currentIndex] = await mapper(items[currentIndex], currentIndex);
    }
  };

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));

  return results;
};

const buildChatLibraryContext = async (session: Awaited<ReturnType<typeof getNeteaseSession>>) => {
  if (!session) {
    return undefined;
  }

  const playlists = await listPersistedSourcePlaylists("netease", String(session.profile.uid));
  const summarizedPlaylists = await Promise.all(
    playlists.slice(0, 6).map(async (playlist) => {
      const details = await listPersistedPlaylistTracks(playlist.sourcePlaylistId);

      return {
        sourcePlaylistId: playlist.sourcePlaylistId,
        title: playlist.title,
        trackCount: playlist.trackCount,
        tracks: (details?.tracks || []).slice(0, 12).map((track) => ({
          sourcePlaylistId: playlist.sourcePlaylistId,
          sourceTrackId: String(track.sourceTrackId),
          title: track.title,
          artist: track.artist || "",
          album: track.album || "",
          durationMs: track.durationMs || 0,
          positionIndex: track.positionIndex
        }))
      };
    })
  );

  return {
    profile: {
      uid: session.profile.uid,
      nickname: session.profile.nickname
    },
    playlists: summarizedPlaylists
  };
};

const runNeteasePlaylistSyncJob = async (
  jobId: string,
  cookie: string,
  result: Awaited<ReturnType<typeof getNeteaseUserPlaylists>>
) => {
  try {
    const sourceAccountId = await upsertNeteaseSourceAccount({
      ...result.profile,
      cookie
    });

    updateNeteaseSyncJob(jobId, (job) => {
      job.persisted = {
        sourceAccountId,
        playlistCount: 0,
        trackCount: 0
      };
    });

    updateNeteaseSyncJob(jobId, (job) => {
      job.status = "running";
      job.phase = "fetching";
    });

    const syncWarnings: NeteaseSyncWarning[] = [];
    let persistedPlaylistCount = 0;
    let persistedTrackCount = 0;

    await mapWithConcurrency(result.playlists, NETEASE_PLAYLIST_SYNC_CONCURRENCY, async (playlist) => {
      let tracks: Awaited<ReturnType<typeof getNeteasePlaylistTracks>> = [];

      try {
        tracks = await getNeteasePlaylistTracks(playlist.id, cookie);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : `Failed to fetch NetEase playlist tracks for playlist ${playlist.id}`;

        app.log.warn(
          `NetEase playlist track sync skipped | ${formatLogContext({
            playlistId: playlist.id,
            playlistName: playlist.name,
            error: message
          })}`
        );

        syncWarnings.push({
          playlistId: playlist.id,
          playlistName: playlist.name,
          error: message
        });
      } finally {
        const persisted = await persistNeteasePlaylist({
          sourceAccountId,
          playlist: {
            ...playlist,
            tracks
          }
        });

        persistedPlaylistCount += 1;
        persistedTrackCount += persisted.trackCount;

        updateNeteaseSyncJob(jobId, (job) => {
          job.processedPlaylists += 1;
          job.warningCount = syncWarnings.length;
          job.warnings = [...syncWarnings];
          job.persisted = {
            sourceAccountId,
            playlistCount: persistedPlaylistCount,
            trackCount: persistedTrackCount
          };
        });
      }
    });

    updateNeteaseSyncJob(jobId, (job) => {
      job.status = "completed";
      job.phase = "completed";
      job.warningCount = syncWarnings.length;
      job.warnings = [...syncWarnings];
      job.persisted = {
        sourceAccountId,
        playlistCount: persistedPlaylistCount,
        trackCount: persistedTrackCount
      };
      job.completedAt = new Date().toISOString();
    });
  } catch (error) {
    app.log.error(
      `NetEase playlist sync failed | ${formatLogContext({
        jobId,
        error: error instanceof Error ? error.message : "Failed to sync NetEase playlists"
      })}`
    );

    updateNeteaseSyncJob(jobId, (job) => {
      job.status = "failed";
      job.phase = "failed";
      job.error = error instanceof Error ? error.message : "Failed to sync NetEase playlists";
      job.completedAt = new Date().toISOString();
    });
  }
};

app.get("/health", async () => {
  const database = await checkDatabaseHealth();

  return {
    ok: true,
    app: env.APP_NAME,
    timestamp: new Date().toISOString(),
    database
  };
});

app.get("/api/db/status", async () => {
  return await checkDatabaseHealth();
});

app.get("/api/tts/voices", async (request, reply) => {
  const query = z
    .object({
      language: z.string().min(1).optional()
    })
    .safeParse(request.query);

  if (!isFishAudioConfigured()) {
    reply.status(503);

    return {
      ok: false,
      error: "Fish Audio is not configured"
    };
  }

  try {
    const voices = await listFishAudioVoices(query.success ? query.data.language : undefined);

    return {
      ok: true,
      items: voices
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to load Fish Audio voices"
    };
  }
});

app.post("/api/tts/speak", async (request, reply) => {
  const parsed = fishTtsBodySchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid Fish Audio TTS payload",
      issues: parsed.error.flatten()
    };
  }

  if (!isFishAudioConfigured()) {
    reply.status(503);

    return {
      ok: false,
      error: "Fish Audio is not configured"
    };
  }

  try {
    const result = await synthesizeFishAudioSpeech(parsed.data);

    reply.header("Content-Type", result.contentType);
    reply.header("Cache-Control", "no-store");
    reply.header("X-GPTDJ-TTS-Provider", "fish-audio");
    reply.header("X-GPTDJ-TTS-Reference", result.referenceId);
    reply.header("X-GPTDJ-TTS-Model", result.model);

    return reply.send(result.audioBuffer);
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Fish Audio TTS failed"
    };
  }
});

app.post("/api/chat", async (request, reply) => {
  const parsed = chatRequestSchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid chat payload",
      issues: parsed.error.flatten()
    };
  }

  try {
    const sessionId = getRequestSessionId(request);
    const session = sessionId ? await getNeteaseSession(sessionId) : null;
    const libraryContext = await buildChatLibraryContext(session);
    const persistedSource = session
      ? {
          sourceType: "netease",
          sourceUserId: String(session.profile.uid)
        }
      : undefined;
    const chatSessionId = await createOrUpdateChatSession({
      sessionId: parsed.data.chatSessionId,
      language: parsed.data.language,
      source: persistedSource
    });
    const memorySource =
      persistedSource ||
      ({
        sourceType: "chat-session",
        sourceUserId: chatSessionId
      } as const);
    const memoryProfile = await getChatMemoryProfile(memorySource);
    const recentPersistedMessages =
      parsed.data.chatSessionId && parsed.data.messages.length <= 3 ? await listRecentChatMessages(chatSessionId) : [];
    const recentRequestMessages = parsed.data.messages.slice(-12);
    const combinedMessages = [...recentPersistedMessages, ...recentRequestMessages].filter(
      (item, index, items) =>
        index === 0 ||
        item.role !== items[index - 1].role ||
        item.content.trim() !== items[index - 1].content.trim()
    );
    const result = await generateChatReply({
      ...parsed.data,
      messages: combinedMessages,
      memoryContext: memoryProfile,
      libraryContext: libraryContext
        ? {
            ...libraryContext,
            currentQueue: parsed.data.libraryContext?.currentQueue || []
          }
        : parsed.data.libraryContext
    });

    const latestUserMessage = parsed.data.messages[parsed.data.messages.length - 1];

    if (latestUserMessage?.role === "user") {
      await appendChatMessages(chatSessionId, [
        {
          role: "user",
          content: latestUserMessage.content
        },
        {
          role: "assistant",
          content: result.content,
          plan: result.plan || null,
          suggestions: result.suggestions || []
        }
      ]);

      const nextMemory = await inferMemoryProfile({
        language: parsed.data.language,
        existingSummary: memoryProfile.summary,
        existingProfile: memoryProfile.profile,
        userMessage: latestUserMessage.content,
        assistantReply: result.content
      }).catch(() => null);

      if (nextMemory) {
        await upsertChatMemoryProfile({
          source: memorySource,
          language: parsed.data.language,
          summary: nextMemory.summary,
          profile: nextMemory.profile
        });
      }
    }

    return {
      ok: true,
      chatSessionId,
      message: {
        role: "assistant",
        content: result.content
      },
      plan: result.plan || null,
      suggestions: result.suggestions || [],
      provider: result.provider,
      model: result.model
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Chat generation failed"
    };
  }
});

app.get("/api/scenes", async () => {
  return {
    items: [
      { id: "study", name: "Study", description: "Low-vocal, focused, stable rhythm" },
      { id: "work", name: "Work", description: "Sharper energy for daytime productivity" },
      { id: "sleep", name: "Sleep", description: "Soft, quiet, slow transitions" }
    ]
  };
});

app.post("/api/plans/preview", async () => {
  return {
    title: "Focus Session Preview",
    summary: "A 90-minute study plan with low lyric density and gentle energy ramps.",
    queue: [
      "Warm Focus Intro",
      "Quiet Loops for Reading",
      "Night Shift Soft Beats",
      "Low Vocal Study Session"
    ]
  };
});

app.post("/api/netease/qr/start", async (_request, reply) => {
  try {
    const result = await createNeteaseQrLogin();

    return {
      ok: true,
      ...result
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to start NetEase QR login"
    };
  }
});

app.post("/api/netease/qr/check", async (request, reply) => {
  const parsed = neteaseQrCheckBodySchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid NetEase QR check payload",
      issues: parsed.error.flatten()
    };
  }

  try {
    const result = await checkNeteaseQrLogin(parsed.data.key);

    return {
      ok: true,
      ...result
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to check NetEase QR login"
    };
  }
});

app.post("/api/netease/login/status", async (request, reply) => {
  const parsed = neteaseCookieBodySchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid NetEase login status payload",
      issues: parsed.error.flatten()
    };
  }

  try {
    const profile = await getNeteaseLoginProfile(parsed.data.cookie);

    return {
      ok: true,
      profile
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to fetch NetEase login status"
    };
  }
});

app.post("/api/netease/playlists", async (request, reply) => {
  const parsed = neteaseCookieBodySchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid NetEase playlists payload",
      issues: parsed.error.flatten()
    };
  }

  try {
    const result = await getNeteaseUserPlaylists(parsed.data.cookie);
    const sessionId = await createNeteaseSession({
      cookie: parsed.data.cookie,
      profile: result.profile
    });
    const activeJob = findNeteaseSyncJobByUserId(String(result.profile.uid));

    return {
      ok: true,
      ...result,
      sessionId,
      syncJob: activeJob ? serializeNeteaseSyncJob(activeJob) : null
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to fetch NetEase playlists"
    };
  }
});

app.post("/api/netease/sync", async (request, reply) => {
  const auth = await requireNeteaseSession(request, reply);

  if (!auth.ok) {
    return auth;
  }

  const parsed = neteaseSyncStartBodySchema.safeParse(request.body);

  if (!parsed.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid NetEase sync payload",
      issues: parsed.error.flatten()
    };
  }

  const activeJob = findNeteaseSyncJobByUserId(String(auth.session.profile.uid));

  if (activeJob) {
    reply.status(409);

    return {
      ok: false,
      error: "A NetEase sync job is already running",
      job: serializeNeteaseSyncJob(activeJob)
    };
  }

  try {
    const result = await getNeteaseUserPlaylists(auth.session.cookie);
    const selectedIds = new Set(parsed.data.playlistIds.map(String));
    const selectedPlaylists = result.playlists.filter((playlist) => selectedIds.has(String(playlist.id)));

    if (selectedPlaylists.length === 0) {
      reply.status(400);

      return {
        ok: false,
        error: "No valid playlists selected for sync"
      };
    }

    const jobId = randomUUID();
    const startedAt = new Date().toISOString();

    neteaseSyncJobs.set(jobId, {
      id: jobId,
      sessionId: auth.sessionId,
      sourceUserId: String(result.profile.uid),
      status: "queued",
      phase: "fetching",
      profile: result.profile,
      totalPlaylists: selectedPlaylists.length,
      processedPlaylists: 0,
      warningCount: 0,
      warnings: [],
      startedAt,
      updatedAt: startedAt
    });

    void runNeteasePlaylistSyncJob(jobId, auth.session.cookie, {
      ...result,
      playlists: selectedPlaylists
    });

    return {
      ok: true,
      selectedPlaylistCount: selectedPlaylists.length,
      syncJob: serializeNeteaseSyncJob(neteaseSyncJobs.get(jobId)!)
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to start NetEase playlist sync"
    };
  }
});

app.get("/api/netease/session/:sessionId", async (request, reply) => {
  const params = z
    .object({
      sessionId: z.string().min(1)
    })
    .safeParse(request.params);

  if (!params.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid session id"
    };
  }

  const auth = await requireNeteaseSession(request, reply);

  if (!auth.ok) {
    return auth;
  }

  if (auth.sessionId !== params.data.sessionId) {
    reply.status(403);

    return {
      ok: false,
      error: "Session mismatch"
    };
  }

  const session = await getNeteaseSession(params.data.sessionId);

  if (!session) {
    reply.status(404);

    return {
      ok: false,
      error: "Session not found"
    };
  }

  try {
    const profile = await getNeteaseLoginProfile(session.cookie);
    const playlists = await listPersistedSourcePlaylists("netease", String(profile.uid));
    const activeJob = findNeteaseSyncJobByUserId(String(profile.uid));

    return {
      ok: true,
      sessionId: params.data.sessionId,
      profile,
      playlists: playlists.map((item) => ({
        id: Number(item.sourcePlaylistId),
        name: item.title,
        coverUrl: item.coverUrl,
        trackCount: item.trackCount,
        playCount: 0,
        sourcePlaylistId: item.sourcePlaylistId
      })),
      persisted: {
        playlistCount: playlists.length,
        trackCount: playlists.reduce((sum, item) => sum + item.trackCount, 0)
      },
      syncJob: activeJob ? serializeNeteaseSyncJob(activeJob) : null
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Session restore failed";

    if (shouldInvalidateNeteaseSession(message)) {
      await clearNeteaseSession(params.data.sessionId);
      reply.status(401);

      return {
        ok: false,
        error: message
      };
    }

    reply.status(502);

    return {
      ok: false,
      error: message
    };
  }
});

app.get("/api/chat/sessions/:chatSessionId", async (request, reply) => {
  const params = z
    .object({
      chatSessionId: z.string().min(1)
    })
    .safeParse(request.params);

  if (!params.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid chat session id"
    };
  }

  try {
    const session = await getChatSession(params.data.chatSessionId);

    if (!session) {
      reply.status(404);

      return {
        ok: false,
        error: "Chat session not found"
      };
    }

    const messages = await listChatSessionMessages(params.data.chatSessionId);

    return {
      ok: true,
      session,
      messages
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to load chat session"
    };
  }
});

app.delete("/api/netease/session/:sessionId", async (request, reply) => {
  const params = z
    .object({
      sessionId: z.string().min(1)
    })
    .safeParse(request.params);

  if (!params.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid session id"
    };
  }

  const auth = await requireNeteaseSession(request, reply);

  if (!auth.ok) {
    return auth;
  }

  if (auth.sessionId !== params.data.sessionId) {
    reply.status(403);

    return {
      ok: false,
      error: "Session mismatch"
    };
  }

  await clearNeteaseSession(params.data.sessionId);

  return {
    ok: true
  };
});

app.get("/api/netease/sync-jobs/:jobId", async (request, reply) => {
  const params = z
    .object({
      jobId: z.string().min(1)
    })
    .safeParse(request.params);

  if (!params.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid sync job id"
    };
  }

  const auth = await requireNeteaseSession(request, reply);

  if (!auth.ok) {
    return auth;
  }

  const job = neteaseSyncJobs.get(params.data.jobId);

  if (!job) {
    reply.status(404);

    return {
      ok: false,
      error: "Sync job not found"
    };
  }

  if (job.sessionId !== auth.sessionId || job.sourceUserId !== String(auth.session.profile.uid)) {
    reply.status(403);

    return {
      ok: false,
      error: "Forbidden"
    };
  }

  return {
    ok: true,
    job: serializeNeteaseSyncJob(job)
  };
});

app.get("/api/library/playlists", async (request, reply) => {
  const auth = await requireNeteaseSession(request, reply);

  if (!auth.ok) {
    return auth;
  }

  try {
    const playlists = await listPersistedSourcePlaylists("netease", String(auth.session.profile.uid));

    return {
      ok: true,
      items: playlists
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to load persisted playlists"
    };
  }
});

app.get("/api/library/playlists/:sourcePlaylistId/tracks", async (request, reply) => {
  const params = z
    .object({
      sourcePlaylistId: z.string().min(1)
    })
    .safeParse(request.params);

  if (!params.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid playlist id"
    };
  }

  const auth = await requireNeteaseSession(request, reply);

  if (!auth.ok) {
    return auth;
  }

  try {
    const result = await listPersistedPlaylistTracks(params.data.sourcePlaylistId);

    if (!result) {
      reply.status(404);

      return {
        ok: false,
        error: "Playlist not found"
      };
    }

    if (result.playlist.sourceUserId !== String(auth.session.profile.uid)) {
      reply.status(403);

      return {
        ok: false,
        error: "Forbidden"
      };
    }

    return {
      ok: true,
      ...result
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to load playlist tracks"
    };
  }
});

app.get("/api/audio/track/:sourceTrackId", async (request, reply) => {
  const params = z
    .object({
      sourceTrackId: z.string().min(1)
    })
    .safeParse(request.params);

  if (!params.success) {
    reply.status(400);

    return {
      ok: false,
      error: "Invalid track id"
    };
  }

  const auth = await requireNeteaseSession(request, reply);

  if (!auth.ok) {
    return auth;
  }

  try {
    const audio = await getNeteaseTrackAudioSource(params.data.sourceTrackId, auth.session.cookie);

    if (!audio?.url) {
      reply.status(404);

      return {
        ok: false,
        error: "Playable audio source not found"
      };
    }

    return {
      ok: true,
      trackId: params.data.sourceTrackId,
      ...audio
    };
  } catch (error) {
    reply.status(500);

    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to resolve audio source"
    };
  }
});

const start = async () => {
  try {
    await app.register(cors, {
      origin: true,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    });

    const proxyStatus = await configureNetworkProxy();
    const database = await checkDatabaseHealth();
    const databaseTarget = getDatabaseTarget();
    await initializeSessionStore();
    const sessionStore = getSessionStoreStatus();

    app.log.info(
      `Starting GPTDJ server | ${formatLogContext({
        app: env.APP_NAME,
        host: env.HOST,
        port: env.PORT
      })}`
    );

    app.log.info(
      `Database target configured | ${formatLogContext({
        host: databaseTarget.host,
        port: databaseTarget.port,
        database: databaseTarget.database,
        user: databaseTarget.user,
        schema: databaseTarget.schema
      })}`
    );

    app.log.info(
      `Session store configured | ${formatLogContext({
        mode: sessionStore.mode,
        redisHost: sessionStore.redis.host,
        redisPort: sessionStore.redis.port,
        redisConnected: sessionStore.redis.connected ? "yes" : "no",
        fallbackLoaded: sessionStore.fallback.loaded ? "yes" : "no",
        fallbackSessions: sessionStore.fallback.sessionCount,
        fallbackFile: sessionStore.mode === "file-fallback" ? sessionStore.fallback.file : undefined,
        redisError: sessionStore.redis.connected ? undefined : sessionStore.redis.error
      })}`
    );

    app.log.info(
      `Network proxy configured | ${formatLogContext({
        enabled: proxyStatus.enabled ? "yes" : "no",
        active: proxyStatus.configured ? "yes" : "no",
        proxyUrl: proxyStatus.url || undefined,
        reason: proxyStatus.reason
      })}`
    );

    app.log.info(
      `Fish Audio TTS configured | ${formatLogContext({
        enabled: isFishAudioConfigured() ? "yes" : "no",
        baseUrl: isFishAudioConfigured() ? getFishAudioBase() : undefined,
        model: isFishAudioConfigured() ? getFishAudioModel() : undefined,
        referenceConfigured: hasFishAudioReferenceId() ? "yes" : "no"
      })}`
    );

    if (database.ok) {
      app.log.info(
        `Database connection ready | ${formatLogContext({
          database: database.database,
          schema: database.schema,
          searchPath: database.searchPath
        })}`
      );
    } else {
      app.log.warn(
        `Database connection check failed | ${formatLogContext({
          database: database.database,
          schema: database.schema,
          searchPath: database.searchPath,
          error: database.error
        })}`
      );
    }

    const address = await app.listen({
      port: env.PORT,
      host: env.HOST
    });

    app.log.info(
      `GPTDJ server started | ${formatLogContext({
        address,
        app: env.APP_NAME,
        host: env.HOST,
        port: env.PORT
      })}`
    );
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
};

app.addHook("onClose", async () => {
  await closeSessionStore();
  await closeDatabase();
});

void start();
