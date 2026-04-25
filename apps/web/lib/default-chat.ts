import defaultChatEn from "../content/default-chat.en.json";
import defaultChatZh from "../content/default-chat.zh.json";
import type { Language } from "../types/app";
import type { ChatUiMessage } from "../types/chat";

export const initialChat: Record<Language, ChatUiMessage[]> = {
  en: defaultChatEn as ChatUiMessage[],
  zh: defaultChatZh as ChatUiMessage[]
};
