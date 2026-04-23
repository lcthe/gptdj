"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Language = "zh" | "en";
type ThemeMode = "night" | "day";
type ChatRole = "user" | "assistant";

type ChatUiMessage = {
  id: string;
  role: ChatRole;
  meta: string;
  body: string;
};

type ChatApiResponse = {
  ok: boolean;
  message?: {
    role: "assistant";
    content: string;
  };
  error?: string;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

const copy = {
  en: {
    online: "Online",
    dark: "Night",
    light: "Day",
    title: "GPTDJ",
    subtitle: "Talk to the DJ while the player keeps the room moving.",
    nowPlaying: "Now Playing",
    queue: "Up Next",
    inputPlaceholder: "Tell the DJ what you want to hear...",
    assistantMeta: "AI DJ",
    userMeta: "Listener",
    sending: "Claudio is preparing the next response...",
    chatError: "Chat request failed. Please check the provider config.",
    onAir: "LIVE",
    chatTitle: "Chat Room",
    chatHint: "WeChat-style conversation, simple and focused.",
    micLabel: "Voice",
    sendLabel: "Send"
  },
  zh: {
    online: "在线",
    dark: "夜晚",
    light: "白天",
    title: "GPTDJ",
    subtitle: "上面听歌，下面直接和 DJ 聊天。",
    nowPlaying: "当前播放",
    queue: "下一首",
    inputPlaceholder: "告诉 DJ 你想听什么...",
    assistantMeta: "AI DJ",
    userMeta: "听众",
    sending: "Claudio 正在准备下一条回复...",
    chatError: "聊天请求失败，请检查模型配置。",
    onAir: "直播中",
    chatTitle: "聊天区",
    chatHint: "简洁一点，只保留聊天和播放器。",
    micLabel: "语音",
    sendLabel: "发送"
  }
} satisfies Record<Language, Record<string, string>>;

const queueData = {
  en: [
    { title: "If", artist: "Bread", duration: "04:18", state: "Playing" },
    { title: "Quiet Loops for Reading", artist: "GPTDJ", duration: "06:42", state: "Queued" },
    { title: "Night Shift Soft Beats", artist: "GPTDJ", duration: "05:31", state: "Queued" }
  ],
  zh: [
    { title: "If", artist: "Bread", duration: "04:18", state: "播放中" },
    { title: "静读循环", artist: "GPTDJ", duration: "06:42", state: "已入队" },
    { title: "夜班柔拍", artist: "GPTDJ", duration: "05:31", state: "已入队" }
  ]
};

const initialChat = {
  en: [
    {
      id: "assistant-1",
      role: "assistant" as const,
      meta: "AI DJ",
      body:
        "I can keep the room quiet and smooth. Tell me your mood and I will shape the next tracks around it."
    },
    {
      id: "user-1",
      role: "user" as const,
      meta: "Listener",
      body: "Keep it calm, low lyric density, and let the energy rise slowly."
    }
  ],
  zh: [
    {
      id: "assistant-1",
      role: "assistant" as const,
      meta: "AI DJ",
      body: "我可以帮你把节奏放轻一点。你告诉我情绪和场景，我来安排接下来的歌。"
    },
    {
      id: "user-1",
      role: "user" as const,
      meta: "听众",
      body: "保持安静一点，少一点歌词，能量慢慢往上走。"
    }
  ]
};

const storageKeys = {
  language: "gptdj.language",
  theme: "gptdj.theme"
};

const createUiMessage = (
  role: ChatRole,
  language: Language,
  body: string,
  id: string
): ChatUiMessage => {
  const text = copy[language];

  return {
    id,
    role,
    meta: role === "assistant" ? text.assistantMeta : text.userMeta,
    body
  };
};

export default function HomePage() {
  const [language, setLanguage] = useState<Language>("zh");
  const [theme, setTheme] = useState<ThemeMode>("night");
  const [chatMessages, setChatMessages] = useState<ChatUiMessage[]>(initialChat.zh);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem(storageKeys.language) as Language | null;
    const savedTheme = window.localStorage.getItem(storageKeys.theme) as ThemeMode | null;

    if (savedLanguage === "zh" || savedLanguage === "en") {
      setLanguage(savedLanguage);
      setChatMessages(initialChat[savedLanguage]);
    }

    if (savedTheme === "night" || savedTheme === "day") {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language;
    window.localStorage.setItem(storageKeys.language, language);
    window.localStorage.setItem(storageKeys.theme, theme);

    if (!chatStarted) {
      setChatMessages(initialChat[language]);
    }
  }, [chatStarted, language, theme]);

  const text = copy[language];
  const queue = queueData[language];
  const sendingMessage = useMemo(
    () => createUiMessage("assistant", language, text.sending, "sending"),
    [language, text.sending]
  );

  const submitChat = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedInput = chatInput.trim();

    if (!trimmedInput || isSending) {
      return;
    }

    const nextUserMessage = createUiMessage("user", language, trimmedInput, `user-${Date.now()}`);
    const nextMessages = [...chatMessages, nextUserMessage];

    setChatStarted(true);
    setChatMessages(nextMessages);
    setChatInput("");
    setChatError("");
    setIsSending(true);

    try {
      const response = await fetch(`${apiBaseUrl}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          language,
          messages: nextMessages.map((item) => ({
            role: item.role,
            content: item.body
          }))
        })
      });

      const data = (await response.json()) as ChatApiResponse;

      if (!response.ok || !data.ok || !data.message?.content) {
        throw new Error(data.error || text.chatError);
      }

      setChatMessages((current) => [
        ...current,
        createUiMessage("assistant", language, data.message!.content, `assistant-${Date.now()}`)
      ]);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : text.chatError);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="theme-app relative min-h-screen overflow-hidden">
      <div className="theme-atmosphere pointer-events-none absolute inset-0" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1180px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <section className="radio-shell home-shell flex min-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-[32px] border shadow-[0_20px_80px_rgba(0,0,0,0.18)]">
          <header className="theme-divider px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="theme-brand-ring flex h-12 w-12 items-center justify-center rounded-full border shadow-[0_0_20px_rgba(111,255,199,0.18)]">
                  <span className="font-mono text-sm text-glow">GJ</span>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="font-display text-3xl tracking-[0.12em] sm:text-4xl">{text.title}</h1>
                    <span className="theme-chip rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.35em]">
                      {text.online}
                    </span>
                  </div>
                  <p className="theme-text-subtle mt-1 text-sm">{text.subtitle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="theme-switch flex items-center gap-2 rounded-full border px-2 py-2">
                  <button
                    className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${language === "zh" ? "theme-toggle-btn-active" : ""}`}
                    onClick={() => setLanguage("zh")}
                    type="button"
                  >
                    中
                  </button>
                  <button
                    className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${language === "en" ? "theme-toggle-btn-active" : ""}`}
                    onClick={() => setLanguage("en")}
                    type="button"
                  >
                    EN
                  </button>
                </div>

                <div className="theme-switch flex items-center gap-2 rounded-full border px-2 py-2">
                  <button
                    className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${theme === "night" ? "theme-toggle-btn-active" : ""}`}
                    onClick={() => setTheme("night")}
                    type="button"
                  >
                    {text.dark}
                  </button>
                  <button
                    className={`theme-toggle-btn rounded-full px-4 py-2 text-xs uppercase tracking-[0.18em] ${theme === "day" ? "theme-toggle-btn-active" : ""}`}
                    onClick={() => setTheme("day")}
                    type="button"
                  >
                    {text.light}
                  </button>
                </div>
              </div>
            </div>
          </header>

          <div className="home-layout flex flex-1 flex-col">
            <section className="theme-divider player-zone px-4 py-5 sm:px-6 lg:px-8">
              <div className="player-card">
                <div className="player-main">
                  <div className="music-cover theme-player-cover flex items-center justify-center rounded-[24px] border">
                    <div className="theme-brand-ring flex h-16 w-16 items-center justify-center rounded-full border bg-glow/10 font-mono text-glow">
                      IF
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="theme-text-subtle text-[11px] uppercase tracking-[0.32em]">
                          {text.nowPlaying}
                        </p>
                        <h2 className="truncate text-3xl font-semibold">If</h2>
                        <p className="theme-text-secondary truncate text-sm">Bread</p>
                      </div>
                      <span className="theme-live-indicator">{text.onAir}</span>
                    </div>

                    <div className="player-progress">
                      <div className="theme-text-subtle flex items-center justify-between text-[11px] uppercase tracking-[0.25em]">
                        <span>01:20</span>
                        <span>03:14</span>
                      </div>
                      <div className="theme-progress-track mt-2 h-2 rounded-full">
                        <div className="h-2 w-[44%] rounded-full bg-white shadow-[0_0_14px_rgba(255,255,255,0.35)]" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="player-side">
                  <div className="player-controls">
                    <button className="control-btn" type="button" aria-label="Previous">
                      <span className="player-icon player-icon-prev" />
                    </button>
                    <button className="control-btn control-btn-primary" type="button" aria-label="Play">
                      <span className="player-icon player-icon-play" />
                    </button>
                    <button className="control-btn" type="button" aria-label="Next">
                      <span className="player-icon player-icon-next" />
                    </button>
                  </div>

                  <div className="queue-strip">
                    <p className="theme-text-subtle text-[11px] uppercase tracking-[0.28em]">
                      {text.queue}
                    </p>
                    <div className="queue-list">
                      {queue.map((item, index) => (
                        <div
                          key={`${item.title}-${index}`}
                          className={`queue-item ${index === 0 ? "queue-item-active" : ""}`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium">{item.title}</p>
                            <p className="theme-text-secondary truncate text-xs">{item.artist}</p>
                          </div>
                          <span className="theme-text-muted text-xs">{item.duration}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="chat-zone flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
              <div className="chat-panel flex min-h-0 flex-1 flex-col">
                <div className="chat-panel-head">
                  <div>
                    <h3 className="text-xl font-semibold">{text.chatTitle}</h3>
                    <p className="theme-text-subtle mt-1 text-sm">{text.chatHint}</p>
                  </div>
                </div>

                <div className="theme-chat-stage">
                  {chatMessages.map((item) => (
                    <article
                      key={item.id}
                      className={`theme-chat-row ${item.role === "user" ? "theme-chat-row-user" : ""}`}
                    >
                      <div className={`theme-chat-avatar ${item.role === "user" ? "theme-chat-avatar-user" : ""}`}>
                        {item.role === "assistant" ? "C" : "我"}
                      </div>
                      <div className="chat-bubble-wrap">
                        <p className="theme-text-subtle mb-2 text-[11px] uppercase tracking-[0.24em]">
                          {item.meta}
                        </p>
                        <div
                          className={`theme-chat-bubble ${
                            item.role === "assistant"
                              ? "theme-chat-bubble-assistant"
                              : "theme-chat-bubble-user"
                          }`}
                        >
                          {item.body}
                        </div>
                      </div>
                    </article>
                  ))}

                  {isSending ? (
                    <article className="theme-chat-row">
                      <div className="theme-chat-avatar">C</div>
                      <div className="chat-bubble-wrap">
                        <p className="theme-text-subtle mb-2 text-[11px] uppercase tracking-[0.24em]">
                          {text.assistantMeta}
                        </p>
                        <div className="theme-chat-bubble theme-chat-bubble-assistant">
                          {sendingMessage.body}
                        </div>
                      </div>
                    </article>
                  ) : null}

                  {chatError ? (
                    <article className="chat-error-card">
                      <p className="text-sm leading-7 text-[#ffd7d3]">{chatError}</p>
                    </article>
                  ) : null}
                </div>

                <form className="theme-chat-composer" onSubmit={submitChat}>
                  <button className="theme-icon-btn" type="button" aria-label={text.micLabel}>
                    <span className="theme-mic-icon" />
                  </button>
                  <input
                    className="radio-input flex-1"
                    onChange={(event) => setChatInput(event.target.value)}
                    placeholder={text.inputPlaceholder}
                    value={chatInput}
                  />
                  <button className="theme-send-btn" disabled={isSending} type="submit" aria-label={text.sendLabel}>
                    <span className="theme-send-arrow" />
                  </button>
                </form>
              </div>
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}
