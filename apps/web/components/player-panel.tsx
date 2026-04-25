"use client";

import type { RefObject } from "react";
import type { PlaybackMode } from "../types/app";
import type { QueueItem } from "../types/player";

type PlayerPanelProps = {
  clockTime: string;
  clockWeekday: string;
  clockDate: string;
  onAirLabel: string;
  isPlaying: boolean;
  statusLabel: string;
  currentArtistTag?: string;
  currentTitle: string;
  currentArtist: string;
  previousLabel: string;
  playLabel: string;
  pauseLabel: string;
  nextLabel: string;
  volumeLabel: string;
  playbackModeLabel: string;
  playbackModeAriaLabel: string;
  playbackMode: PlaybackMode;
  onPreviousTrack: () => void;
  onTogglePlayback: () => void | Promise<void>;
  onNextTrack: () => void;
  onCyclePlaybackMode: () => void;
  volume: number;
  onVolumeChange: (value: number) => void;
  queueCountText: string;
  currentPlaybackTime: string;
  trackDuration: string;
  waveformRef: RefObject<HTMLDivElement>;
  playerError: string;
  queueLabel: string;
  queue: QueueItem[];
  currentTrackIndex: number;
  onPlayTrackAtIndex: (index: number) => void;
  onRemoveQueueItem: (index: number) => void;
  removeFromQueueLabel: string;
  noDataLabel: string;
};

