import { z } from "zod";
import { getResolvedLlmConfig, type LlmProvider } from "./llm-config";
import { buildChatSystemPrompt } from "./prompts/build-chat-prompt";

const chatMessageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().min(1)
});

const chatTrackSchema = z.object({
  sourcePlaylistId: z.string().min(1).optional(),
  sourceTrackId: z.string().min(1),
  title: z.string().min(1),
  artist: z.string().default(""),
  album: z.string().default(""),
  durationMs: z.number().int().nonnegative().default(0),
  positionIndex: z.number().int().nonnegative().optional()
});

const libraryContextSchema = z.object({
  profile: z
    .object({
      uid: z.number().int().positive(),
      nickname: z.string().default("")
    })
    .optional(),
  playlists: z
    .array(
      z.object({
        sourcePlaylistId: z.string().min(1),
        title: z.string().min(1),
        trackCount: z.number().int().nonnegative(),
        tracks: z.array(chatTrackSchema).default([])
      })
    )
    .default([]),
  currentQueue: z
    .array(
      z.object({
        title: z.string().min(1),
        artist: z.string().default(""),
        duration: z.string().default(""),
        state: z.string().default("")
      })
    )
    .default([]),
  currentPlayback: z
    .object({
      title: z.string().default(""),
      artist: z.string().default(""),
      duration: z.string().default(""),
      isPlaying: z.boolean().default(false),
      currentTime: z.string().default("")
    })
    .optional()
});

const memoryContextSchema = z.object({
  summary: z.string().default(""),
  profile: z
    .object({
      favoriteArtists: z.array(z.string()).default([]),
      favoriteGenres: z.array(z.string()).default([]),
      favoriteScenarios: z.array(z.string()).default([]),
      dislikes: z.array(z.string()).default([]),
      responseTone: z.string().default("")
    })
    .optional()
});

export const chatRequestSchema = z.object({
  chatSessionId: z.string().min(1).optional(),
  messages: z.array(chatMessageSchema).min(1),
  language: z.enum(["zh", "en"]).default("zh"),
  memoryContext: memoryContextSchema.optional(),
  libraryContext: libraryContextSchema.optional()
});

type ChatMessage = z.infer<typeof chatMessageSchema>;
type ChatRequest = z.infer<typeof chatRequestSchema>;
type ChatTrack = z.infer<typeof chatTrackSchema>;

const chatPlanSchema = z.object({
  mode: z.enum(["keep_queue", "append_queue", "replace_queue"]),
  title: z.string().min(1),
  reason: z.string().min(1),
  tracks: z.array(chatTrackSchema).default([])
});

const suggestionTrackSchema = chatTrackSchema.extend({
  note: z.string().min(1).optional()
});
type ChatSuggestionTrack = z.infer<typeof suggestionTrackSchema>;

const structuredReplySchema = z.object({
  reply: z.string().min(1),
  plan: chatPlanSchema.nullable().optional(),
  suggestions: z.array(suggestionTrackSchema).max(4).nullable().optional()
});

const createUrl = (baseUrl: string, path: string) => {
  return `${baseUrl.replace(/\/$/, "")}${path}`;
};

const normalizeOpenAiContent = (content: unknown) => {
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        if (
          typeof item === "object" &&
          item !== null &&
          "type" in item &&
          item.type === "text" &&
          "text" in item &&
          typeof item.text === "string"
        ) {
          return item.text;
        }

        return "";
      })
      .join("")
      .trim();
  }

  return "";
};

const extractJsonObject = (raw: string) => {
  const trimmed = raw.trim();

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    return trimmed;
  }

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    return "";
  }

  return trimmed.slice(start, end + 1);
};

const normalizeLookupText = (value: string) => value.trim().toLowerCase();

const resolveLibraryTrack = (
  track: ChatTrack | ChatSuggestionTrack,
  request: ChatRequest
): (ChatTrack & { note?: string }) | null => {
  const playlists = request.libraryContext?.playlists || [];

  if (playlists.length === 0) {
    return null;
  }

  const allTracks = playlists.flatMap((playlist) =>
    playlist.tracks.map((libraryTrack) => ({
      ...libraryTrack,
      sourcePlaylistId: libraryTrack.sourcePlaylistId || playlist.sourcePlaylistId
    }))
  );

  const byTrackId = allTracks.find((item) => item.sourceTrackId === track.sourceTrackId);

  if (byTrackId) {
    return {
      ...byTrackId,
      note: "note" in track ? track.note : undefined
    };
  }

  const normalizedTitle = normalizeLookupText(track.title);
  const normalizedArtist = normalizeLookupText(track.artist || "");
  const normalizedAlbum = normalizeLookupText(track.album || "");

  const byMetadata = allTracks.find((item) => {
    if (normalizeLookupText(item.title) !== normalizedTitle) {
      return false;
    }

    if (normalizedArtist && normalizeLookupText(item.artist || "") !== normalizedArtist) {
      return false;
    }

    if (normalizedAlbum && normalizeLookupText(item.album || "") !== normalizedAlbum) {
      return false;
    }

    return true;
  });

  if (!byMetadata) {
    return null;
  }

  return {
    ...byMetadata,
    note: "note" in track ? track.note : undefined
  };
};

