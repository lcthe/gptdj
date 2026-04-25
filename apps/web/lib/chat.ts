import type { Language } from "../types/app";
import type { ChatApiResponse, ChatRole, ChatUiMessage } from "../types/chat";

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

  return reply;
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

  const reasonLabel = language === "zh" ? "鎺掓瓕鍘熷洜" : "Why this plan";
  const actionLabel =
    plan.mode === "append_queue"
      ? language === "zh"
        ? "杩藉姞鍒伴槦鍒?"
        : "Append to queue"
      : plan.mode === "keep_queue"
        ? language === "zh"
          ? "淇濈暀褰撳墠闃熷垪"
          : "Keep current queue"
        : language === "zh"
          ? "鏇挎崲褰撳墠闃熷垪"
          : "Replace current queue";

  return `${safeReply}\n\n${plan.title} 路 ${actionLabel}\n${reasonLabel}锛?{plan.reason}`;
};

export const createUiMessage = ({
  assistantMeta,
  body,
  id,
  language,
  role,
  time = getCurrentTime(),
  userMeta,
  zhUserAvatar = "鎴?"
}: {
  assistantMeta: string;
  body: string;
  id: string;
  language: Language;
  role: ChatRole;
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
    avatar: role === "assistant" ? "AI" : language === "zh" ? zhUserAvatar : "ME"
  };
};
