"use client";

import { useEffect, useRef, useState } from "react";
import WaveSurfer from "wavesurfer.js";
import { getBrowserCookie } from "../lib/browser";
import {
  buildTrackAudioProxyUrl,
  formatDurationMs,
  getPlayerAudioUrl,
  hasPlayableAudio,
  mapPlannedTracksToQueue,
  resolveQueueNavigationIndex
} from "../lib/player";
import type { PlaybackMode } from "../types/app";
import type { ChatApiResponse } from "../types/chat";
import type { PersistedPlaylistTrack } from "../types/netease";
import type { QueueItem } from "../types/player";

type UsePlayerOptions = {
  audioProxyPath: string;
  cookieName: string;
  noPlayableAudioMessage: string;
  playbackModeOrder: PlaybackMode[];
  queueStateLiveLabel: string;
  queueStateQueuedLabel: string;
  storageKeys: {
    playbackMode: string;
    volume: string;
  };
};

const playerLoadErrorMessage = {
  en: "The player could not load this track right now. Please try again later.",
  zh: "\u64ad\u653e\u5668\u6682\u65f6\u65e0\u6cd5\u52a0\u8f7d\u8fd9\u9996\u6b4c\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5\u3002"
};

const unknownArtistLabel = {
  en: "Unknown artist",
  zh: "\u672a\u77e5\u827a\u672f\u5bb6"
};

