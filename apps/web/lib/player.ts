import type { Language, PlaybackMode } from "../types/app";
import type { ChatApiResponse } from "../types/chat";
import type { QueueItem } from "../types/player";

export const formatPlaybackTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "00:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);

  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
};

export const formatDurationMs = (durationMs: number) => {
  return formatPlaybackTime(Math.max(0, durationMs) / 1000);
};

export const resolveQueueNavigationIndex = ({
  mode,
  currentIndex,
  queueLength,
  direction
}: {
  mode: PlaybackMode;
  currentIndex: number;
  queueLength: number;
  direction: "next" | "previous";
}) => {
  if (queueLength <= 1) {
    return 0;
  }

  if (mode === "shuffle") {
    let nextIndex = currentIndex;

    while (nextIndex === currentIndex) {
      nextIndex = Math.floor(Math.random() * queueLength);
    }

    return nextIndex;
  }

  if (direction === "previous") {
    return (currentIndex - 1 + queueLength) % queueLength;
  }

  return (currentIndex + 1) % queueLength;
};

export const getPlayerAudioUrl = (audioUrl: string, audioProxyPath: string) => {
  if (!audioUrl) {
    return "";
  }

  if (audioUrl.startsWith("/")) {
    return audioUrl;
  }

  return `${audioProxyPath}?url=${encodeURIComponent(audioUrl)}`;
};

export const hasPlayableAudio = (item?: QueueItem | null) => Boolean(item?.audioUrl);

export const buildTrackAudioProxyUrl = (sourceTrackId: string, sessionId: string, audioProxyPath: string) => {
  if (!sessionId) {
    return "";
  }

  return `${audioProxyPath}?trackId=${encodeURIComponent(sourceTrackId)}&sessionId=${encodeURIComponent(sessionId)}`;
};

export const mapPlannedTracksToQueue = (
  tracks: NonNullable<ChatApiResponse["plan"]>["tracks"],
  language: Language,
  audioProxyPath: string,
  sessionId: string
): QueueItem[] => {
  return tracks.map((track, index) => ({
    id: String(track.sourceTrackId),
    title: track.title,
    artist: track.artist || (language === "zh" ? "\u672a\u77e5\u827a\u672f\u5bb6" : "Unknown artist"),
    duration: formatDurationMs(track.durationMs),
    state:
      index === 0
        ? language === "zh"
          ? "\u64ad\u653e\u4e2d"
          : "Playing"
        : language === "zh"
          ? "\u5df2\u5165\u961f"
          : "Queued",
    audioUrl: buildTrackAudioProxyUrl(String(track.sourceTrackId), sessionId, audioProxyPath)
  }));
};
