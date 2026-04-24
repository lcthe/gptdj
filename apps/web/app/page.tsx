"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";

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
  plan?: {
    mode: "keep_queue" | "append_queue" | "replace_queue";
    title: string;
    reason: string;
    tracks: Array<{
      sourcePlaylistId?: string;
      sourceTrackId: string;
      title: string;
      artist: string;
      album: string;
      durationMs: number;
      positionIndex?: number;
    }>;
  } | null;
  error?: string;
};

type QueueItem = {
  id?: string;
  title: string;
  artist: string;
  duration: string;
  state: string;
  audioUrl: string;
};

type NeteaseQrStartResponse = {
  ok: boolean;
  key?: string;
  qrUrl?: string;
  qrImage?: string;
  error?: string;
};

type NeteaseQrCheckResponse = {
  ok: boolean;
  code?: number;
  message?: string;
  cookie?: string;
  authorized?: boolean;
  error?: string;
};

type NeteaseLoginStatusResponse = {
  ok: boolean;
  profile?: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  };
  error?: string;
};

type NeteasePlaylist = {
  id: number;
  name: string;
  coverUrl: string;
  trackCount: number;
  playCount: number;
  sourcePlaylistId?: string;
};

type PersistedPlaylistTrack = {
  id: number;
  sourceTrackId: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  durationMs: number;
  playableStatus: string;
  positionIndex: number;
};

type PersistedPlaylistTracksResponse = {
  ok: boolean;
  playlist?: {
    id: number;
    sourcePlaylistId: string;
    title: string;
    sourceUserId: string;
  };
  tracks?: PersistedPlaylistTrack[];
  error?: string;
};

type NeteasePlaylistsResponse = {
  ok: boolean;
  sessionId?: string;
  profile?: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  };
  playlists?: NeteasePlaylist[];
  syncJob?: {
    id: string;
    status: "queued" | "running" | "saving" | "completed" | "failed";
    phase: "fetching" | "saving" | "completed" | "failed";
    totalPlaylists: number;
    processedPlaylists: number;
    warningCount: number;
    warnings: Array<{
      playlistId: number;
      playlistName: string;
      error: string;
    }>;
    persisted?: {
      sourceAccountId: number;
      playlistCount: number;
      trackCount: number;
    };
    error?: string;
  } | null;
  error?: string;
};

type NeteaseSyncStartResponse = {
  ok: boolean;
  selectedPlaylistCount?: number;
  syncJob?: NeteasePlaylistsResponse["syncJob"];
  error?: string;
};

type NeteaseSyncJobResponse = {
  ok: boolean;
  job?: {
    id: string;
    status: "queued" | "running" | "saving" | "completed" | "failed";
    phase: "fetching" | "saving" | "completed" | "failed";
    totalPlaylists: number;
    processedPlaylists: number;
    warningCount: number;
    warnings: Array<{
      playlistId: number;
      playlistName: string;
      error: string;
    }>;
    persisted?: {
      sourceAccountId: number;
      playlistCount: number;
      trackCount: number;
    };
    error?: string;
  };
  error?: string;
};

type NeteaseSyncWarning = {
  playlistId: number;
  playlistName: string;
  error: string;
};

type NeteaseSessionRestoreResponse = {
  ok: boolean;
  sessionId?: string;
  profile?: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  };
  playlists?: NeteasePlaylist[];
  persisted?: {
    playlistCount: number;
    trackCount: number;
  };
  syncJob?: NeteasePlaylistsResponse["syncJob"] | null;
  error?: string;
};

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";
const neteaseSessionCookieName = "gptdj_netease_session";
const audioProxyPath = "/api/audio";

const copy = {
  en: {
    online: "Online",
    dark: "Night",
    light: "Day",
    title: "GPTDJ",
    subtitle: "Player on top, chat below, and supporting tools on the right.",
    nowPlaying: "Now Playing",
    queue: "Up Next",
    inputPlaceholder: "Say something to the GJ...",
    assistantMeta: "AI DJ",
    userMeta: "Listener",
    sending: "Claudio is preparing the next response...",
    chatError: "Chat request failed. Please check the provider config.",
    onAir: "LIVE",
    chatTitle: "Chat Room",
    chatHint: "AI replies on the left, listener messages on the right.",
    sendLabel: "Send",
    voicePlay: "Play",
    voiceStop: "Stop",
    voiceAuto: "Auto Voice",
    sidebarTitle: "Other",
    neteaseTitle: "NetEase Cloud Music",
    neteaseHint: "Scan to connect your account and load your own playlists.",
    neteaseConnect: "QR Login",
    neteaseCookieLogin: "Cookie Login",
    neteaseRefresh: "Refresh QR",
    neteaseQrGenerating: "Generating QR code...",
    neteaseWaiting: "Waiting for scan...",
    neteaseAuthorized: "Authorized, syncing playlists...",
    neteaseConnected: "Connected",
    neteasePlaylists: "My Playlists",
    neteaseTracks: "Playlist Tracks",
    neteaseSelectPlaylist: "Select a playlist to inspect synced tracks.",
    neteaseEmpty: "No playlists loaded yet.",
    neteaseConnectError: "Connection failed. Please try again.",
    neteaseSyncError: "Playlist sync is temporarily unavailable. Please try again shortly.",
    neteaseTracksError: "Track list is temporarily unavailable. Please retry.",
    neteasePartialSync: "Some playlists could not be synced yet.",
    neteaseSyncingProgress: "Syncing playlists",
    neteaseSavingLibrary: "Saving synced music library...",
    neteaseSyncFailed: "Playlist sync failed. Please try again.",
    neteaseTracksPending: "Playlist details are still syncing. Please wait a moment.",
    neteaseLogout: "Disconnect",
    neteaseImportSelect: "Choose Playlists",
    neteaseImportTitle: "Choose playlists to import",
    neteaseImportHint: "Import only what you need right now. You can always come back for more later.",
    neteaseImportConfirm: "Import Selected",
    neteaseImportCancel: "Cancel",
    neteaseImportAll: "Select All",
    neteaseImportClear: "Clear",
    neteaseImportEmpty: "Choose at least one playlist before importing.",
    neteaseImportReady: "Connected. Choose playlists to import.",
    neteaseLibrarySummary: "Library has",
    neteaseCookieTitle: "Paste login cookie",
    neteaseCookieHint: "Use a valid NetEase Cloud Music cookie from a browser where you are already logged in.",
    neteaseCookiePlaceholder: "MUSIC_U=...; __csrf=...;",
    neteaseCookieSubmit: "Use Cookie",
    neteaseCookieCancel: "Cancel",
    neteaseCookieInvalid: "Cookie login failed. Please check whether the cookie is complete and still valid.",
    sidebarHot: "Hot Picks",
    sidebarScene: "Scenes",
    sidebarTools: "Quick Actions",
    queueLabel: "Playlist",
    queueStateLive: "Playing",
    queueStateQueued: "Queued",
    queueStatePaused: "Paused",
    noData: "No data yet.",
    noPlayableAudio: "No playable audio available yet.",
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
    inputPlaceholder: "Say something to the GJ...",
    assistantMeta: "AI DJ",
    userMeta: "听众",
    sending: "Claudio 正在准备下一条回复...",
    chatError: "聊天请求失败，请检查模型配置。",
    onAir: "直播中",
    chatTitle: "聊天区",
    chatHint: "左边 AI 回复，右边用户提问，每条消息都带头像、名称和时间。",
    sendLabel: "发送",
    voicePlay: "播放",
    voiceStop: "停止",
    voiceAuto: "自动朗读",
    sidebarTitle: "其他",
    neteaseTitle: "网易云音乐",
    neteaseHint: "扫码连接你的账号，然后加载你自己的歌单。",
    neteaseConnect: "二维码登录",
    neteaseCookieLogin: "Cookie 登录",
    neteaseRefresh: "刷新二维码",
    neteaseQrGenerating: "生成二维码中...",
    neteaseWaiting: "等待扫码中...",
    neteaseAuthorized: "已授权，正在同步歌单...",
    neteaseConnected: "已连接",
    neteasePlaylists: "我的歌单",
    neteaseTracks: "歌单歌曲",
    neteaseSelectPlaylist: "点击一个歌单，查看已经同步进库的歌曲列表。",
    neteaseEmpty: "还没有加载到歌单。",
    neteaseConnectError: "连接失败，请稍后重试。",
    neteaseSyncError: "歌单同步暂时不可用，请稍后再试。",
    neteaseTracksError: "歌曲列表暂时不可用，请稍后重试。",
    neteasePartialSync: "部分歌单暂时未同步成功。",
    neteaseSyncingProgress: "正在同步歌单",
    neteaseSavingLibrary: "正在写入音乐库...",
    neteaseSyncFailed: "歌单同步失败，请稍后重试。",
    neteaseTracksPending: "歌单详情还在同步中，请稍等一下。",
    neteaseLogout: "退出登录",
    neteaseImportSelect: "选择导入歌单",
    neteaseImportTitle: "选择要导入的歌单",
    neteaseImportHint: "先导入你现在需要的歌单，之后还可以继续补导。",
    neteaseImportConfirm: "导入已选歌单",
    neteaseImportCancel: "取消",
    neteaseImportAll: "全选",
    neteaseImportClear: "清空",
    neteaseImportEmpty: "请至少选择一个歌单再导入。",
    neteaseImportReady: "已连接，请先选择要导入的歌单。",
    neteaseLibrarySummary: "库中已有",
    neteaseCookieTitle: "粘贴登录 Cookie",
    neteaseCookieHint: "把你已登录网易云音乐浏览器里的完整 Cookie 粘贴进来即可登录。",
    neteaseCookiePlaceholder: "MUSIC_U=...; __csrf=...;",
    neteaseCookieSubmit: "使用 Cookie 登录",
    neteaseCookieCancel: "取消",
    neteaseCookieInvalid: "Cookie 登录失败，请检查是否完整且仍然有效。",
    sidebarHot: "热门推荐",
    sidebarScene: "场景模式",
    sidebarTools: "快捷操作",
    queueLabel: "播放列表",
    queueStateLive: "播放中",
    queueStateQueued: "已入队",
    queueStatePaused: "已暂停",
    noData: "暂无数据",
    noPlayableAudio: "暂无可播放音频",
    tools: ["打开电台", "保存计划", "分享队列"]
  }
} satisfies Record<Language, Record<string, string | string[]>>;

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
  theme: "gptdj.theme",
  volume: "gptdj.volume",
  ttsAuto: "gptdj.tts.auto"
};