const PlaybackModeIcon = ({ mode }: { mode: PlaybackMode }) => {
  if (mode === "single") {
    return (
      <svg aria-hidden="true" className="gptdj-mode-icon" viewBox="0 0 24 24">
        <path
          d="M7 7h9a4 4 0 0 1 4 4v1"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M18 5l2 2-2 2"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M17 17H8a4 4 0 0 1-4-4v-1"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M6 19l-2-2 2-2"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <text fill="currentColor" fontSize="7" fontWeight="700" x="11.4" y="13.2">
          1
        </text>
      </svg>
    );
  }

  if (mode === "shuffle") {
    return (
      <svg aria-hidden="true" className="gptdj-mode-icon" viewBox="0 0 24 24">
        <path
          d="M4 7h4l8 10h4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M18 5l2 2-2 2"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M4 17h4l3-4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M14 11l2-2h4"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="M18 15l2 2-2 2"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" className="gptdj-mode-icon" viewBox="0 0 24 24">
      <path
        d="M7 7h9a4 4 0 0 1 4 4v1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M18 5l2 2-2 2"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M17 17H8a4 4 0 0 1-4-4v-1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="M6 19l-2-2 2-2"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
};

export function PlayerPanel({
  clockTime,
  clockWeekday,
  clockDate,
  onAirLabel,
  isPlaying,
  statusLabel,
  currentArtistTag,
  currentTitle,
  currentArtist,
  previousLabel,
  playLabel,
  pauseLabel,
  nextLabel,
  volumeLabel,
  playbackModeLabel,
  playbackModeAriaLabel,
  playbackMode,
  onPreviousTrack,
  onTogglePlayback,
  onNextTrack,
  onCyclePlaybackMode,
  volume,
  onVolumeChange,
  queueCountText,
  currentPlaybackTime,
  trackDuration,
  waveformRef,
  playerError,
  queueLabel,
  queue,
  currentTrackIndex,
  onPlayTrackAtIndex,
  onRemoveQueueItem,
  removeFromQueueLabel,
  noDataLabel
}: PlayerPanelProps) {
  return (
    <section className="theme-divider player-zone px-4 py-5 sm:px-6 lg:px-8">
      <div className="gptdj-player-card">
        <div className="gptdj-player-main">
          <div className="gptdj-player-content">
            <div className="gptdj-player-topbar">
              <div className="gptdj-player-clock">
                <div className="gptdj-player-clock-time-wrap">
                  <div className="gptdj-player-clock-eq" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="gptdj-player-clock-time">{clockTime}</div>
                </div>
                <p className="gptdj-player-clock-weekday">{clockWeekday}</p>
                <p className="gptdj-player-clock-date">{clockDate}</p>
                <div className="gptdj-player-clock-status">
                  <span className="gptdj-player-clock-dot" />
                  <span>{onAirLabel}</span>
                </div>
              </div>

              <div className="min-w-0 gptdj-player-meta">
                <div className="gptdj-player-topline">
                  <div className="gptdj-player-track-badge">
                    <span
                      aria-hidden="true"
                      className={`gptdj-player-status-wave ${isPlaying ? "gptdj-player-status-wave-active" : ""}`}
                    >
                      <span />
                      <span />
                      <span />
                      <span />
                    </span>
                    <div className="gptdj-player-track-copy">
                      <p className="gptdj-player-track-name">
                        <span>{currentTitle}</span>
                        {(currentArtistTag || currentArtist) ? <span className="gptdj-player-track-separator"> - </span> : null}
                        {(currentArtistTag || currentArtist) ? (
                          <span className="gptdj-player-track-inline-artist">{currentArtistTag || currentArtist}</span>
                        ) : null}
                      </p>
                      <p className="gptdj-player-track-state">{statusLabel}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="gptdj-player-actions">
                <div className="gptdj-player-controls-wrap">
                  <div className="gptdj-player-controls">
                    <button aria-label={previousLabel} className="control-btn" onClick={onPreviousTrack} type="button">
                      <span className="player-icon player-icon-prev" />
                    </button>
                    <button
                      aria-label={isPlaying ? pauseLabel : playLabel}
                      className="control-btn control-btn-primary"
                      onClick={() => void onTogglePlayback()}
                      type="button"
                    >
                      <span className={`player-icon ${isPlaying ? "player-icon-pause" : "player-icon-play"}`} />
                    </button>
                    <button aria-label={nextLabel} className="control-btn" onClick={onNextTrack} type="button">
                      <span className="player-icon player-icon-next" />
                    </button>
                  </div>
                  <button
                    aria-label={playbackModeAriaLabel}
                    className="control-btn gptdj-playback-mode-btn"
                    onClick={onCyclePlaybackMode}
                    title={`${playbackModeLabel}: ${playbackModeAriaLabel}`}
                    type="button"
                  >
                    <PlaybackModeIcon mode={playbackMode} />
                  </button>
                  <label className="gptdj-volume-control" aria-label={volumeLabel}>
                    <span className="gptdj-volume-label theme-text-subtle">VOL</span>
                    <input
                      className="gptdj-volume-slider"
                      max="1"
                      min="0"
                      onChange={(event) => onVolumeChange(Number(event.target.value))}
                      step="0.01"
                      type="range"
                      value={volume}
                    />
                  </label>
                </div>
                <div className="gptdj-player-queuecount theme-text-subtle">{queueCountText}</div>
              </div>
            </div>

            <div className="player-progress">
              <div className="gptdj-player-timebar theme-text-subtle flex items-center justify-between text-[11px] uppercase tracking-[0.25em]">
                <span>{currentPlaybackTime}</span>
                <span>{trackDuration}</span>
              </div>
              <div className="gptdj-waveform-shell">
                <div ref={waveformRef} aria-label="Audio waveform" className="gptdj-waveform" />
              </div>
              {playerError ? <p className="gptdj-player-error">{playerError}</p> : null}
            </div>
          </div>
        </div>

        <aside className="gptdj-playlist-panel">
          <div className="gptdj-queue-head">
            <p className="theme-text-subtle text-[11px] uppercase tracking-[0.28em]">{queueLabel}</p>
            <p className="theme-text-subtle text-[11px] uppercase tracking-[0.24em]">{queueCountText}</p>
          </div>
          <div className="queue-list">
            {queue.length > 0 ? (
              queue.map((item, index) => (
                <div
                  key={`${item.id || item.title}-${index}`}
                  className={`queue-item gptdj-queue-item ${index === currentTrackIndex ? "gptdj-queue-item-active" : ""}`}
                >
                  <button className="gptdj-queue-main" onClick={() => onPlayTrackAtIndex(index)} type="button">
                    <div className="gptdj-queue-index">{index === currentTrackIndex ? "▶" : String(index + 1)}</div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="theme-text-secondary truncate text-xs">{item.artist}</p>
                    </div>
                    <span className="block theme-text-muted text-xs">{item.duration}</span>
                  </button>
                  <button
                    aria-label={removeFromQueueLabel}
                    className="gptdj-queue-remove"
                    onClick={() => onRemoveQueueItem(index)}
                    type="button"
                  >
                    ×
                  </button>
                </div>
              ))
            ) : (
              <article className="gptdj-side-card">
                <div className="min-w-0">
                  <p className="theme-text-secondary text-xs leading-6">{noDataLabel}</p>
                </div>
              </article>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
