"use client";

import { useEffect, useRef, useState } from "react";
import { AppHeader } from "../components/app-header";
import { ChatPanel } from "../components/chat-panel";
import { NeteaseAccountMenu, NeteaseModals, NeteaseSidebar } from "../components/netease-panel";
import { PlayerPanel } from "../components/player-panel";
import { useChat } from "../hooks/use-chat";
import { useNetease } from "../hooks/use-netease";
import { usePlayer } from "../hooks/use-player";
import {
  getHistoryHintText,
  getLanguageToggleLabel,
  getNeteasePanelLabels,
  getOnAirLabel,
  getPlaybackModeLabel,
  getRemoveFromQueueLabel
} from "../lib/home";
import { formatPlaybackTime as formatPlaybackTimeValue } from "../lib/player";
import { copy, playbackModeOrder, storageKeys } from "../lib/copy";
import { initialChat } from "../lib/default-chat";
import { createUiMessage as createUiMessageValue } from "../lib/chat";
import { getNeteaseSessionHeaders as getNeteaseSessionHeadersValue } from "../lib/netease";
import { formatClockDate, formatClockTime, formatClockWeekday } from "../lib/time";
import type { Language, ThemeMode } from "../types/app";
import type { ChatRole, ChatSuggestionTrack, ChatUiMessage } from "../types/chat";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";
const neteaseSessionCookieName = "gptdj_netease_session";
const audioProxyPath = "/api/audio";

const formatPlaybackTime = (seconds: number) => formatPlaybackTimeValue(seconds);
const getNeteaseSessionHeaders = () => getNeteaseSessionHeadersValue(neteaseSessionCookieName);

