import { z } from "zod";
import { getResolvedLlmConfig, type LlmProvider } from "./llm-config";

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

export const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1),
  language: z.enum(["zh", "en"]).default("zh"),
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

const structuredReplySchema = z.object({
  reply: z.string().min(1),
  plan: chatPlanSchema.nullable().optional()
});

const systemPrompts = {
  en: "You are Claudio, an AI DJ for GPTDJ. Reply conversationally, warmly, and concisely. Help shape music mood, pacing, and listening plans.",
  zh: "你是 GPTDJ 里的 AI DJ Claudio。请用自然、温暖、简洁的方式回复，帮助用户调整音乐氛围、节奏与收听计划。"
} as const;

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

const buildLibraryPrompt = (request: ChatRequest) => {
  if (!request.libraryContext || request.libraryContext.playlists.length === 0) {
    return "";
  }

  const profileSummary = request.libraryContext.profile
    ? request.language === "zh"
      ? `当前用户：${request.libraryContext.profile.nickname || "已登录用户"}（UID ${request.libraryContext.profile.uid}）`
      : `Current listener: ${request.libraryContext.profile.nickname || "signed-in user"} (UID ${request.libraryContext.profile.uid})`
    : "";

  const queueSummary =
    request.libraryContext.currentQueue.length > 0
      ? request.language === "zh"
        ? `当前播放队列：${request.libraryContext.currentQueue
            .slice(0, 8)
            .map((item, index) => `${index + 1}. ${item.title} - ${item.artist}`)
            .join(" | ")}`
        : `Current queue: ${request.libraryContext.currentQueue
            .slice(0, 8)
            .map((item, index) => `${index + 1}. ${item.title} - ${item.artist}`)
            .join(" | ")}`
      : request.language === "zh"
        ? "当前播放队列为空。"
        : "Current queue is empty.";

  const playbackSummary = request.libraryContext.currentPlayback
    ? request.language === "zh"
      ? `当前播放状态：${request.libraryContext.currentPlayback.isPlaying ? "正在播放" : "已暂停"}；当前歌曲 ${
          request.libraryContext.currentPlayback.title || "暂无"
        } - ${request.libraryContext.currentPlayback.artist || "未知艺术家"}；进度 ${
          request.libraryContext.currentPlayback.currentTime || "00:00"
        } / ${request.libraryContext.currentPlayback.duration || "00:00"}`
      : `Playback status: ${request.libraryContext.currentPlayback.isPlaying ? "playing" : "paused"}; current track ${
          request.libraryContext.currentPlayback.title || "none"
        } - ${request.libraryContext.currentPlayback.artist || "unknown artist"}; progress ${
          request.libraryContext.currentPlayback.currentTime || "00:00"
        } / ${request.libraryContext.currentPlayback.duration || "00:00"}`
    : "";

  const playlistsSummary = request.libraryContext.playlists
    .map((playlist) => {
      const tracks = playlist.tracks
        .slice(0, 10)
        .map(
          (track) =>
            `${track.positionIndex !== undefined ? `${track.positionIndex + 1}. ` : ""}${track.title} - ${track.artist} [${
              track.sourceTrackId
            }]`
        )
        .join(" | ");

      return request.language === "zh"
        ? `歌单 ${playlist.title} (id=${playlist.sourcePlaylistId}, 共 ${playlist.trackCount} 首): ${tracks || "无曲目摘要"}`
        : `Playlist ${playlist.title} (id=${playlist.sourcePlaylistId}, ${playlist.trackCount} tracks): ${tracks || "no track summary"}`;
    })
    .join("\n");

  return request.language === "zh"
    ? `
你可以使用下面这份“用户已同步音乐库”来做推荐和排队，只能从库里的歌曲中选歌，不要虚构不存在的歌。
${profileSummary}
${queueSummary}
${playbackSummary}
已同步歌单与歌曲摘要：
${playlistsSummary}

请返回严格 JSON，不要输出 markdown，不要加代码块。格式必须是：
{"reply":"给用户的自然语言回复","plan":{"mode":"keep_queue|append_queue|replace_queue","title":"本次计划标题","reason":"为什么这样排","tracks":[{"sourcePlaylistId":"歌单id","sourceTrackId":"曲目id","title":"歌名","artist":"歌手","album":"专辑","durationMs":0,"positionIndex":0}]}}

说明：
- keep_queue: 保留当前队列，不改播放器，tracks 可以为空
- append_queue: 把新歌追加到当前队列后面，tracks 至少 1 首
- replace_queue: 直接替换当前队列，tracks 至少 1 首

如果暂时不适合改队列，就返回：
{"reply":"给用户的自然语言回复","plan":null}
`
    : `
You may use the synced music library below to recommend and plan playback. Only pick tracks that exist in the library. Do not invent songs.
${profileSummary}
${queueSummary}
${playbackSummary}
Synced playlists and track summary:
${playlistsSummary}

Return strict JSON only. No markdown, no code fences. The format must be:
{"reply":"natural language reply for the listener","plan":{"mode":"keep_queue|append_queue|replace_queue","title":"plan title","reason":"why this queue works","tracks":[{"sourcePlaylistId":"playlist id","sourceTrackId":"track id","title":"track title","artist":"artist","album":"album","durationMs":0,"positionIndex":0}]}}

Rules:
- keep_queue: keep the current queue unchanged, tracks may be empty
- append_queue: append tracks to the current queue, tracks must contain at least 1 item
- replace_queue: replace the current queue entirely, tracks must contain at least 1 item

If you should not change the queue yet, return:
{"reply":"natural language reply for the listener","plan":null}
`;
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

const normalizeStructuredReply = (rawContent: string, request: ChatRequest) => {
  if (!request.libraryContext || request.libraryContext.playlists.length === 0) {
    return {
      content: rawContent,
      plan: null as null | {
        mode: "keep_queue" | "append_queue" | "replace_queue";
        title: string;
        reason: string;
        tracks: ChatTrack[];
      }
    };
  }

  const jsonCandidate = extractJsonObject(rawContent);

  if (!jsonCandidate) {
    return {
      content: rawContent,
      plan: null
    };
  }

  let decoded: unknown;

  try {
    decoded = JSON.parse(jsonCandidate);
  } catch {
    return {
      content: rawContent,
      plan: null
    };
  }

  const parsed = structuredReplySchema.safeParse(decoded);

  if (!parsed.success) {
    return {
      content: rawContent,
      plan: null
    };
  }

  return {
    content: parsed.data.reply,
    plan: parsed.data.plan || null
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
  const system = systemPrompts[request.language];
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
      provider: config.provider,
      model: config.model
    };
  }

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: `${systemPrompts[request.language]}${buildLibraryPrompt(request)}`
    },
    ...request.messages
  ];

  const rawContent = await callOpenAiCompatible(config.provider, config, messages);
  const normalized = normalizeStructuredReply(rawContent, request);

  return {
    content: normalized.content,
    plan: normalized.plan,
    provider: config.provider,
    model: config.model
  };
};