const resolveLibraryTracks = (tracks: ChatTrack[], request: ChatRequest) => {
  return tracks
    .map((track) => resolveLibraryTrack(track, request))
    .filter((track): track is ChatTrack => Boolean(track));
};

const resolveSuggestionTracks = (tracks: ChatSuggestionTrack[], request: ChatRequest) => {
  const deduped = new Map<string, ChatSuggestionTrack>();

  for (const track of tracks) {
    const resolved = resolveLibraryTrack(track, request);

    if (!resolved) {
      continue;
    }

    deduped.set(resolved.sourceTrackId, resolved);
  }

  return Array.from(deduped.values()).slice(0, 4);
};

const normalizeStructuredReply = (rawContent: string, request: ChatRequest) => {
  const jsonCandidate = extractJsonObject(rawContent);
  const hasLibrary = Boolean(request.libraryContext?.playlists.length);

  if (!jsonCandidate) {
    return {
      content: rawContent,
      plan: null as null | {
        mode: "keep_queue" | "append_queue" | "replace_queue";
        title: string;
        reason: string;
        tracks: ChatTrack[];
      },
      suggestions: [] as Array<ChatTrack & { note?: string }>
    };
  }

  let decoded: unknown;

  try {
    decoded = JSON.parse(jsonCandidate);
  } catch {
    return {
      content: rawContent,
      plan: null,
      suggestions: []
    };
  }

  const parsed = structuredReplySchema.safeParse(decoded);

  if (!parsed.success) {
    return {
      content: rawContent,
      plan: null,
      suggestions: []
    };
  }

  const resolvedPlan =
    hasLibrary && parsed.data.plan
      ? {
          ...parsed.data.plan,
          tracks: resolveLibraryTracks(parsed.data.plan.tracks, request)
        }
      : null;
  const resolvedSuggestions = hasLibrary ? resolveSuggestionTracks(parsed.data.suggestions || [], request) : [];

  return {
    content: parsed.data.reply,
    plan:
      resolvedPlan && (resolvedPlan.mode === "keep_queue" || resolvedPlan.tracks.length > 0)
        ? resolvedPlan
        : null,
    suggestions: resolvedSuggestions
  };
};

const callOpenAiCompatible = async (
  provider: LlmProvider,
  config: ReturnType<typeof getResolvedLlmConfig>,
  messages: ChatMessage[]
) => {
  const response = await fetch(createUrl(config.baseUrl, "/chat/completions"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: provider === "deepseek" ? undefined : 0.7
    })
  });

  const data = (await response.json().catch(() => null)) as
    | {
        choices?: Array<{
          message?: {
            content?: string | Array<{ type?: string; text?: string }>;
          };
        }>;
        error?: { message?: string };
      }
    | null;

  if (!response.ok) {
    throw new Error(data?.error?.message || `LLM request failed with status ${response.status}`);
  }

  const content = normalizeOpenAiContent(data?.choices?.[0]?.message?.content);

  if (!content) {
    throw new Error("LLM returned empty content");
  }

  return content;
};

const callAnthropic = async (
  config: ReturnType<typeof getResolvedLlmConfig>,
  request: ChatRequest
) => {
  const system = buildChatSystemPrompt(request);
  const messages = request.messages
    .filter((item) => item.role !== "system")
    .map((item) => ({
      role: item.role === "assistant" ? "assistant" : "user",
      content: item.content
    }));

  const response = await fetch(createUrl(config.baseUrl, "/messages"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: config.model,
      system,
      max_tokens: 1024,
      messages
    })
  });

  const data = (await response.json().catch(() => null)) as
    | {
        content?: Array<{ type?: string; text?: string }>;
        error?: { message?: string };
      }
    | null;

  if (!response.ok) {
    throw new Error(data?.error?.message || `LLM request failed with status ${response.status}`);
  }

  const content =
    data?.content
      ?.filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text)
      .join("")
      .trim() || "";

  if (!content) {
    throw new Error("LLM returned empty content");
  }

  return content;
};

export const generateChatReply = async (input: unknown) => {
  const request = chatRequestSchema.parse(input);
  const config = getResolvedLlmConfig();

  if (!config.hasApiKey || !config.apiKey) {
    throw new Error("No API key configured for the current LLM provider");
  }

  if (!config.baseUrl) {
    throw new Error("No base URL configured for the current LLM provider");
  }

  if (config.provider === "anthropic") {
    const rawContent = await callAnthropic(config, request);
    const normalized = normalizeStructuredReply(rawContent, request);

    return {
      content: normalized.content,
      plan: normalized.plan,
      suggestions: normalized.suggestions,
      provider: config.provider,
      model: config.model
    };
  }

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: buildChatSystemPrompt(request)
    },
    ...request.messages
  ];

  const rawContent = await callOpenAiCompatible(config.provider, config, messages);
  const normalized = normalizeStructuredReply(rawContent, request);

  return {
    content: normalized.content,
    plan: normalized.plan,
    suggestions: normalized.suggestions,
    provider: config.provider,
    model: config.model
  };
};