const getCurrentTime = () =>
  new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());

const getBrowserCookie = (name: string) => {
  if (typeof document === "undefined") {
    return "";
  }

  return document.cookie
    .split("; ")
    .find((entry) => entry.startsWith(`${name}=`))
    ?.split("=")[1] || "";
};

const setBrowserCookie = (name: string, value: string, maxAgeSeconds: number) => {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax`;
};

const clearBrowserCookie = (name: string) => {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
};

const getNeteaseSessionHeaders = (): Record<string, string> => {
  const sessionId = getBrowserCookie(neteaseSessionCookieName);

  if (!sessionId) {
    return {};
  }

  return {
    "x-gptdj-session-id": sessionId
  };
};

const formatPlaybackTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
};

const formatDurationMs = (durationMs: number) => {
  return formatPlaybackTime(Math.max(0, durationMs) / 1000);
};

const buildTrackAudioProxyUrl = (sourceTrackId: string) => {
  const sessionId = getBrowserCookie(neteaseSessionCookieName);

  if (!sessionId) {
    return "";
  }

  return `${audioProxyPath}?trackId=${encodeURIComponent(sourceTrackId)}&sessionId=${encodeURIComponent(sessionId)}`;
};

const mapPlannedTracksToQueue = (tracks: NonNullable<ChatApiResponse["plan"]>["tracks"], language: Language): QueueItem[] => {
  return tracks.map((track, index) => ({
    id: String(track.sourceTrackId),
    title: track.title,
    artist: track.artist || (language === "zh" ? "未知艺术家" : "Unknown artist"),
    duration: formatDurationMs(track.durationMs),
    state: index === 0 ? (language === "zh" ? "播放中" : "Playing") : language === "zh" ? "已入队" : "Queued",
    audioUrl: buildTrackAudioProxyUrl(String(track.sourceTrackId))
  }));
};

const composeAssistantReply = (
  language: Language,
  reply: string,
  plan?: ChatApiResponse["plan"] | null
) => {
  if (!plan?.reason) {
    return reply;
  }

  const reasonLabel = language === "zh" ? "排歌原因" : "Why this plan";
  const actionLabel =
    plan.mode === "append_queue"
      ? language === "zh"
        ? "追加到队列"
        : "Append to queue"
      : plan.mode === "keep_queue"
        ? language === "zh"
          ? "保留当前队列"
          : "Keep current queue"
        : language === "zh"
          ? "替换当前队列"
          : "Replace current queue";

  return `${reply}\n\n${plan.title} · ${actionLabel}\n${reasonLabel}：${plan.reason}`;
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
    meta: role === "assistant" ? String(text.assistantMeta) : String(text.userMeta),
    body,
    time: getCurrentTime(),
    avatar: role === "assistant" ? "AI" : language === "zh" ? "我" : "ME"
  };
};

const formatNeteaseUiError = (language: Language, scope: "connect" | "sync" | "tracks", raw?: string) => {
  const text = copy[language];

  if (scope === "sync" && raw?.includes("部分歌单同步失败")) {
    return raw;
  }

  if (scope === "connect") {
    return String(text.neteaseConnectError);
  }

  if (scope === "tracks") {
    if (raw === "Missing NetEase session" || raw === "Session not found" || raw === "Session mismatch") {
      return language === "zh" ? "网易云登录状态已失效，请重新登录。" : "Your NetEase session expired. Please sign in again.";
    }

    if (raw === "Playlist not found") {
      return language === "zh" ? "这个歌单在本地库里不存在，请重新同步。" : "This playlist is missing from the local library. Please sync again.";
    }

    if (raw === "Forbidden") {
      return language === "zh" ? "当前账号无权查看这个歌单的曲目。" : "Your current session cannot access this playlist.";
    }

    return String(text.neteaseTracksError);
  }

  return String(text.neteaseSyncError);
};

const getPlayerAudioUrl = (audioUrl: string) => {
  if (!audioUrl) {
    return "";
  }

  if (audioUrl.startsWith("/")) {
    return audioUrl;
  }

  return `${audioProxyPath}?url=${encodeURIComponent(audioUrl)}`;
};

const formatClockTime = (date: Date) => {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
};

const formatClockWeekday = (date: Date, language: Language) => {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-US", {
    weekday: "long"
  }).format(date);
};

const formatClockDate = (date: Date, language: Language) => {
  return new Intl.DateTimeFormat(language === "zh" ? "zh-CN" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
};

const hasPlayableAudio = (item?: QueueItem | null) => Boolean(item?.audioUrl);

const isNeteaseSessionError = (message?: string) =>
  message === "Missing NetEase session" || message === "Session not found" || message === "Session mismatch";

export default function HomePage() {
  const waveformRef = useRef<HTMLDivElement>(null);
  const chatStageRef = useRef<HTMLDivElement>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAudioUrlRef = useRef("");
  const waveIsReadyRef = useRef(false);
  const shouldAutoPlayRef = useRef(false);
  const queueLengthRef = useRef(0);
  const [language, setLanguage] = useState<Language>("zh");
  const [theme, setTheme] = useState<ThemeMode>("night");
  const [chatMessages, setChatMessages] = useState<ChatUiMessage[]>(initialChat.zh);
  const [chatInput, setChatInput] = useState("");
  const [chatError, setChatError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [chatStarted, setChatStarted] = useState(false);
  const [neteaseKey, setNeteaseKey] = useState("");
  const [neteaseQrImage, setNeteaseQrImage] = useState("");
  const [neteaseStatus, setNeteaseStatus] = useState("");
  const [neteaseError, setNeteaseError] = useState("");
  const [neteaseCookie, setNeteaseCookie] = useState("");
  const [neteaseLoading, setNeteaseLoading] = useState(false);
  const [neteaseProfile, setNeteaseProfile] = useState<{
    uid: number;
    nickname: string;
    avatarUrl: string;
  } | null>(null);
  const [neteasePlaylists, setNeteasePlaylists] = useState<NeteasePlaylist[]>([]);
  const [neteaseAvailablePlaylists, setNeteaseAvailablePlaylists] = useState<NeteasePlaylist[]>([]);
  const [neteaseImportSelection, setNeteaseImportSelection] = useState<number[]>([]);
  const [neteaseImportOpen, setNeteaseImportOpen] = useState(false);
  const [neteaseImportSubmitting, setNeteaseImportSubmitting] = useState(false);
  const [neteaseCookieLoginOpen, setNeteaseCookieLoginOpen] = useState(false);
  const [neteaseCookieInput, setNeteaseCookieInput] = useState("");
  const [neteaseCookieSubmitting, setNeteaseCookieSubmitting] = useState(false);
  const [neteaseSyncSummary, setNeteaseSyncSummary] = useState<{
    playlistCount: number;
    trackCount: number;
  } | null>(null);
  const [neteaseQrVisible, setNeteaseQrVisible] = useState(false);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState("");
  const [selectedPlaylistTitle, setSelectedPlaylistTitle] = useState("");
  const [selectedPlaylistTracks, setSelectedPlaylistTracks] = useState<PersistedPlaylistTrack[]>([]);
  const [playlistTracksLoading, setPlaylistTracksLoading] = useState(false);
  const [neteaseSyncJobId, setNeteaseSyncJobId] = useState("");
  const [neteaseSyncWarnings, setNeteaseSyncWarnings] = useState<NeteaseSyncWarning[]>([]);
  const [playerQueue, setPlayerQueue] = useState<QueueItem[]>([]);
  const [playerQueueSourcePlaylistId, setPlayerQueueSourcePlaylistId] = useState<string | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPlaybackTime, setCurrentPlaybackTime] = useState(0);
  const [trackDurationSeconds, setTrackDurationSeconds] = useState(0);
  const [playerError, setPlayerError] = useState("");
  const [volume, setVolume] = useState(0.72);
  const [clockNow, setClockNow] = useState(() => new Date());
  const [ttsAutoEnabled, setTtsAutoEnabled] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState("");

  useEffect(() => {
    const savedLanguage = window.localStorage.getItem(storageKeys.language) as Language | null;
    const savedTheme = window.localStorage.getItem(storageKeys.theme) as ThemeMode | null;
    const savedTtsAuto = window.localStorage.getItem(storageKeys.ttsAuto);

    if (savedLanguage === "zh" || savedLanguage === "en") {
      setLanguage(savedLanguage);
      setChatMessages(initialChat[savedLanguage]);
    }

    if (savedTheme === "night" || savedTheme === "day") {
      setTheme(savedTheme);
    }

    const savedVolume = window.localStorage.getItem(storageKeys.volume);
    const parsedVolume = savedVolume ? Number(savedVolume) : NaN;

    if (Number.isFinite(parsedVolume)) {
      setVolume(Math.max(0, Math.min(1, parsedVolume)));
    }

    if (savedTtsAuto === "true") {
      setTtsAutoEnabled(true);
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

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockNow(new Date());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem(storageKeys.ttsAuto, String(ttsAutoEnabled));
  }, [ttsAutoEnabled]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const stage = chatStageRef.current;

    if (!stage) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      stage.scrollTop = stage.scrollHeight;
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [chatMessages.length, chatError, isSending]);

  useEffect(() => {
    if (!ttsAutoEnabled || !chatStarted || isSending) {
      return;
    }

    const latestMessage = chatMessages[chatMessages.length - 1];

    if (!latestMessage || latestMessage.role !== "assistant" || latestMessage.id === speakingMessageId) {
      return;
    }

    speakAssistantMessage(latestMessage);
  }, [chatMessages, chatStarted, isSending, speakingMessageId, ttsAutoEnabled]);

  const text = copy[language];
  const queue = playerQueue;
  const currentTrack = queue[currentTrackIndex] || queue[0];
  const sendingMessage = useMemo(
    () => createUiMessage("assistant", language, String(text.sending), "sending"),
    [language, text.sending]
  );
  const neteaseSyncInProgress = Boolean(neteaseSyncJobId);
  const noPlayableAudioMessage = String(text.noPlayableAudio);
  const canUseSpeechSynthesis = typeof window !== "undefined" && "speechSynthesis" in window;
  const stopSpeaking = () => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current = null;
    }

    if (ttsAudioUrlRef.current) {
      URL.revokeObjectURL(ttsAudioUrlRef.current);
      ttsAudioUrlRef.current = "";
    }

    if (!canUseSpeechSynthesis) {
      setSpeakingMessageId("");
      return;
    }

    window.speechSynthesis.cancel();
    setSpeakingMessageId("");
  };
  const speakAssistantMessage = async (message: ChatUiMessage) => {
    if (message.role !== "assistant" || !message.body.trim()) {
      return;
    }

    if (speakingMessageId === message.id) {
      stopSpeaking();
      return;
    }

    stopSpeaking();

    try {
      const response = await fetch(`${apiBaseUrl}/api/tts/speak`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          text: message.body,
          language
        })
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        ttsAudioRef.current = audio;
        ttsAudioUrlRef.current = audioUrl;
        audio.onplay = () => setSpeakingMessageId(message.id);
        audio.onended = () => {
          if (ttsAudioUrlRef.current) {
            URL.revokeObjectURL(ttsAudioUrlRef.current);
            ttsAudioUrlRef.current = "";
          }
          ttsAudioRef.current = null;
          setSpeakingMessageId((current) => (current === message.id ? "" : current));
        };
        audio.onerror = () => {
          if (ttsAudioUrlRef.current) {
            URL.revokeObjectURL(ttsAudioUrlRef.current);
            ttsAudioUrlRef.current = "";
          }
          ttsAudioRef.current = null;
          setSpeakingMessageId((current) => (current === message.id ? "" : current));
        };
        await audio.play();
        return;
      }
    } catch {
      // Fall through to browser speech synthesis.
    }

    if (!canUseSpeechSynthesis) {
      return;
    }

    const utterance = new SpeechSynthesisUtterance(message.body);
    utterance.lang = language === "zh" ? "zh-CN" : "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onstart = () => setSpeakingMessageId(message.id);
    utterance.onend = () => setSpeakingMessageId((current) => (current === message.id ? "" : current));
    utterance.onerror = () => setSpeakingMessageId((current) => (current === message.id ? "" : current));

    window.speechSynthesis.speak(utterance);
  };
  const neteaseLibrarySummary = neteaseSyncSummary
    ? language === "zh"
      ? `${String(text.neteaseLibrarySummary)} ${neteaseSyncSummary.playlistCount} 个歌单，${neteaseSyncSummary.trackCount} 首歌曲`
      : `${String(text.neteaseLibrarySummary)} ${neteaseSyncSummary.playlistCount} playlists, ${neteaseSyncSummary.trackCount} tracks`
    : "";
  const restoreNeteaseSession = async (sessionId: string) => {
    const response = await fetch(`${apiBaseUrl}/api/netease/session/${sessionId}`, {
      headers: getNeteaseSessionHeaders()
    });
    const data = (await response.json()) as NeteaseSessionRestoreResponse;

    if (!response.ok || !data.ok || !data.profile) {
      throw new Error(data.error || "Failed to restore NetEase session");
    }

    setNeteaseProfile(data.profile);
    setNeteasePlaylists(data.playlists || []);
    setNeteaseSyncSummary(data.persisted || null);
    setNeteaseSyncJobId(data.syncJob?.id || "");
    setNeteaseStatus(
      data.syncJob
        ? `${String(text.neteaseSyncingProgress)} ${data.syncJob.processedPlaylists}/${data.syncJob.totalPlaylists}`
        : String(text.neteaseConnected)
    );
  };

  useEffect(() => {
    const sessionId = getBrowserCookie(neteaseSessionCookieName);

    if (!sessionId) {
      return;
    }

    let cancelled = false;

    const restoreSession = async () => {
      try {
        if (cancelled) {
          return;
        }

        await restoreNeteaseSession(sessionId);
      } catch (error) {
        if (!cancelled && isNeteaseSessionError(error instanceof Error ? error.message : undefined)) {
          clearBrowserCookie(neteaseSessionCookieName);
        }
      }
    };

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [text.neteaseConnected, text.neteaseSyncingProgress]);

  useEffect(() => {
    if (neteaseProfile) {
      return;
    }

    clearBrowserCookie(neteaseSessionCookieName);
  }, [neteaseProfile]);

  useEffect(() => {
    if (currentTrackIndex >= queue.length) {
      setCurrentTrackIndex(0);
    }
  }, [currentTrackIndex, queue.length]);

  useEffect(() => {
    queueLengthRef.current = queue.length;
  }, [queue.length]);

  useEffect(() => {
    if (!waveformRef.current || waveSurferRef.current) {
      return;
    }

    const waveSurfer = WaveSurfer.create({
      container: waveformRef.current,
      height: 92,
      barWidth: 3,
      barGap: 2,
      barRadius: 999,
      cursorWidth: 2,
      cursorColor: "rgba(255,255,255,0.88)",
      waveColor: "rgba(255,255,255,0.16)",
      progressColor: "rgba(111,255,199,0.96)",
      normalize: true,
      interact: true,
      dragToSeek: true,
      autoScroll: false
    });

    waveSurferRef.current = waveSurfer;
    waveSurfer.setVolume(volume);

    waveSurfer.on("ready", () => {
      waveIsReadyRef.current = true;
      setTrackDurationSeconds(waveSurfer.getDuration() || 0);
      setCurrentPlaybackTime(waveSurfer.getCurrentTime());

      if (!shouldAutoPlayRef.current) {
        return;
      }

      void waveSurfer.play().catch(() => {
        setIsPlaying(false);
      });
    });

    waveSurfer.on("timeupdate", (currentTime) => {
      setCurrentPlaybackTime(currentTime);
    });

    waveSurfer.on("play", () => {
      setIsPlaying(true);
    });

    waveSurfer.on("pause", () => {
      setIsPlaying(false);
    });

    waveSurfer.on("error", () => {
      waveIsReadyRef.current = false;
      setIsPlaying(false);
      setPlayerError(
        language === "zh"
          ? "播放器暂时无法加载这首歌，请稍后重试。"
          : "The player could not load this track right now. Please try again later."
      );
    });

    waveSurfer.on("finish", () => {
      const nextQueueLength = queueLengthRef.current;

      if (!nextQueueLength) {
        setIsPlaying(false);
        return;
      }

      shouldAutoPlayRef.current = true;
      setCurrentTrackIndex((currentIndex) => (currentIndex + 1) % nextQueueLength);
    });

    return () => {
      waveIsReadyRef.current = false;
      shouldAutoPlayRef.current = false;
      waveSurfer.destroy();
      waveSurferRef.current = null;
    };
  }, []);

  useEffect(() => {
    const waveSurfer = waveSurferRef.current;

    window.localStorage.setItem(storageKeys.volume, String(volume));

    if (!waveSurfer) {
      return;
    }

    waveSurfer.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    const waveSurfer = waveSurferRef.current;

    if (!waveSurfer) {
      return;
    }

    if (!currentTrack) {
      waveIsReadyRef.current = false;
      shouldAutoPlayRef.current = false;
      setCurrentPlaybackTime(0);
      setTrackDurationSeconds(0);
      setIsPlaying(false);
      setPlayerError("");
      return;
    }

    if (!currentTrack.audioUrl) {
      waveIsReadyRef.current = false;
      shouldAutoPlayRef.current = false;
      setCurrentPlaybackTime(0);
      setTrackDurationSeconds(0);
      setIsPlaying(false);
      setPlayerError(noPlayableAudioMessage);
      return;
    }

    waveIsReadyRef.current = false;
    shouldAutoPlayRef.current = isPlaying;
    setCurrentPlaybackTime(0);
    setTrackDurationSeconds(0);
    setPlayerError("");

    void waveSurfer.load(getPlayerAudioUrl(currentTrack.audioUrl)).catch(() => {
      waveIsReadyRef.current = false;
      setIsPlaying(false);
      setPlayerError(
        language === "zh"
          ? "播放器暂时无法加载这首歌，请稍后重试。"
          : "The player could not load this track right now. Please try again later."
      );
    });
  }, [currentTrack?.audioUrl, language, noPlayableAudioMessage]);

  useEffect(() => {
    const waveSurfer = waveSurferRef.current;

    if (!waveSurfer || !waveIsReadyRef.current) {
      shouldAutoPlayRef.current = isPlaying;
      return;
    }

    if (!isPlaying) {
      waveSurfer.pause();
      return;
    }

    void waveSurfer.play().catch(() => {
      setIsPlaying(false);
    });
  }, [isPlaying]);

  const togglePlayback = async () => {
    const waveSurfer = waveSurferRef.current;

    if (!waveSurfer || !currentTrack) {
      return;
    }

    if (!currentTrack.audioUrl) {
      setIsPlaying(false);
      setPlayerError(noPlayableAudioMessage);
      return;
    }

    if (isPlaying) {
      waveSurfer.pause();
      setIsPlaying(false);
      return;
    }

    try {
      shouldAutoPlayRef.current = true;
      if (!waveIsReadyRef.current) {
        setIsPlaying(true);
        return;
      }

      await waveSurfer.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const playTrackAtIndex = (nextIndex: number) => {
    const nextTrack = queue[nextIndex];
    const canPlay = hasPlayableAudio(nextTrack);

    shouldAutoPlayRef.current = canPlay;
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(canPlay);
    setPlayerError(canPlay ? "" : noPlayableAudioMessage);
  };

  const handlePreviousTrack = () => {
    if (queue.length === 0) {
      return;
    }

    playTrackAtIndex((currentTrackIndex - 1 + queue.length) % queue.length);
  };

  const handleNextTrack = () => {
    if (queue.length === 0) {
      return;
    }

    playTrackAtIndex((currentTrackIndex + 1) % queue.length);
  };

  const handleVolumeChange = (nextVolume: number) => {
    setVolume(Math.max(0, Math.min(1, nextVolume)));
  };

  const mapPersistedTracksToQueue = (tracks: PersistedPlaylistTrack[]): QueueItem[] => {
    return tracks.map((track, index) => ({
      id: String(track.sourceTrackId),
      title: track.title,
      artist: track.artist || (language === "zh" ? "未知艺术家" : "Unknown artist"),
      duration: formatDurationMs(track.durationMs),
      state: index === 0 ? String(text.queueStateLive) : String(text.queueStateQueued),
      audioUrl: track.playableStatus === "available" ? buildTrackAudioProxyUrl(String(track.sourceTrackId)) : ""
    }));
  };

  const mapPersistedTrackToQueueItem = (track: PersistedPlaylistTrack, state: string): QueueItem => ({
    id: String(track.sourceTrackId),
    title: track.title,
    artist: track.artist || (language === "zh" ? "未知艺术家" : "Unknown artist"),
    duration: formatDurationMs(track.durationMs),
    state,
    audioUrl: track.playableStatus === "available" ? buildTrackAudioProxyUrl(String(track.sourceTrackId)) : ""
  });

  const playPersistedPlaylistTrack = (track: PersistedPlaylistTrack, sourcePlaylistId: string) => {
    const queuedItem = mapPersistedTrackToQueueItem(track, String(text.queueStateQueued));
    setPlayerQueueSourcePlaylistId(sourcePlaylistId);
    const existingIndex = playerQueue.findIndex((item) => item.id === queuedItem.id);
    const queueWithoutTrack = existingIndex >= 0 ? playerQueue.filter((item) => item.id !== queuedItem.id) : playerQueue;
    const nextQueue = [queuedItem, ...queueWithoutTrack].map((item, index) => ({
      ...item,
      state: index === 0 ? String(text.queueStateLive) : String(text.queueStateQueued)
    }));
    const canPlay = hasPlayableAudio(nextQueue[0]);

    shouldAutoPlayRef.current = canPlay;
    setPlayerQueue(nextQueue);
    setCurrentTrackIndex(0);
    setIsPlaying(canPlay);
    setPlayerError(canPlay ? "" : noPlayableAudioMessage);
  };

  const removeQueueItem = (removeIndex: number) => {
    if (removeIndex < 0 || removeIndex >= playerQueue.length) {
      return;
    }

    const nextQueue = playerQueue.filter((_, index) => index !== removeIndex);

    if (nextQueue.length === 0) {
      shouldAutoPlayRef.current = false;
      setPlayerQueue([]);
      setCurrentTrackIndex(0);
      setIsPlaying(false);
      setPlayerError("");
      setPlayerQueueSourcePlaylistId(null);
      return;
    }

    let nextIndex = currentTrackIndex;

    if (removeIndex < currentTrackIndex) {
      nextIndex = currentTrackIndex - 1;
    } else if (removeIndex === currentTrackIndex) {
      nextIndex = Math.min(currentTrackIndex, nextQueue.length - 1);
    }

    const normalizedQueue = nextQueue.map((item, index) => ({
      ...item,
      state: index === nextIndex ? String(text.queueStateLive) : String(text.queueStateQueued)
    }));
    const canPlay = hasPlayableAudio(normalizedQueue[nextIndex]);

    shouldAutoPlayRef.current = canPlay;
    setPlayerQueue(normalizedQueue);
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(removeIndex === currentTrackIndex ? canPlay : isPlaying);
    setPlayerError(canPlay ? "" : noPlayableAudioMessage);
  };

  const logoutNetease = async () => {
    const sessionId = getBrowserCookie(neteaseSessionCookieName);

    if (sessionId) {
      try {
        await fetch(`${apiBaseUrl}/api/netease/session/${sessionId}`, {
          method: "DELETE",
          headers: getNeteaseSessionHeaders()
        });
      } catch {
        // Ignore network failures here and still clear local state.
      }
    }

    clearBrowserCookie(neteaseSessionCookieName);
    setNeteaseCookie("");
    setNeteaseProfile(null);
    setNeteasePlaylists([]);
    setNeteaseAvailablePlaylists([]);
    setNeteaseImportSelection([]);
    setNeteaseImportOpen(false);
    setNeteaseImportSubmitting(false);
    setNeteaseCookieLoginOpen(false);
    setNeteaseCookieInput("");
    setNeteaseSyncSummary(null);
    setNeteaseSyncJobId("");
    setNeteaseSyncWarnings([]);
    setSelectedPlaylistId("");
    setSelectedPlaylistTitle("");
    setSelectedPlaylistTracks([]);
    setNeteaseStatus("");
    setNeteaseError("");
    setNeteaseQrVisible(false);
    setNeteaseQrImage("");
    setNeteaseKey("");
    setPlayerQueue([]);
    setPlayerQueueSourcePlaylistId(null);
    setCurrentTrackIndex(0);
    setIsPlaying(false);
    setPlayerError("");
  };

  const loadNeteasePlaylists = async (cookie: string) => {
    const response = await fetch(`${apiBaseUrl}/api/netease/playlists`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ cookie })
    });

    const data = (await response.json()) as NeteasePlaylistsResponse;

    if (!response.ok || !data.ok || !data.profile || !data.playlists) {
      throw new Error(data.error || "Failed to load NetEase playlists");
    }

    if (data.sessionId) {
      setBrowserCookie(neteaseSessionCookieName, data.sessionId, 60 * 60 * 24 * 30);
    }

    const availablePlaylists = data.playlists.map((item) => ({ ...item, sourcePlaylistId: String(item.id) }));

    setNeteaseProfile(data.profile);
    setNeteaseAvailablePlaylists(availablePlaylists);
    setNeteaseImportSelection(availablePlaylists.map((item) => item.id));
    setNeteaseSyncSummary(data.syncJob?.persisted || null);
    setNeteaseSyncWarnings(data.syncJob?.warnings || []);
    setNeteaseSyncJobId(data.syncJob?.id || "");
    setNeteaseQrVisible(false);
    setNeteaseQrImage("");
    setNeteaseKey("");
    setNeteaseImportOpen(true);

    if (data.syncJob?.status === "completed") {
      setNeteaseStatus(String(text.neteaseConnected));
      setNeteaseError(
        data.syncJob.warnings.length > 0
          ? `${String(text.neteasePartialSync)} ${data.syncJob.warnings
              .slice(0, 2)
              .map((item) => item.playlistName)
              .join("、")}${data.syncJob.warnings.length > 2 ? ` 等 ${data.syncJob.warnings.length} 个歌单` : ""}`
          : ""
      );
    } else if (data.syncJob?.phase === "saving") {
      setNeteaseStatus(String(text.neteaseSavingLibrary));
      setNeteaseError("");
    } else if (data.syncJob) {
      setNeteaseStatus(`${String(text.neteaseSyncingProgress)} ${data.syncJob.processedPlaylists}/${data.syncJob.totalPlaylists}`);
      setNeteaseError("");
    } else {
      setNeteaseStatus(String(text.neteaseImportReady));
      setNeteaseError("");
    }
  };

  const startSelectedNeteaseSync = async () => {
    if (neteaseImportSelection.length === 0) {
      setNeteaseError(String(text.neteaseImportEmpty));
      return;
    }

    setNeteaseImportSubmitting(true);
    setNeteaseError("");

    try {
      const response = await fetch(`${apiBaseUrl}/api/netease/sync`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getNeteaseSessionHeaders()
        },
        body: JSON.stringify({
          playlistIds: neteaseImportSelection
        })
      });
      const data = (await response.json()) as NeteaseSyncStartResponse;

      if (!response.ok || !data.ok || !data.syncJob) {
        throw new Error(data.error || "Failed to start NetEase sync");
      }

      setNeteaseSyncJobId(data.syncJob.id);
      setNeteaseSyncWarnings(data.syncJob.warnings || []);
      setNeteaseStatus(`${String(text.neteaseSyncingProgress)} ${data.syncJob.processedPlaylists}/${data.syncJob.totalPlaylists}`);
      setNeteaseImportOpen(false);
    } catch (error) {
      setNeteaseError(
        formatNeteaseUiError(language, "sync", error instanceof Error ? error.message : undefined)
      );
    } finally {
      setNeteaseImportSubmitting(false);
    }
  };

  const toggleNeteaseImportSelection = (playlistId: number) => {
    setNeteaseImportSelection((current) =>
      current.includes(playlistId) ? current.filter((id) => id !== playlistId) : [...current, playlistId]
    );
  };

  const submitNeteaseCookieLogin = async () => {
    const cookie = neteaseCookieInput.trim();

    if (!cookie) {
      setNeteaseError(String(text.neteaseCookieInvalid));
      return;
    }

    setNeteaseCookieSubmitting(true);
    setNeteaseError("");
    setNeteaseStatus(String(text.neteaseCookieSubmit));
    setNeteaseQrVisible(false);
    setNeteaseQrImage("");
    setNeteaseKey("");

    try {
      const statusResponse = await fetch(`${apiBaseUrl}/api/netease/login/status`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ cookie })
      });
      const statusData = (await statusResponse.json()) as NeteaseLoginStatusResponse;

      if (!statusResponse.ok || !statusData.ok || !statusData.profile) {
        throw new Error(statusData.error || String(text.neteaseCookieInvalid));
      }

      setNeteaseCookie(cookie);
      await loadNeteasePlaylists(cookie);
      setNeteaseCookieLoginOpen(false);
      setNeteaseCookieInput("");
    } catch (error) {
      setNeteaseStatus("");
      setNeteaseError(error instanceof Error ? error.message : String(text.neteaseCookieInvalid));
    } finally {
      setNeteaseCookieSubmitting(false);
    }
  };

  const startNeteaseQrLogin = async () => {
    setNeteaseLoading(true);
    setNeteaseError("");
    setNeteaseStatus(String(text.neteaseQrGenerating));
    setNeteaseCookie("");
    clearBrowserCookie(neteaseSessionCookieName);
    setNeteaseProfile(null);
    setNeteasePlaylists([]);
    setNeteaseAvailablePlaylists([]);
    setNeteaseImportSelection([]);
    setNeteaseImportOpen(false);
    setNeteaseImportSubmitting(false);
    setNeteaseCookieLoginOpen(false);
    setNeteaseCookieInput("");
    setNeteaseSyncSummary(null);
    setNeteaseSyncJobId("");
    setNeteaseSyncWarnings([]);
    setNeteaseQrVisible(true);
    setSelectedPlaylistId("");
    setSelectedPlaylistTitle("");
    setSelectedPlaylistTracks([]);

    try {
      const response = await fetch(`${apiBaseUrl}/api/netease/qr/start`, {
        method: "POST"
      });
      const data = (await response.json()) as NeteaseQrStartResponse;

      if (!response.ok || !data.ok || !data.key || !data.qrImage) {
        throw new Error(data.error || "Failed to start NetEase QR login");
      }

      setNeteaseKey(data.key);
      setNeteaseQrImage(data.qrImage);
      setNeteaseStatus(String(text.neteaseWaiting));
    } catch (error) {
      setNeteaseError(
        formatNeteaseUiError(language, "connect", error instanceof Error ? error.message : undefined)
      );
      setNeteaseStatus("");
    } finally {
      setNeteaseLoading(false);
    }
  };

  const loadPlaylistTracks = async (sourcePlaylistId: string, title: string) => {
    if (neteaseSyncInProgress) {
      setNeteaseError(String(text.neteaseTracksPending));
      return;
    }

    setPlaylistTracksLoading(true);
    setNeteaseError("");

    try {
      const response = await fetch(`${apiBaseUrl}/api/library/playlists/${sourcePlaylistId}/tracks`, {
        headers: getNeteaseSessionHeaders()
      });
      const data = (await response.json()) as PersistedPlaylistTracksResponse;

      if (!response.ok || !data.ok || !data.playlist || !data.tracks) {
        throw new Error(data.error || "Failed to load playlist tracks");
      }

      setSelectedPlaylistId(sourcePlaylistId);
      setSelectedPlaylistTitle(data.playlist.title || title);
      setSelectedPlaylistTracks(data.tracks);
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : undefined;

      if (isNeteaseSessionError(rawMessage)) {
        clearBrowserCookie(neteaseSessionCookieName);
        setNeteaseProfile(null);
        setNeteasePlaylists([]);
        setSelectedPlaylistId("");
        setSelectedPlaylistTitle("");
        setSelectedPlaylistTracks([]);
      }

      setNeteaseError(
        formatNeteaseUiError(language, "tracks", rawMessage)
      );
    } finally {
      setPlaylistTracksLoading(false);
    }
  };

  useEffect(() => {
    if (!neteaseKey || neteaseCookie) {
      return;
    }

    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/netease/qr/check`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ key: neteaseKey })
        });

        const data = (await response.json()) as NeteaseQrCheckResponse;

        if (!response.ok || !data.ok) {
          throw new Error(data.error || "Failed to check NetEase QR login");
        }

        if (cancelled) {
          return;
        }

        if (data.authorized && data.cookie) {
          setNeteaseCookie(data.cookie);
          setNeteaseStatus(String(text.neteaseAuthorized));
          window.clearInterval(timer);
        } else if (data.message) {
          setNeteaseStatus(data.message);
        }
      } catch (error) {
        if (!cancelled) {
          setNeteaseError(error instanceof Error ? error.message : "Failed to check NetEase QR login");
        }
      }
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [apiBaseUrl, neteaseCookie, neteaseKey, text.neteaseAuthorized]);

  useEffect(() => {
    if (!neteaseCookie) {
      return;
    }

    let cancelled = false;

    const run = async () => {
      try {
        await loadNeteasePlaylists(neteaseCookie);
      } catch (error) {
        if (!cancelled) {
          setNeteaseError(
            formatNeteaseUiError(language, "sync", error instanceof Error ? error.message : undefined)
          );
          setNeteaseStatus("");
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [neteaseCookie]);

  useEffect(() => {
    if (!neteaseSyncJobId) {
      return;
    }

    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/netease/sync-jobs/${neteaseSyncJobId}`, {
          headers: getNeteaseSessionHeaders()
        });
        const data = (await response.json()) as NeteaseSyncJobResponse;

        if (!response.ok || !data.ok || !data.job) {
          throw new Error(data.error || "Failed to load NetEase sync job");
        }

        if (cancelled) {
          return;
        }

        setNeteaseSyncWarnings(data.job.warnings || []);

        if (data.job.persisted) {
          setNeteaseSyncSummary({
            playlistCount: data.job.persisted.playlistCount,
            trackCount: data.job.persisted.trackCount
          });
        }

        if (data.job.status === "completed") {
          const sessionId = getBrowserCookie(neteaseSessionCookieName);

          if (sessionId) {
            try {
              await restoreNeteaseSession(sessionId);
            } catch {
              // Ignore refresh failures here and keep the completed sync status visible.
            }
          }

          setNeteaseStatus(String(text.neteaseConnected));
          setNeteaseError(
            data.job.warnings.length > 0
              ? `${String(text.neteasePartialSync)} ${data.job.warnings
                  .slice(0, 2)
                  .map((item) => item.playlistName)
                  .join("、")}${data.job.warnings.length > 2 ? ` 等 ${data.job.warnings.length} 个歌单` : ""}`
              : ""
          );
          setNeteaseSyncJobId("");
          window.clearInterval(timer);
          return;
        }

        if (data.job.status === "failed") {
          setNeteaseStatus("");
          setNeteaseError(String(text.neteaseSyncFailed));
          setNeteaseSyncJobId("");
          window.clearInterval(timer);
          return;
        }

        if (data.job.phase === "saving") {
          setNeteaseStatus(String(text.neteaseSavingLibrary));
        } else {
          setNeteaseStatus(`${String(text.neteaseSyncingProgress)} ${data.job.processedPlaylists}/${data.job.totalPlaylists}`);
        }
      } catch (error) {
        if (!cancelled) {
          setNeteaseError(
            formatNeteaseUiError(language, "sync", error instanceof Error ? error.message : undefined)
          );
        }
      }
    }, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [language, neteaseSyncJobId, text.neteaseConnected, text.neteasePartialSync, text.neteaseSavingLibrary, text.neteaseSyncFailed, text.neteaseSyncingProgress]);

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
          "Content-Type": "application/json",
          ...getNeteaseSessionHeaders()
        },
        body: JSON.stringify({
          language,
          libraryContext: {
            currentQueue: queue.map((item) => ({
              title: item.title,
              artist: item.artist,
              duration: item.duration,
              state: item.state
            })),
            currentPlayback: currentTrack
              ? {
                  title: currentTrack.title,
                  artist: currentTrack.artist,
                  duration: currentTrack.duration,
                  isPlaying,
                  currentTime: formatPlaybackTime(currentPlaybackTime)
                }
              : undefined
          },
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
        createUiMessage(
          "assistant",
          language,
          composeAssistantReply(language, data.message!.content, data.plan),
          `assistant-${Date.now()}`
        )
      ]);

      if (data.plan?.mode === "replace_queue" && data.plan.tracks.length > 0) {
        const nextQueue = mapPlannedTracksToQueue(data.plan.tracks, language);
        const canPlay = hasPlayableAudio(nextQueue[0]);

        setPlayerQueue(nextQueue);
        setPlayerQueueSourcePlaylistId(data.plan.tracks[0]?.sourcePlaylistId || null);
        shouldAutoPlayRef.current = canPlay;
        setCurrentTrackIndex(0);
        setIsPlaying(canPlay);
        setPlayerError(canPlay ? "" : noPlayableAudioMessage);
      } else if (data.plan?.mode === "append_queue" && data.plan.tracks.length > 0) {
        const appendedQueue = mapPlannedTracksToQueue(data.plan.tracks, language);

        setPlayerQueue((current) => [...current, ...appendedQueue]);

        if (queue.length === 0) {
          const canPlay = hasPlayableAudio(appendedQueue[0]);

          setPlayerQueueSourcePlaylistId(data.plan.tracks[0]?.sourcePlaylistId || null);
          shouldAutoPlayRef.current = canPlay;
          setCurrentTrackIndex(0);
          setIsPlaying(canPlay);
          setPlayerError(canPlay ? "" : noPlayableAudioMessage);
        }
      }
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
            <div className="gptdj-header-bar flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="gptdj-header-brand flex items-center gap-4">
                <div>
                  <div className="gptdj-header-title flex items-center gap-3">
                    <h1 className="font-display text-3xl tracking-[0.12em] sm:text-4xl">{text.title}</h1>
                    <span className="theme-chip rounded-full px-3 py-1 text-[10px] uppercase tracking-[0.35em]">
                      {text.online}
                    </span>
                  </div>
                </div>
              </div>

              <div className="gptdj-header-controls flex flex-wrap items-center gap-3">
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

                <div className="gptdj-account-menu">
                  <button
                    aria-label={String(text.neteaseTitle)}
                    className="gptdj-account-trigger"
                    type="button"
                  >
                    {neteaseProfile?.avatarUrl ? (
                      <img src={neteaseProfile.avatarUrl} alt={neteaseProfile.nickname} />
                    ) : (
                      <span>{neteaseProfile?.nickname?.slice(0, 1) || "GJ"}</span>
                    )}
                  </button>

                  <div className="gptdj-account-popover">
                    <div className="gptdj-account-popover-head">
                      <p className="gptdj-side-eyebrow">{text.neteaseTitle}</p>
                      {neteaseProfile ? (
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{neteaseProfile.nickname}</p>
                          <p className="theme-text-secondary text-xs">UID {neteaseProfile.uid}</p>
                        </div>
                      ) : null}
                    </div>

                    {neteaseQrVisible && neteaseQrImage && !neteaseProfile ? (
                      <div className="gptdj-netease-qr-wrap">
                        <img className="gptdj-netease-qr" src={neteaseQrImage} alt="NetEase QR code" />
                      </div>
                    ) : null}

                    <div className="gptdj-account-actions">
                      <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={startNeteaseQrLogin} type="button">
                        {neteaseQrVisible && neteaseQrImage ? text.neteaseRefresh : text.neteaseConnect}
                      </button>

                      <button
                        className="gptdj-tool-btn gptdj-tool-btn-compact"
                        onClick={() => setNeteaseCookieLoginOpen(true)}
                        type="button"
                      >
                        {text.neteaseCookieLogin}
                      </button>

                      {neteaseProfile && neteaseAvailablePlaylists.length > 0 ? (
                        <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={() => setNeteaseImportOpen(true)} type="button">
                          {text.neteaseImportSelect}
                        </button>
                      ) : null}

                      {neteaseProfile ? (
                        <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={logoutNetease} type="button">
                          {text.neteaseLogout}
                        </button>
                      ) : null}
                    </div>

                    {neteaseStatus ? <p className="theme-text-secondary text-xs">{neteaseStatus}</p> : null}
                    {neteaseLibrarySummary ? <p className="theme-text-secondary text-xs">{neteaseLibrarySummary}</p> : null}
                    {neteaseError ? <p className="gptdj-netease-error">{neteaseError}</p> : null}
                  </div>
                </div>
              </div>
            </div>
          </header>

          <div className="gptdj-grid flex-1">
            <div className="gptdj-main-column">
              <section className="theme-divider player-zone px-4 py-5 sm:px-6 lg:px-8">
                <div className="gptdj-player-card">
                  <div className="gptdj-player-main">
                    <div className="gptdj-player-content">
                      <div className="gptdj-player-topbar">
                        <div className="gptdj-player-clock">
                          <div className="gptdj-player-clock-time">{formatClockTime(clockNow)}</div>
                          <p className="gptdj-player-clock-weekday">{formatClockWeekday(clockNow, language)}</p>
                          <p className="gptdj-player-clock-date">{formatClockDate(clockNow, language)}</p>
                          <div className="gptdj-player-clock-status">
                            <span className="gptdj-player-clock-dot" />
                            <span>{language === "zh" ? "在线" : "On Air"}</span>
                          </div>
                        </div>

                        <div className="min-w-0 gptdj-player-meta">
                          <div className="gptdj-player-topline">
                            <span className="gptdj-player-chip">{isPlaying ? text.queueStateLive : text.nowPlaying}</span>
                            {currentTrack?.artist ? (
                              <span className="gptdj-player-chip gptdj-player-chip-soft">
                                {currentTrack.artist.toUpperCase()}
                              </span>
                            ) : null}
                          </div>
                          <div className="gptdj-player-headline">
                            <div className="min-w-0 gptdj-player-title-wrap">
                              <h2 className="truncate gptdj-player-title">{currentTrack?.title || String(text.noData)}</h2>
                              <p className="theme-text-secondary truncate gptdj-player-artist">
                                {currentTrack?.artist || ""}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="gptdj-player-actions">
                          <div className="gptdj-player-controls-wrap">
                            <div className="gptdj-player-controls">
                              <button className="control-btn" type="button" aria-label="Previous" onClick={handlePreviousTrack}>
                                <span className="player-icon player-icon-prev" />
                              </button>
                              <button
                                className="control-btn control-btn-primary"
                                type="button"
                                aria-label={isPlaying ? "Pause" : "Play"}
                                onClick={() => void togglePlayback()}
                              >
                                <span className={`player-icon ${isPlaying ? "player-icon-pause" : "player-icon-play"}`} />
                              </button>
                              <button className="control-btn" type="button" aria-label="Next" onClick={handleNextTrack}>
                                <span className="player-icon player-icon-next" />
                              </button>
                            </div>
                            <label className="gptdj-volume-control" aria-label="Volume">
                              <span className="gptdj-volume-label theme-text-subtle">VOL</span>
                              <input
                                className="gptdj-volume-slider"
                                max="1"
                                min="0"
                                onChange={(event) => handleVolumeChange(Number(event.target.value))}
                                step="0.01"
                                type="range"
                                value={volume}
                              />
                            </label>
                          </div>
                          <div className="gptdj-player-queuecount theme-text-subtle">
                            {queue.length} Tracks
                          </div>
                        </div>
                      </div>

                      <div className="player-progress">
                        <div className="gptdj-player-timebar theme-text-subtle flex items-center justify-between text-[11px] uppercase tracking-[0.25em]">
                          <span>{formatPlaybackTime(currentPlaybackTime)}</span>
                          <span>{formatPlaybackTime(trackDurationSeconds || 0)}</span>
                        </div>
                        <div className="gptdj-waveform-shell">
                          <div
                            ref={waveformRef}
                            aria-label="Audio waveform"
                            className="gptdj-waveform"
                          />
                        </div>
                        {playerError ? <p className="gptdj-player-error">{playerError}</p> : null}
                      </div>
                    </div>
                  </div>

                  <aside className="gptdj-playlist-panel">
                    <div className="gptdj-queue-head">
                      <p className="theme-text-subtle text-[11px] uppercase tracking-[0.28em]">
                        {text.queueLabel}
                      </p>
                      <p className="theme-text-subtle text-[11px] uppercase tracking-[0.24em]">
                        {queue.length} Tracks
                      </p>
                    </div>
                    <div className="queue-list">
                      {queue.length > 0 ? (
                        queue.map((item, index) => (
                          <div
                            key={`${item.id || item.title}-${index}`}
                            className={`queue-item gptdj-queue-item ${index === currentTrackIndex ? "gptdj-queue-item-active" : ""}`}
                          >
                            <button
                              className="gptdj-queue-main"
                              onClick={() => playTrackAtIndex(index)}
                              type="button"
                            >
                              <div className="gptdj-queue-index">{index === currentTrackIndex ? "▶" : String(index + 1)}</div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{item.title}</p>
                                <p className="theme-text-secondary truncate text-xs">{item.artist}</p>
                              </div>
                              <span className="block theme-text-muted text-xs">{item.duration}</span>
                            </button>
                            <button
                              aria-label={language === "zh" ? "从播放列表删除" : "Remove from queue"}
                              className="gptdj-queue-remove"
                              onClick={() => removeQueueItem(index)}
                              type="button"
                            >
                              ×
                            </button>
                          </div>
                        ))
                      ) : (
                        <article className="gptdj-side-card">
                          <div className="min-w-0">
                            <p className="theme-text-secondary text-xs leading-6">{text.noData}</p>
                          </div>
                        </article>
                      )}
                    </div>
                  </aside>
                </div>
              </section>

              <section className="chat-zone flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
                <div className="gptdj-chat-panel flex min-h-0 flex-1 flex-col">
                  {chatMessages.length > 2 ? (
                    <div className="gptdj-chat-history-hint">
                      <span className="gptdj-chat-history-line" />
                      <span>{language === "zh" ? "向上滑动查看更早消息" : "Scroll up to view earlier messages"}</span>
                      <button
                        className={`gptdj-chat-voice-toggle ${ttsAutoEnabled ? "gptdj-chat-voice-toggle-active" : ""}`}
                        onClick={() => setTtsAutoEnabled((current) => !current)}
                        type="button"
                      >
                        {text.voiceAuto}
                      </button>
                      <span className="gptdj-chat-history-line" />
                    </div>
                  ) : null}

                  <div
                    className="gptdj-chat-stage"
                    ref={chatStageRef}
                  >
                    <div className="gptdj-chat-stage-inner">
                      {chatMessages.map((item) => (
                        <article key={item.id} className={`gptdj-chat-row ${item.role === "user" ? "gptdj-chat-row-user" : ""}`}>
                          <div className={`gptdj-chat-avatar ${item.role === "user" ? "gptdj-chat-avatar-user" : ""}`}>
                            {item.avatar}
                          </div>
                          <div className="gptdj-chat-bubble-wrap">
                            <div className={`gptdj-chat-meta ${item.role === "user" ? "gptdj-chat-meta-user" : ""}`}>
                              <span className="gptdj-chat-name">{item.meta}</span>
                              <span className="gptdj-chat-time">{item.time}</span>
                              {item.role === "assistant" ? (
                                <button
                                  aria-label={speakingMessageId === item.id ? String(text.voiceStop) : String(text.voicePlay)}
                                  className={`gptdj-chat-voice-btn ${
                                    speakingMessageId === item.id ? "gptdj-chat-voice-btn-active" : ""
                                  }`}
                                  onClick={() => speakAssistantMessage(item)}
                                  type="button"
                                >
                                  {speakingMessageId === item.id ? text.voiceStop : text.voicePlay}
                                </button>
                              ) : null}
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
                  </div>

                  <form className="gptdj-chat-composer" onSubmit={submitChat}>
                    <div className="gptdj-chat-input-shell">
                      <textarea
                        className="radio-input gptdj-chat-input"
                        onChange={(event) => setChatInput(event.target.value)}
                        placeholder={String(text.inputPlaceholder)}
                        rows={1}
                        value={chatInput}
                      />
                    </div>
                    <button
                      aria-label={String(text.sendLabel)}
                      className="gptdj-send-btn"
                      disabled={isSending}
                      type="submit"
                    >
                      <span className="gptdj-send-icon" aria-hidden="true" />
                    </button>
                  </form>
                </div>
              </section>
            </div>

            <aside className="gptdj-sidebar theme-divider">
              <div className="gptdj-side-section">
                <h4 className="gptdj-side-title">{text.neteasePlaylists}</h4>
                <div className="gptdj-side-list gptdj-side-list-scroll">
                  {neteasePlaylists.length > 0 ? (
                    neteasePlaylists.map((item, index) => (
                      <button
                        key={item.id}
                        className={`gptdj-side-card gptdj-side-card-button ${
                          selectedPlaylistId === String(item.sourcePlaylistId || item.id) ? "gptdj-side-card-active" : ""
                        }`}
                        disabled={neteaseSyncInProgress}
                        onClick={() => loadPlaylistTracks(String(item.sourcePlaylistId || item.id), item.name)}
                        type="button"
                      >
                        <div className="gptdj-side-rank">{String(index + 1).padStart(2, "0")}</div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{item.name}</p>
                          <p className="theme-text-secondary mt-1 text-xs leading-6">
                            {item.trackCount} tracks · {item.playCount} plays
                          </p>
                        </div>
                      </button>
                    ))
                  ) : (
                    <article className="gptdj-side-card">
                      <div className="min-w-0">
                        <p className="theme-text-secondary text-xs leading-6">{text.neteaseEmpty}</p>
                      </div>
                    </article>
                  )}
                </div>
              </div>

              <div className="gptdj-side-section">
                <h4 className="gptdj-side-title">{text.neteaseTracks}</h4>
                <div className="gptdj-side-list gptdj-side-list-scroll">
                  {selectedPlaylistId ? (
                    <>
                      <article className="gptdj-side-card">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{selectedPlaylistTitle}</p>
                          <p className="theme-text-secondary mt-1 text-xs leading-6">
                            {selectedPlaylistTracks.length} tracks
                          </p>
                        </div>
                      </article>
                      {selectedPlaylistTracks.map((track, index) => (
                        <button
                          key={`${track.sourceTrackId}-${index}`}
                          className={`gptdj-side-card gptdj-side-card-button ${
                            playerQueueSourcePlaylistId === selectedPlaylistId && currentTrack?.id === String(track.sourceTrackId)
                              ? "gptdj-side-card-active"
                              : ""
                          }`}
                          onClick={() =>
                            playPersistedPlaylistTrack(track, selectedPlaylistId)
                          }
                          type="button"
                        >
                          <div className="gptdj-side-rank">{String(index + 1).padStart(2, "0")}</div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{track.title}</p>
                            <p className="theme-text-secondary mt-1 text-xs leading-6">{track.artist || "Unknown artist"}</p>
                            <p className="theme-text-secondary text-xs leading-6">{track.album || "Unknown album"}</p>
                          </div>
                        </button>
                      ))}
                      {selectedPlaylistTracks.length === 0 ? (
                        <article className="gptdj-side-card">
                          <div className="min-w-0">
                            <p className="theme-text-secondary text-xs leading-6">{text.noData}</p>
                          </div>
                        </article>
                      ) : null}
                    </>
                  ) : (
                    <article className="gptdj-side-card">
                      <div className="min-w-0">
                        <p className="theme-text-secondary text-xs leading-6">
                          {neteaseSyncInProgress
                            ? String(text.neteaseTracksPending)
                            : playlistTracksLoading
                              ? String(text.neteaseWaiting)
                              : String(text.neteaseSelectPlaylist)}
                        </p>
                      </div>
                    </article>
                  )}
                </div>
              </div>

            </aside>
          </div>
        </section>
      </div>

      {neteaseImportOpen ? (
        <div className="gptdj-modal-backdrop" role="presentation">
          <div aria-modal="true" className="gptdj-modal-card" role="dialog">
            <div className="gptdj-modal-head">
              <div>
                <p className="gptdj-side-eyebrow">{text.neteaseTitle}</p>
                <h3 className="gptdj-modal-title">{text.neteaseImportTitle}</h3>
                <p className="theme-text-secondary text-sm leading-7">{text.neteaseImportHint}</p>
              </div>
            </div>

            <div className="gptdj-modal-toolbar">
              <button
                className="gptdj-tool-btn gptdj-tool-btn-compact"
                onClick={() => setNeteaseImportSelection(neteaseAvailablePlaylists.map((item) => item.id))}
                type="button"
              >
                {text.neteaseImportAll}
              </button>
              <button
                className="gptdj-tool-btn gptdj-tool-btn-compact"
                onClick={() => setNeteaseImportSelection([])}
                type="button"
              >
                {text.neteaseImportClear}
              </button>
            </div>

            <div className="gptdj-modal-list">
              {neteaseAvailablePlaylists.map((item) => {
                const checked = neteaseImportSelection.includes(item.id);

                return (
                  <label
                    key={item.id}
                    className={`gptdj-modal-option ${checked ? "gptdj-modal-option-active" : ""}`}
                  >
                    <input
                      checked={checked}
                      onChange={() => toggleNeteaseImportSelection(item.id)}
                      type="checkbox"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="theme-text-secondary mt-1 text-xs leading-6">
                        {item.trackCount} tracks · {item.playCount} plays
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="gptdj-modal-actions">
              <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={() => setNeteaseImportOpen(false)} type="button">
                {text.neteaseImportCancel}
              </button>
              <button
                className="gptdj-tool-btn gptdj-tool-btn-compact"
                disabled={neteaseImportSubmitting}
                onClick={() => void startSelectedNeteaseSync()}
                type="button"
              >
                {text.neteaseImportConfirm}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {neteaseCookieLoginOpen ? (
        <div className="gptdj-modal-backdrop" role="presentation">
          <div aria-modal="true" className="gptdj-modal-card" role="dialog">
            <div className="gptdj-modal-head">
              <div>
                <p className="gptdj-side-eyebrow">{text.neteaseTitle}</p>
                <h3 className="gptdj-modal-title">{text.neteaseCookieTitle}</h3>
                <p className="theme-text-secondary text-sm leading-7">{text.neteaseCookieHint}</p>
              </div>
            </div>

            <div className="gptdj-cookie-login-body">
              <textarea
                className="radio-input gptdj-cookie-textarea"
                onChange={(event) => setNeteaseCookieInput(event.target.value)}
                placeholder={String(text.neteaseCookiePlaceholder)}
                rows={6}
                value={neteaseCookieInput}
              />
            </div>

            <div className="gptdj-modal-actions">
              <button
                className="gptdj-tool-btn gptdj-tool-btn-compact"
                onClick={() => setNeteaseCookieLoginOpen(false)}
                type="button"
              >
                {text.neteaseCookieCancel}
              </button>
              <button
                className="gptdj-tool-btn gptdj-tool-btn-compact"
                disabled={neteaseCookieSubmitting}
                onClick={() => void submitNeteaseCookieLogin()}
                type="button"
              >
                {text.neteaseCookieSubmit}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
