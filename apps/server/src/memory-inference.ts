import { z } from "zod";
import { getResolvedLlmConfig, type LlmProvider } from "./llm-config";
import { getMemoryProfilePrompt } from "./prompts/memory-profile";

const memoryProfileSchema = z.object({
  summary: z.string().default(""),
  profile: z
    .object({
      favoriteArtists: z.array(z.string()).default([]),
      favoriteGenres: z.array(z.string()).default([]),
      favoriteScenarios: z.array(z.string()).default([]),
      dislikes: z.array(z.string()).default([]),
      responseTone: z.string().default("")
    })
    .default({
      favoriteArtists: [],
      favoriteGenres: [],
      favoriteScenarios: [],
      dislikes: [],
      responseTone: ""
    })
});

const createUrl = (baseUrl: string, path: string) => `${baseUrl.replace(/\/$/, "")}${path}`;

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
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    return "";
  }

  return trimmed.slice(start, end + 1);
};

const dedupe = (items: string[]) =>
  Array.from(new Set(items.map((item) => item.trim()).filter(Boolean))).slice(0, 6);

const normalizeMemoryResult = (raw: string) => {
  const candidate = extractJsonObject(raw);

  if (!candidate) {
    return null;
  }

  try {
    const parsed = memoryProfileSchema.parse(JSON.parse(candidate));

    return {
      summary: parsed.summary.trim(),
      profile: {
        favoriteArtists: dedupe(parsed.profile.favoriteArtists),
        favoriteGenres: dedupe(parsed.profile.favoriteGenres),
        favoriteScenarios: dedupe(parsed.profile.favoriteScenarios),
        dislikes: dedupe(parsed.profile.dislikes),
        responseTone: parsed.profile.responseTone.trim()
      }
    };
  } catch {
    return null;
  }
};

const callOpenAiCompatible = async (
  provider: LlmProvider,
  config: ReturnType<typeof getResolvedLlmConfig>,
  messages: Array<{ role: "system" | "user"; content: string }>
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
      temperature: provider === "deepseek" ? undefined : 0.2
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
  messages: Array<{ role: "user"; content: string }>,
  system: string
) => {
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
      max_tokens: 500,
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

  return (
    data?.content
      ?.filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text)
      .join("")
      .trim() || ""
  );
};

export const inferMemoryProfile = async (input: {
  language: "zh" | "en";
  existingSummary?: string;
  existingProfile?: {
    favoriteArtists?: string[];
    favoriteGenres?: string[];
    favoriteScenarios?: string[];
    dislikes?: string[];
    responseTone?: string;
  };
  userMessage: string;
  assistantReply: string;
}) => {
  const config = getResolvedLlmConfig();

  if (!config.hasApiKey || !config.apiKey || !config.baseUrl) {
    return null;
  }

  const system = getMemoryProfilePrompt(input.language);
  const userContent =
    input.language === "zh"
      ? `已有记忆摘要：
${input.existingSummary || "暂无"}

已有结构化偏好：
${JSON.stringify(
  {
    favoriteArtists: input.existingProfile?.favoriteArtists || [],
    favoriteGenres: input.existingProfile?.favoriteGenres || [],
    favoriteScenarios: input.existingProfile?.favoriteScenarios || [],
    dislikes: input.existingProfile?.dislikes || [],
    responseTone: input.existingProfile?.responseTone || ""
  },
  null,
  2
)}

最新用户消息：
${input.userMessage}

本轮 AI 回复：
${input.assistantReply}`
      : `Existing memory summary:
${input.existingSummary || "none"}

Existing structured preferences:
${JSON.stringify(
  {
    favoriteArtists: input.existingProfile?.favoriteArtists || [],
    favoriteGenres: input.existingProfile?.favoriteGenres || [],
    favoriteScenarios: input.existingProfile?.favoriteScenarios || [],
    dislikes: input.existingProfile?.dislikes || [],
    responseTone: input.existingProfile?.responseTone || ""
  },
  null,
  2
)}

Latest user message:
${input.userMessage}

Assistant reply:
${input.assistantReply}`;

  const raw =
    config.provider === "anthropic"
      ? await callAnthropic(config, [{ role: "user", content: userContent }], system)
      : await callOpenAiCompatible(config.provider, config, [
          { role: "system", content: system },
          { role: "user", content: userContent }
        ]);

  return normalizeMemoryResult(raw);
};