export function usePlayer({
  audioProxyPath,
  cookieName,
  noPlayableAudioMessage,
  playbackModeOrder,
  queueStateLiveLabel,
  queueStateQueuedLabel,
  storageKeys
}: UsePlayerOptions) {
  const waveformRef = useRef<HTMLDivElement>(null);
  const waveSurferRef = useRef<WaveSurfer | null>(null);
  const waveIsReadyRef = useRef(false);
  const shouldAutoPlayRef = useRef(false);
  const pendingTrackStartRef = useRef(false);
  const queueLengthRef = useRef(0);
  const currentTrackIndexRef = useRef(0);
  const isPlayingRef = useRef(false);
  const playbackModeRef = useRef<PlaybackMode>("loop");
  const [playerQueue, setPlayerQueue] = useState<QueueItem[]>([]);
  const [playerQueueSourcePlaylistId, setPlayerQueueSourcePlaylistId] = useState<string | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>("loop");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentPlaybackTime, setCurrentPlaybackTime] = useState(0);
  const [trackDurationSeconds, setTrackDurationSeconds] = useState(0);
  const [playerError, setPlayerError] = useState("");
  const [volume, setVolume] = useState(0.72);

  const queue = playerQueue;
  const currentTrack = queue[currentTrackIndex] || queue[0];

  useEffect(() => {
    const savedPlaybackMode = window.localStorage.getItem(storageKeys.playbackMode) as PlaybackMode | null;
    const savedVolume = window.localStorage.getItem(storageKeys.volume);
    const parsedVolume = savedVolume ? Number(savedVolume) : NaN;

    if (savedPlaybackMode && playbackModeOrder.includes(savedPlaybackMode)) {
      setPlaybackMode(savedPlaybackMode);
    }

    if (Number.isFinite(parsedVolume)) {
      setVolume(Math.max(0, Math.min(1, parsedVolume)));
    }
  }, [playbackModeOrder, storageKeys.playbackMode, storageKeys.volume]);

  useEffect(() => {
    playbackModeRef.current = playbackMode;
    window.localStorage.setItem(storageKeys.playbackMode, playbackMode);
  }, [playbackMode, storageKeys.playbackMode]);

  useEffect(() => {
    if (currentTrackIndex >= queue.length) {
      setCurrentTrackIndex(0);
    }
  }, [currentTrackIndex, queue.length]);

  useEffect(() => {
    currentTrackIndexRef.current = currentTrackIndex;
  }, [currentTrackIndex]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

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
        pendingTrackStartRef.current = false;
        return;
      }

      void waveSurfer.play().catch(() => {
        pendingTrackStartRef.current = false;
        setIsPlaying(false);
      });
    });

    waveSurfer.on("timeupdate", (currentTime) => {
      setCurrentPlaybackTime(currentTime);
    });

    waveSurfer.on("play", () => {
      pendingTrackStartRef.current = false;
      setIsPlaying(true);
    });

    waveSurfer.on("pause", () => {
      if (pendingTrackStartRef.current) {
        return;
      }

      setIsPlaying(false);
    });

    waveSurfer.on("error", () => {
      waveIsReadyRef.current = false;
      pendingTrackStartRef.current = false;
      setIsPlaying(false);
      setPlayerError(playerLoadErrorMessage.en);
    });

    waveSurfer.on("finish", () => {
      const nextQueueLength = queueLengthRef.current;

      if (!nextQueueLength) {
        setIsPlaying(false);
        return;
      }

      if (playbackModeRef.current === "single") {
        shouldAutoPlayRef.current = true;
        waveSurfer.seekTo(0);
        void waveSurfer.play().catch(() => {
          setIsPlaying(false);
        });
        return;
      }

      shouldAutoPlayRef.current = true;
      setCurrentTrackIndex(
        resolveQueueNavigationIndex({
          mode: playbackModeRef.current,
          currentIndex: currentTrackIndexRef.current,
          queueLength: nextQueueLength,
          direction: "next"
        })
      );
    });

    return () => {
      waveIsReadyRef.current = false;
      shouldAutoPlayRef.current = false;
      pendingTrackStartRef.current = false;
      waveSurfer.destroy();
      waveSurferRef.current = null;
    };
  }, [volume]);

  useEffect(() => {
    const waveSurfer = waveSurferRef.current;

    window.localStorage.setItem(storageKeys.volume, String(volume));

    if (!waveSurfer) {
      return;
    }

    waveSurfer.setVolume(volume);
  }, [storageKeys.volume, volume]);

  useEffect(() => {
    const waveSurfer = waveSurferRef.current;

    if (!waveSurfer) {
      return;
    }

    if (!currentTrack) {
      waveIsReadyRef.current = false;
      shouldAutoPlayRef.current = false;
      pendingTrackStartRef.current = false;
      setCurrentPlaybackTime(0);
      setTrackDurationSeconds(0);
      setIsPlaying(false);
      setPlayerError("");
      return;
    }

    if (!currentTrack.audioUrl) {
      waveIsReadyRef.current = false;
      shouldAutoPlayRef.current = false;
      pendingTrackStartRef.current = false;
      setCurrentPlaybackTime(0);
      setTrackDurationSeconds(0);
      setIsPlaying(false);
      setPlayerError(noPlayableAudioMessage);
      return;
    }

    waveIsReadyRef.current = false;
    shouldAutoPlayRef.current = pendingTrackStartRef.current || isPlayingRef.current;
    setCurrentPlaybackTime(0);
    setTrackDurationSeconds(0);
    setPlayerError("");

    void waveSurfer.load(getPlayerAudioUrl(currentTrack.audioUrl, audioProxyPath)).catch(() => {
      waveIsReadyRef.current = false;
      pendingTrackStartRef.current = false;
      setIsPlaying(false);
      setPlayerError(playerLoadErrorMessage.en);
    });
  }, [audioProxyPath, currentTrack?.audioUrl, noPlayableAudioMessage]);

  useEffect(() => {
    const waveSurfer = waveSurferRef.current;

    if (!waveSurfer || !waveIsReadyRef.current) {
      shouldAutoPlayRef.current = pendingTrackStartRef.current || isPlaying;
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

  const resetPlayerState = () => {
    shouldAutoPlayRef.current = false;
    pendingTrackStartRef.current = false;
    setPlayerQueue([]);
    setPlayerQueueSourcePlaylistId(null);
    setCurrentTrackIndex(0);
    setIsPlaying(false);
    setPlayerError("");
  };

  const playTrackAtIndex = (nextIndex: number) => {
    const nextTrack = queue[nextIndex];
    const canPlay = hasPlayableAudio(nextTrack);

    pendingTrackStartRef.current = canPlay;
    shouldAutoPlayRef.current = canPlay;
    currentTrackIndexRef.current = nextIndex;
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(canPlay);
    setPlayerError(canPlay ? "" : noPlayableAudioMessage);
  };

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

  const cyclePlaybackMode = () => {
    setPlaybackMode((current) => playbackModeOrder[(playbackModeOrder.indexOf(current) + 1) % playbackModeOrder.length]);
  };

  const handlePreviousTrack = () => {
    if (queue.length === 0) {
      return;
    }

    playTrackAtIndex(
      resolveQueueNavigationIndex({
        mode: playbackMode,
        currentIndex: currentTrackIndex,
        queueLength: queue.length,
        direction: "previous"
      })
    );
  };

  const handleNextTrack = () => {
    if (queue.length === 0) {
      return;
    }

    playTrackAtIndex(
      resolveQueueNavigationIndex({
        mode: playbackMode,
        currentIndex: currentTrackIndex,
        queueLength: queue.length,
        direction: "next"
      })
    );
  };

  const handleVolumeChange = (nextVolume: number) => {
    setVolume(Math.max(0, Math.min(1, nextVolume)));
  };

  const mapPersistedTrackToQueueItem = (track: PersistedPlaylistTrack, state: string): QueueItem => ({
    id: String(track.sourceTrackId),
    title: track.title,
    artist: track.artist || unknownArtistLabel.en,
    duration: formatDurationMs(track.durationMs),
    state,
    audioUrl:
      track.playableStatus === "available"
        ? buildTrackAudioProxyUrl(String(track.sourceTrackId), getBrowserCookie(cookieName), audioProxyPath)
        : ""
  });

  const playPersistedPlaylistTrack = (track: PersistedPlaylistTrack, sourcePlaylistId: string) => {
    const queuedItem = mapPersistedTrackToQueueItem(track, queueStateQueuedLabel);
    setPlayerQueueSourcePlaylistId(sourcePlaylistId);
    const existingIndex = playerQueue.findIndex((item) => item.id === queuedItem.id);
    const queueWithoutTrack = existingIndex >= 0 ? playerQueue.filter((item) => item.id !== queuedItem.id) : playerQueue;
    const nextQueue = [queuedItem, ...queueWithoutTrack].map((item, index) => ({
      ...item,
      state: index === 0 ? queueStateLiveLabel : queueStateQueuedLabel
    }));
    const canPlay = hasPlayableAudio(nextQueue[0]);

    pendingTrackStartRef.current = canPlay;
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
      resetPlayerState();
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
      state: index === nextIndex ? queueStateLiveLabel : queueStateQueuedLabel
    }));
    const canPlay = hasPlayableAudio(normalizedQueue[nextIndex]);

    pendingTrackStartRef.current = removeIndex === currentTrackIndex ? canPlay : false;
    shouldAutoPlayRef.current = canPlay;
    setPlayerQueue(normalizedQueue);
    setCurrentTrackIndex(nextIndex);
    setIsPlaying(removeIndex === currentTrackIndex ? canPlay : isPlaying);
    setPlayerError(canPlay ? "" : noPlayableAudioMessage);
  };

  const applyAssistantPlan = (plan: ChatApiResponse["plan"], language: "zh" | "en") => {
    if (!plan?.tracks.length) {
      return;
    }

    if (plan.mode === "replace_queue") {
      const nextQueue = mapPlannedTracksToQueue(plan.tracks, language, audioProxyPath, getBrowserCookie(cookieName));
      const canPlay = hasPlayableAudio(nextQueue[0]);

      setPlayerQueue(nextQueue);
      setPlayerQueueSourcePlaylistId(plan.tracks[0]?.sourcePlaylistId || null);
      pendingTrackStartRef.current = canPlay;
      shouldAutoPlayRef.current = canPlay;
      setCurrentTrackIndex(0);
      setIsPlaying(canPlay);
      setPlayerError(canPlay ? "" : noPlayableAudioMessage);
      return;
    }

    if (plan.mode === "append_queue") {
      const appendedQueue = mapPlannedTracksToQueue(plan.tracks, language, audioProxyPath, getBrowserCookie(cookieName));

      setPlayerQueue((current) => [...current, ...appendedQueue]);

      if (queue.length === 0) {
        const canPlay = hasPlayableAudio(appendedQueue[0]);

        setPlayerQueueSourcePlaylistId(plan.tracks[0]?.sourcePlaylistId || null);
        pendingTrackStartRef.current = canPlay;
        shouldAutoPlayRef.current = canPlay;
        setCurrentTrackIndex(0);
        setIsPlaying(canPlay);
        setPlayerError(canPlay ? "" : noPlayableAudioMessage);
      }
    }
  };

  return {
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
  };
}