export default function HomePage() {
  const chatStageRef = useRef<HTMLDivElement>(null);
  const [language, setLanguage] = useState<Language>("zh");
  const [theme, setTheme] = useState<ThemeMode>("night");
  const [clockNow, setClockNow] = useState(() => new Date());
  const [addedSuggestionKeys, setAddedSuggestionKeys] = useState<string[]>([]);
  const {
    applyAssistantPlan,
    currentPlaybackTime,
    currentTrack,
    currentTrackIndex,
    cyclePlaybackMode,
    handleNextTrack,
    handlePreviousTrack,
    handleVolumeChange,
    isPlaying,
    playbackMode,
    playPersistedPlaylistTrack,
    playerError,
    playerQueueSourcePlaylistId,
    playTrackAtIndex,
    queue,
    removeQueueItem,
    resetPlayerState,
    togglePlayback,
    trackDurationSeconds,
    volume,
    waveformRef
  } = usePlayer({
    audioProxyPath,
    cookieName: neteaseSessionCookieName,
    noPlayableAudioMessage: String(copy[language].noPlayableAudio),
    playbackModeOrder,
    queueStateLiveLabel: String(copy[language].queueStateLive),
    queueStateQueuedLabel: String(copy[language].queueStateQueued),
    storageKeys: {
      playbackMode: storageKeys.playbackMode,
      volume: storageKeys.volume
    }
  });
  const {
    loadPlaylistTracks,
    logoutNetease,
    neteaseAvailablePlaylists,
    neteaseCookieInput,
    neteaseCookieLoginOpen,
    neteaseCookieSubmitting,
    neteaseError,
    neteaseImportOpen,
    neteaseImportSelection,
    neteaseImportSubmitting,
    neteaseLibrarySummary,
    neteaseLoading,
    neteasePlaylists,
    neteaseProfile,
    neteaseQrImage,
    neteaseQrVisible,
    neteaseStatus,
    neteaseSyncInProgress,
    playlistTracksLoading,
    selectedPlaylistId,
    selectedPlaylistTitle,
    selectedPlaylistTracks,
    setNeteaseCookieInput,
    setNeteaseCookieLoginOpen,
    setNeteaseImportOpen,
    setNeteaseImportSelection,
    startNeteaseQrLogin,
    startSelectedNeteaseSync,
    submitNeteaseCookieLogin,
    toggleNeteaseImportSelection
  } = useNetease({
    apiBaseUrl,
    cookieName: neteaseSessionCookieName,
    language,
    onResetPlayer: resetPlayerState
  });

  const createUiMessage = (
    role: ChatRole,
    messageLanguage: Language,
    body: string,
    id: string,
    suggestions?: ChatSuggestionTrack[],
    time?: string
  ): ChatUiMessage =>
    createUiMessageValue({
      assistantAvatar: "GJ",
      assistantMeta: String(copy[messageLanguage].assistantMeta),
      avatarImageUrl: role === "user" ? neteaseProfile?.avatarUrl : undefined,
      body,
      id,
      language: messageLanguage,
      role,
      suggestions,
      time,
      userMeta: String(copy[messageLanguage].userMeta),
      zhUserAvatar: "我"
    });

  const text = copy[language];
  const sendingMessageValue = createUiMessage("assistant", language, String(text.sending), "sending");
  const {
    chatError,
    chatInput,
    chatMessages,
    chatStarted,
    isSending,
    loadingVoiceMessageId,
    setChatInput,
    setChatMessages,
    speakingMessageId,
    speakAssistantMessage,
    submitChat,
    ttsAutoEnabled,
    setTtsAutoEnabled
  } = useChat({
    apiBaseUrl,
    chatErrorMessage: String(text.chatError),
    createMessage: createUiMessage,
    getHeaders: getNeteaseSessionHeaders,
    initialMessages: initialChat[language],
    language,
    libraryContext: {
      currentPlaybackTime: formatPlaybackTime(currentPlaybackTime),
      currentTrack: currentTrack
        ? {
            title: currentTrack.title,
            artist: currentTrack.artist,
            duration: currentTrack.duration,
            isPlaying
          }
        : undefined,
      queue
      },
      onApplyAssistantPlan: applyAssistantPlan,
      sendingMessage: sendingMessageValue,
      storageKeyChatSession: storageKeys.chatSession,
      storageKeyTtsAuto: storageKeys.ttsAuto
    });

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
  }, [setChatMessages]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = language;
    window.localStorage.setItem(storageKeys.language, language);
    window.localStorage.setItem(storageKeys.theme, theme);

    if (!chatStarted) {
      setChatMessages(initialChat[language]);
    }
  }, [chatStarted, language, theme, setChatMessages]);

  useEffect(() => {
    setAddedSuggestionKeys([]);
  }, [language]);

  useEffect(() => {
    if (!neteaseProfile?.avatarUrl) {
      return;
    }

    setChatMessages((current) =>
      current.map((message) =>
        message.role === "user" ? { ...message, avatarImageUrl: neteaseProfile.avatarUrl } : message
      )
    );
  }, [neteaseProfile?.avatarUrl, setChatMessages]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockNow(new Date());
    }, 1000);

    return () => {
      window.clearInterval(timer);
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

  const playbackModeLabel = getPlaybackModeLabel(language, playbackMode);
  const neteasePanelLabels = getNeteasePanelLabels(language);
  const suggestionActionLabel = language === "zh" ? "加入播放列表" : "Add to queue";
  const suggestionAddedLabel = language === "zh" ? "已加入" : "Added";
  const suggestionAddAllLabel = language === "zh" ? "全部加入" : "Add all";
  const suggestionAddedAllLabel = language === "zh" ? "已全部加入" : "All added";
  const getSuggestionKey = (messageId: string, trackId: string) => `${messageId}:${trackId}`;
  const isSuggestionAdded = (messageId: string, trackId: string) =>
    addedSuggestionKeys.includes(getSuggestionKey(messageId, trackId));
  const areAllSuggestionsAdded = (message: ChatUiMessage) => {
    const suggestions = message.suggestions || [];

    return suggestions.length > 0 && suggestions.every((track) => isSuggestionAdded(message.id, track.sourceTrackId));
  };

  const markSuggestionsAdded = (messageId: string, tracks: ChatSuggestionTrack[]) => {
    setAddedSuggestionKeys((current) => {
      const next = new Set(current);

      for (const track of tracks) {
        next.add(getSuggestionKey(messageId, track.sourceTrackId));
      }

      return Array.from(next);
    });
  };

  const appendSuggestionsToQueue = (messageId: string, tracks: ChatSuggestionTrack[]) => {
    if (!tracks.length) {
      return;
    }

    applyAssistantPlan(
      {
        mode: "append_queue",
        title: "",
        reason: "",
        tracks
      },
      language
    );

    markSuggestionsAdded(messageId, tracks);
  };

  return (
    <main className="theme-app relative min-h-screen overflow-hidden">
      <div className="theme-atmosphere pointer-events-none absolute inset-0" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1320px] flex-col px-0 py-0 sm:px-4 sm:py-4 lg:px-6 lg:py-6">
        <section className="radio-shell flex min-h-screen flex-col overflow-hidden sm:min-h-[calc(100vh-2rem)]">
          <AppHeader
            accountSlot={
              <NeteaseAccountMenu
                labels={neteasePanelLabels}
                logoutNetease={logoutNetease}
                neteaseAvailablePlaylists={neteaseAvailablePlaylists}
                neteaseError={neteaseError}
                neteaseLibrarySummary={neteaseLibrarySummary}
                neteaseLoading={neteaseLoading}
                neteaseProfile={neteaseProfile}
                neteaseQrImage={neteaseQrImage}
                neteaseQrVisible={neteaseQrVisible}
                neteaseStatus={neteaseStatus}
                onOpenCookieLogin={() => setNeteaseCookieLoginOpen(true)}
                onOpenImport={() => setNeteaseImportOpen(true)}
                onStartNeteaseQrLogin={startNeteaseQrLogin}
              />
            }
            darkLabel={String(text.dark)}
            language={language}
            lightLabel={String(text.light)}
            onlineLabel={String(text.online)}
            onSetLanguage={setLanguage}
            onSetTheme={setTheme}
            theme={theme}
            title={String(text.title)}
            zhLabel={getLanguageToggleLabel("zh")}
          />

          <div className="gptdj-grid flex-1">
            <div className="gptdj-main-column">
              <PlayerPanel
                clockDate={formatClockDate(clockNow, language)}
                clockTime={formatClockTime(clockNow)}
                clockWeekday={formatClockWeekday(clockNow, language)}
                currentArtist={currentTrack?.artist || ""}
                currentArtistTag={currentTrack?.artist ? currentTrack.artist.toUpperCase() : ""}
                currentPlaybackTime={formatPlaybackTime(currentPlaybackTime)}
                currentTitle={currentTrack?.title || String(text.noData)}
                currentTrackIndex={currentTrackIndex}
                isPlaying={isPlaying}
                nextLabel="Next"
                noDataLabel={String(text.noData)}
                onAirLabel={getOnAirLabel(language)}
                onCyclePlaybackMode={cyclePlaybackMode}
                onNextTrack={handleNextTrack}
                onPlayTrackAtIndex={playTrackAtIndex}
                onPreviousTrack={handlePreviousTrack}
                onRemoveQueueItem={removeQueueItem}
                onTogglePlayback={togglePlayback}
                onVolumeChange={handleVolumeChange}
                pauseLabel="Pause"
                playLabel="Play"
                playbackMode={playbackMode}
                playbackModeAriaLabel={playbackModeLabel}
                playbackModeLabel={String(text.playbackMode)}
                playerError={playerError}
                previousLabel="Previous"
                queue={queue}
                queueCountText={`${queue.length} Tracks`}
                queueLabel={String(text.queueLabel)}
                removeFromQueueLabel={getRemoveFromQueueLabel(language)}
                statusLabel={isPlaying ? String(text.queueStateLive) : String(text.nowPlaying)}
                trackDuration={formatPlaybackTime(trackDurationSeconds || 0)}
                volume={volume}
                volumeLabel="Volume"
                waveformRef={waveformRef}
              />

              <ChatPanel
                areAllSuggestionsAdded={areAllSuggestionsAdded}
                chatError={chatError}
                chatInput={chatInput}
                chatMessages={chatMessages}
                chatStageRef={chatStageRef}
                historyHintText={getHistoryHintText(language)}
                inputPlaceholder={String(text.inputPlaceholder)}
                isSending={isSending}
                isSuggestionAdded={isSuggestionAdded}
                loadingVoiceMessageId={loadingVoiceMessageId}
                onAddAllSuggestions={(message) =>
                  appendSuggestionsToQueue(
                    message.id,
                    (message.suggestions || []).filter((track) => !isSuggestionAdded(message.id, track.sourceTrackId))
                  )
                }
                onAddSuggestion={(messageId, track) => appendSuggestionsToQueue(messageId, [track])}
                onChangeChatInput={(event) => setChatInput(event.target.value)}
                onChatInputKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing) {
                    return;
                  }

                  if (event.ctrlKey) {
                    return;
                  }

                  event.preventDefault();

                  if (!isSending && chatInput.trim()) {
                    void submitChat();
                  }
                }}
                onSubmitChat={(event) => {
                  event.preventDefault();
                  void submitChat();
                }}
                onToggleTtsAuto={() => setTtsAutoEnabled((current) => !current)}
                onVoiceAction={speakAssistantMessage}
                sendLabel={String(text.sendLabel)}
                suggestionActionLabel={suggestionActionLabel}
                suggestionAddAllLabel={suggestionAddAllLabel}
                suggestionAddedAllLabel={suggestionAddedAllLabel}
                suggestionAddedLabel={suggestionAddedLabel}
                sendingMessage={sendingMessageValue}
                speakingMessageId={speakingMessageId}
                ttsAutoEnabled={ttsAutoEnabled}
                voiceAutoLabel={String(text.voiceAuto)}
                voicePlayLabel={String(text.voicePlay)}
                voiceStopLabel={String(text.voiceStop)}
              />
            </div>

            <NeteaseSidebar
              currentTrackId={currentTrack?.id}
              labels={neteasePanelLabels}
              loadPlaylistTracks={loadPlaylistTracks}
              neteasePlaylists={neteasePlaylists}
              neteaseSyncInProgress={neteaseSyncInProgress}
              onPlayPersistedPlaylistTrack={playPersistedPlaylistTrack}
              playerQueueSourcePlaylistId={playerQueueSourcePlaylistId}
              playlistTracksLoading={playlistTracksLoading}
              selectedPlaylistId={selectedPlaylistId}
              selectedPlaylistTitle={selectedPlaylistTitle}
              selectedPlaylistTracks={selectedPlaylistTracks}
            />
          </div>
        </section>
      </div>

      <NeteaseModals
        labels={neteasePanelLabels}
        neteaseAvailablePlaylists={neteaseAvailablePlaylists}
        neteaseCookieInput={neteaseCookieInput}
        neteaseCookieLoginOpen={neteaseCookieLoginOpen}
        neteaseCookieSubmitting={neteaseCookieSubmitting}
        neteaseImportOpen={neteaseImportOpen}
        neteaseImportSelection={neteaseImportSelection}
        neteaseImportSubmitting={neteaseImportSubmitting}
        onClearImports={() => setNeteaseImportSelection([])}
        onCloseCookieLogin={() => setNeteaseCookieLoginOpen(false)}
        onCloseImport={() => setNeteaseImportOpen(false)}
        onCookieInputChange={(event) => setNeteaseCookieInput(event.target.value)}
        onSelectAllImports={() => setNeteaseImportSelection(neteaseAvailablePlaylists.map((item) => item.id))}
        onSubmitCookieLogin={submitNeteaseCookieLogin}
        onSubmitImport={startSelectedNeteaseSync}
        onToggleImportSelection={toggleNeteaseImportSelection}
      />
    </main>
  );
}
