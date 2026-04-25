import type { Language } from "../types/app";
import type { ChatApiResponse, ChatRole, ChatSuggestionTrack, ChatUiMessage } from "../types/chat";

export const getCurrentTime = () =>
  new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());

export const sanitizeAssistantReply = (reply: string) => {
  const trimmed = reply.trim();

  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    return reply;
  }

  try {
    const decoded = JSON.parse(trimmed) as { reply?: unknown };

    if (typeof decoded.reply === "string" && decoded.reply.trim()) {
      return decoded.reply.trim();
    }
  } catch {
    return reply;
  }

  return reply
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[\-\*\u2022]\s+/gm, "")
    .trim();
};

const sentenceSplitPattern = /(?<=[。！？])\s+|(?<=[.?!])\s+(?=[A-Z0-9])/;

export const splitMessageIntoParagraphs = (body: string) => {
  const normalized = body.replace(/\r\n/g, "\n").trim();

  if (!normalized) {
    return [];
  }

  const explicitParagraphs = normalized
    .split(/\n{2,}/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (explicitParagraphs.length > 1) {
    return explicitParagraphs;
  }

  const lines = normalized
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);

  if (lines.length > 1) {
    return lines;
  }

  const sentences = normalized
    .split(sentenceSplitPattern)
    .map((item) => item.trim())
    .filter(Boolean);

  if (sentences.length >= 4) {
    const paragraphs: string[] = [];

    for (let index = 0; index < sentences.length; index += 2) {
      paragraphs.push(sentences.slice(index, index + 2).join(" "));
    }

    return paragraphs;
  }

  return [normalized];
};

export const composeAssistantReply = (
  language: Language,
  reply: string,
  plan?: ChatApiResponse["plan"] | null
) => {
  const safeReply = sanitizeAssistantReply(reply);

  if (!plan?.reason) {
    return safeReply;
  }

  const reasonLabel = language === "zh" ? "这么排的原因" : "Why this plan works";
  const actionLabel =
    plan.mode === "append_queue"
      ? language === "zh"
        ? "加入当前播放列表"
        : "Append to queue"
      : plan.mode === "keep_queue"
        ? language === "zh"
          ? "保留当前播放列表"
          : "Keep current queue"
        : language === "zh"
          ? "替换当前播放列表"
          : "Replace current queue";

  return `${safeReply}\n\n${plan.title} · ${actionLabel}\n${reasonLabel}：${plan.reason}`;
};

export const createUiMessage = ({
  assistantAvatar = "GJ",
  assistantMeta,
  avatarImageUrl,
  body,
  id,
  language,
  role,
  suggestions,
  time = getCurrentTime(),
  userMeta,
  zhUserAvatar = "我"
}: {
  assistantAvatar?: string;
  assistantMeta: string;
  avatarImageUrl?: string;
  body: string;
  id: string;
  language: Language;
  role: ChatRole;
  suggestions?: ChatSuggestionTrack[];
  time?: string;
  userMeta: string;
  zhUserAvatar?: string;
}): ChatUiMessage => {
  return {
    id,
    role,
    meta: role === "assistant" ? assistantMeta : userMeta,
    body,
    time,
    avatar: role === "assistant" ? assistantAvatar : language === "zh" ? zhUserAvatar : "ME",
    avatarImageUrl: role === "user" ? avatarImageUrl : undefined,
    suggestions: role === "assistant" ? suggestions : undefined
  };
};
