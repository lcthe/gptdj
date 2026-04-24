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
  time: string;
  avatar: string;
};

type ChatApiResponse = {
  ok: boolean;
  message?: {
    role: "assistant";
    content: string;
  };
  error?: string;
};

type QueueItem = {
  title: string;
  artist: string;
  duration: string;
  state: string;
};

type SideItem = {
  title: string;
  desc: string;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

const copy = {
  en: {
    online: "Online",
    dark: "Night",
    light: "Day",
    title: "GPTDJ",
    subtitle: "Player on top, chat below, and supporting tools on the right.",
    nowPlaying: "Now Playing",
    queue: "Up Next",
    inputPlaceholder: "Tell the DJ what you want to hear...",
    assistantMeta: "AI DJ",
    userMeta: "Listener",
    sending: "Claudio is preparing the next response...",
    chatError: "Chat request failed. Please check the provider config.",
    onAir: "LIVE",
    chatTitle: "Chat Room",
    chatHint: "AI replies on the left, listener messages on the right.",
    sendLabel: "Send",
    sidebarTitle: "Other",
    sidebarHot: "Hot Picks",
    sidebarScene: "Scenes",
    sidebarTools: "Quick Actions",
    queueLabel: "Playlist",
    queueStateLive: "Playing",
    queueStateQueued: "Queued",
    tools: ["Open Radio", "Save Plan", "Share Queue"]
  },
  zh: {
    online: "在线",
    dark: "夜晚",
    light: "白天",
    title: "GPTDJ",
    subtitle: "上面是播放器，下面是聊天，右边放其他内容。",
    nowPlaying: "当前播放",
    queue: "下一首",
    inputPlaceholder: "告诉 DJ 你想听什么...",
    assistantMeta: "AI DJ",
    userMeta: "听众",
    sending: "Claudio 正在准备下一条回复...",
    chatError: "聊天请求失败，请检查模型配置。",
    onAir: "直播中",
    chatTitle: "聊天区",
    chatHint: "左边 AI 回复，右边用户提问，每条消息都带头像、名称和时间。",
    sendLabel: "发送",
    sidebarTitle: "其他",
    sidebarHot: "热门推荐",
    sidebarScene: "场景模式",
    sidebarTools: "快捷操作",
    queueLabel: "播放列表",
    queueStateLive: "播放中",
    queueStateQueued: "已入队",
    tools: ["打开电台", "保存计划", "分享队列"]
  }
} satisfies Record<Language, Record<string, string | string[]>>;

const queueData: Record<Language, QueueItem[]> = {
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

const sideData: Record<Language, { hot: SideItem[]; scene: SideItem[] }> = {
  en: {
    hot: [
      { title: "Low-Lyric Focus Mix", desc: "Calm build for reading and coding." },
      { title: "Midnight Console", desc: "A darker blend for deep night sessions." },
      { title: "Soft Pulse Morning", desc: "Gentle rhythm for waking up." }
    ],
    scene: [
      { title: "Study", desc: "Steady pacing with fewer vocals." },
      { title: "Work", desc: "Sharper rhythm for daytime focus." },
      { title: "Sleep", desc: "Slow transition and softer energy." }
    ]
  },
  zh: {
    hot: [
      { title: "低歌词专注流", desc: "适合阅读和编码，节奏平稳往上走。" },
      { title: "午夜控制台", desc: "更偏夜色氛围，适合深夜沉浸。" },
      { title: "晨光轻脉冲", desc: "醒脑但不吵，适合慢慢进入状态。" }
    ],
    scene: [
      { title: "学习", desc: "更稳的速度，更少的人声。" },
      { title: "工作", desc: "白天效率向，节奏更利落。" },
      { title: "睡前", desc: "更柔和的过渡和更低的能量。" }
    ]
  }
};

const initialChat = {
  en: [
    {
      id: "assistant-1",
      role: "assistant" as const,
      meta: "AI DJ",
      body: "I can keep the room quiet and smooth. Tell me your mood and I will shape the next tracks around it.",
      time: "20:42",
      avatar: "AI"
    },
    {
      id: "user-1",
      role: "user" as const,
      meta: "Listener",
      body: "Keep it calm, low lyric density, and let the energy rise slowly.",
      time: "20:43",
      avatar: "ME"
    }
  ],
  zh: [
    {
      id: "assistant-1",
      role: "assistant" as const,
      meta: "AI DJ",
      body: "我可以帮你把节奏放轻一点。你告诉我情绪和场景，我来安排接下来的歌。",
      time: "20:42",
      avatar: "AI"
    },
    {
      id: "user-1",
      role: "user" as const,
      meta: "听众",
      body: "保持安静一点，少一点歌词，能量慢慢往上走。",
      time: "20:43",
      avatar: "我"
    }
  ]
};

const storageKeys = {
  language: "gptdj.language",
  theme: "gptdj.theme"
};

const getCurrentTime = () =>
  new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());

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
    meta: role === "assistant" ? String(text.assistantMeta) : String(text.userMeta),
    body,
    time: getCurrentTime(),
    avatar: role === "assistant" ? "AI" : language === "zh" ? "我" : "ME"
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
  const sidePanels = sideData[language];
  const toolItems = text.tools as string[];
  const sendingMessage = useMemo(
    () => createUiMessage("assistant", language, String(text.sending), "sending"),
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
        throw new Error(data.error || String(text.chatError));
      }

      setChatMessages((current) => [
        ...current,
        createUiMessage("assistant", language, data.message!.content, `assistant-${Date.now()}`)
      ]);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : String(text.chatError));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="theme-app relative min-h-screen overflow-hidden">
      <div className="theme-atmosphere pointer-events-none absolute inset-0" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1320px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <section className="radio-shell flex min-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-[32px] border shadow-[0_20px_80px_rgba(0,0,0,0.18)]">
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

          <div className="gptdj-grid flex-1">
            <div className="gptdj-main-column">
              <section className="theme-divider player-zone px-4 py-5 sm:px-6 lg:px-8">
                <div className="gptdj-player-card">
                  <div className="gptdj-player-main">
                    <div className="music-cover theme-player-cover gptdj-cover-tile flex items-center justify-center rounded-[28px] border">
                      <div className="theme-brand-ring flex h-16 w-16 items-center justify-center rounded-full border bg-glow/10 font-mono text-glow">
                        IF
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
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

                      <div className="gptdj-player-controls">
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
                    </div>
                  </div>

                  <aside className="gptdj-playlist-panel">
                    <div className="flex items-center justify-between gap-3">
                      <p className="theme-text-subtle text-[11px] uppercase tracking-[0.28em]">
                        {text.queueLabel}
                      </p>
                    </div>
                    <div className="queue-list">
                      {queue.map((item, index) => (
                        <div key={`${item.title}-${index}`} className={`queue-item ${index === 0 ? "queue-item-active" : ""}`}>
                          <div className="gptdj-queue-index">{String(index + 1).padStart(2, "0")}</div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{item.title}</p>
                            <p className="theme-text-secondary truncate text-xs">{item.artist}</p>
                          </div>
                          <div className="text-right">
                            <span className="block theme-text-muted text-xs">{item.duration}</span>
                            <span className="gptdj-queue-state">{item.state}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </aside>
                </div>
              </section>

              <section className="chat-zone flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
                <div className="gptdj-chat-panel flex min-h-0 flex-1 flex-col">
                  <div className="gptdj-chat-head">
                    <div>
                      <h3 className="text-xl font-semibold">{text.chatTitle}</h3>
                      <p className="theme-text-subtle mt-1 text-sm">{text.chatHint}</p>
                    </div>
                  </div>

                  <div className="gptdj-chat-stage">
                    {chatMessages.map((item) => (
                      <article key={item.id} className={`gptdj-chat-row ${item.role === "user" ? "gptdj-chat-row-user" : ""}`}>
                        <div className={`gptdj-chat-avatar ${item.role === "user" ? "gptdj-chat-avatar-user" : ""}`}>
                          {item.avatar}
                        </div>
                        <div className="gptdj-chat-bubble-wrap">
                          <div className={`gptdj-chat-meta ${item.role === "user" ? "gptdj-chat-meta-user" : ""}`}>
                            <span className="gptdj-chat-name">{item.meta}</span>
                            <span className="gptdj-chat-time">{item.time}</span>
                          </div>
                          <div
                            className={`gptdj-chat-bubble ${
                              item.role === "assistant" ? "gptdj-chat-bubble-assistant" : "gptdj-chat-bubble-user"
                            }`}
                          >
                            {item.body}
                          </div>
                        </div>
                      </article>
                    ))}

                    {isSending ? (
                      <article className="gptdj-chat-row">
                        <div className="gptdj-chat-avatar">{sendingMessage.avatar}</div>
                        <div className="gptdj-chat-bubble-wrap">
                          <div className="gptdj-chat-meta">
                            <span className="gptdj-chat-name">{sendingMessage.meta}</span>
                            <span className="gptdj-chat-time">{sendingMessage.time}</span>
                          </div>
                          <div className="gptdj-chat-bubble gptdj-chat-bubble-assistant">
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

                  <form className="gptdj-chat-composer" onSubmit={submitChat}>
                    <textarea
                      className="radio-input gptdj-chat-input"
                      onChange={(event) => setChatInput(event.target.value)}
                      placeholder={String(text.inputPlaceholder)}
                      rows={3}
                      value={chatInput}
                    />
                    <button className="gptdj-send-btn" disabled={isSending} type="submit">
                      {text.sendLabel}
                    </button>
                  </form>
                </div>
              </section>
            </div>

            <aside className="gptdj-sidebar theme-divider">
              <div className="gptdj-side-section">
                <p className="gptdj-side-eyebrow">{text.sidebarTitle}</p>
                <h3 className="text-2xl font-semibold">{text.sidebarHot}</h3>
                <div className="gptdj-side-list">
                  {sidePanels.hot.map((item, index) => (
                    <article key={item.title} className="gptdj-side-card">
                      <div className="gptdj-side-rank">{String(index + 1).padStart(2, "0")}</div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.title}</p>
                        <p className="theme-text-secondary mt-1 text-xs leading-6">{item.desc}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              <div className="gptdj-side-section">
                <h4 className="gptdj-side-title">{text.sidebarScene}</h4>
                <div className="gptdj-scene-list">
                  {sidePanels.scene.map((item) => (
                    <article key={item.title} className="gptdj-scene-card">
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="theme-text-secondary mt-1 text-xs leading-6">{item.desc}</p>
                    </article>
                  ))}
                </div>
              </div>

              <div className="gptdj-side-section">
                <h4 className="gptdj-side-title">{text.sidebarTools}</h4>
                <div className="gptdj-tool-list">
                  {toolItems.map((item) => (
                    <button key={item} className="gptdj-tool-btn" type="button">
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
