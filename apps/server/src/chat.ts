import { z } from "zod";
import { getResolvedLlmConfig, type LlmProvider } from "./llm-config";

const chatMessageSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().min(1)
});

export const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1),
  language: z.enum(["zh", "en"]).default("zh")
});

type ChatMessage = z.infer<typeof chatMessageSchema>;
type ChatRequest = z.infer<typeof chatRequestSchema>;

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
    const content = await callAnthropic(config, request);

    return {
      content,
      provider: config.provider,
      model: config.model
    };
  }

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: systemPrompts[request.language]
    },
    ...request.messages
  ];

  const content = await callOpenAiCompatible(config.provider, config, messages);

  return {
    content,
    provider: config.provider,
    model: config.model
  };
};
