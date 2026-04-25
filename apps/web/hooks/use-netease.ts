"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { clearBrowserCookie, getBrowserCookie, setBrowserCookie } from "../lib/browser";
import { copy } from "../lib/copy";
import { formatNeteaseUiError, getNeteaseSessionHeaders, isNeteaseSessionError } from "../lib/netease";
import type { Language } from "../types/app";
import type {
  NeteaseLoginStatusResponse,
  NeteasePlaylist,
  NeteasePlaylistsResponse,
  NeteaseQrCheckResponse,
  NeteaseQrStartResponse,
  NeteaseSessionRestoreResponse,
  NeteaseSyncJobResponse,
  NeteaseSyncStartResponse,
  NeteaseSyncWarning,
  PersistedPlaylistTrack,
  PersistedPlaylistTracksResponse
} from "../types/netease";

type UseNeteaseOptions = {
  apiBaseUrl: string;
  cookieName: string;
  language: Language;
  onResetPlayer: () => void;
};

const buildSyncWarningMessage = (language: Language, prefix: string, warnings: NeteaseSyncWarning[]) => {
  if (warnings.length === 0) {
    return "";
  }

  const playlistNames = warnings
    .slice(0, 2)
    .map((item) => item.playlistName)
    .join(language === "zh" ? "\u3001" : ", ");

  if (warnings.length > 2) {
    return language === "zh"
      ? `${prefix} ${playlistNames} \u7b49 ${warnings.length} \u4e2a\u6b4c\u5355`
      : `${prefix} ${playlistNames} and ${warnings.length - 2} more playlists`;
  }

  return `${prefix} ${playlistNames}`;
};

export function useNetease({ apiBaseUrl, cookieName, language, onResetPlayer }: UseNeteaseOptions) {
  const text = copy[language];
  const onResetPlayerRef = useRef(onResetPlayer);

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

  const neteaseSyncInProgress = Boolean(neteaseSyncJobId);
  const neteaseLibrarySummary = useMemo(() => {
    if (!neteaseSyncSummary) {
      return "";
    }

    return language === "zh"
      ? `${String(text.neteaseLibrarySummary)} ${neteaseSyncSummary.playlistCount} \u4e2a\u6b4c\u5355\uff0c${neteaseSyncSummary.trackCount} \u9996\u6b4c\u66f2`
      : `${String(text.neteaseLibrarySummary)} ${neteaseSyncSummary.playlistCount} playlists, ${neteaseSyncSummary.trackCount} tracks`;
  }, [language, neteaseSyncSummary, text.neteaseLibrarySummary]);

  useEffect(() => {
    onResetPlayerRef.current = onResetPlayer;
  }, [onResetPlayer]);

  const resetNeteaseSessionState = (options?: { clearCookie?: boolean }) => {
    if (options?.clearCookie) {
      clearBrowserCookie(cookieName);
    }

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
    onResetPlayerRef.current();
  };

  const restoreNeteaseSession = async (sessionId: string) => {
    const response = await fetch(`${apiBaseUrl}/api/netease/session/${sessionId}`, {
      headers: getNeteaseSessionHeaders(cookieName)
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
      setBrowserCookie(cookieName, data.sessionId, 60 * 60 * 24 * 30);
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
      setNeteaseError(buildSyncWarningMessage(language, String(text.neteasePartialSync), data.syncJob.warnings));
      return;
    }

    if (data.syncJob?.phase === "saving") {
      setNeteaseStatus(String(text.neteaseSavingLibrary));
      setNeteaseError("");
      return;
    }

    if (data.syncJob) {
      setNeteaseStatus(`${String(text.neteaseSyncingProgress)} ${data.syncJob.processedPlaylists}/${data.syncJob.totalPlaylists}`);
      setNeteaseError("");
      return;
    }

    setNeteaseStatus(String(text.neteaseImportReady));
    setNeteaseError("");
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
          ...getNeteaseSessionHeaders(cookieName)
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
      setNeteaseError(formatNeteaseUiError(language, "sync", error instanceof Error ? error.message : undefined));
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
    resetNeteaseSessionState({ clearCookie: true });
    setNeteaseQrVisible(true);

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
      setNeteaseError(formatNeteaseUiError(language, "connect", error instanceof Error ? error.message : undefined));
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
        headers: getNeteaseSessionHeaders(cookieName)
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
        const sessionId = getBrowserCookie(cookieName);

        if (sessionId) {
          try {
            await restoreNeteaseSession(sessionId);

            const retryResponse = await fetch(`${apiBaseUrl}/api/library/playlists/${sourcePlaylistId}/tracks`, {
              headers: getNeteaseSessionHeaders(cookieName)
            });
            const retryData = (await retryResponse.json()) as PersistedPlaylistTracksResponse;

            if (!retryResponse.ok || !retryData.ok || !retryData.playlist || !retryData.tracks) {
              throw new Error(retryData.error || "Failed to load playlist tracks");
            }

            setSelectedPlaylistId(sourcePlaylistId);
            setSelectedPlaylistTitle(retryData.playlist.title || title);
            setSelectedPlaylistTracks(retryData.tracks);
            return;
          } catch (restoreError) {
            if (isNeteaseSessionError(restoreError instanceof Error ? restoreError.message : undefined)) {
              resetNeteaseSessionState({ clearCookie: true });
            }
          }
        } else {
          resetNeteaseSessionState({ clearCookie: true });
        }
      }

      setNeteaseError(formatNeteaseUiError(language, "tracks", rawMessage));
    } finally {
      setPlaylistTracksLoading(false);
    }
  };

  const logoutNetease = async () => {
    const sessionId = getBrowserCookie(cookieName);

    if (sessionId) {
      try {
        await fetch(`${apiBaseUrl}/api/netease/session/${sessionId}`, {
          method: "DELETE",
          headers: getNeteaseSessionHeaders(cookieName)
        });
      } catch {
        // Ignore network failures here and still clear local state.
      }
    }

    resetNeteaseSessionState({ clearCookie: true });
  };

  useEffect(() => {
    const sessionId = getBrowserCookie(cookieName);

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
          resetNeteaseSessionState({ clearCookie: true });
        }
      }
    };

    void restoreSession();

    return () => {
      cancelled = true;
    };
  }, [cookieName, text.neteaseConnected, text.neteaseSyncingProgress]);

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
          setNeteaseError(formatNeteaseUiError(language, "sync", error instanceof Error ? error.message : undefined));
          setNeteaseStatus("");
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
  }, [language, neteaseCookie]);

  useEffect(() => {
    if (!neteaseSyncJobId) {
      return;
    }

    let cancelled = false;
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`${apiBaseUrl}/api/netease/sync-jobs/${neteaseSyncJobId}`, {
          headers: getNeteaseSessionHeaders(cookieName)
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
          const sessionId = getBrowserCookie(cookieName);

          if (sessionId) {
            try {
              await restoreNeteaseSession(sessionId);
            } catch {
              // Ignore refresh failures here and keep the completed sync status visible.
            }
          }

          setNeteaseStatus(String(text.neteaseConnected));
          setNeteaseError(buildSyncWarningMessage(language, String(text.neteasePartialSync), data.job.warnings));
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
          setNeteaseError(formatNeteaseUiError(language, "sync", error instanceof Error ? error.message : undefined));
        }
      }
    }, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    apiBaseUrl,
    cookieName,
    language,
    neteaseSyncJobId,
    text.neteaseConnected,
    text.neteasePartialSync,
    text.neteaseSavingLibrary,
    text.neteaseSyncFailed,
    text.neteaseSyncingProgress
  ]);

  return {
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
    neteaseKey,
    neteaseLibrarySummary,
    neteaseLoading,
    neteasePlaylists,
    neteaseProfile,
    neteaseQrImage,
    neteaseQrVisible,
    neteaseStatus,
    neteaseSyncInProgress,
    neteaseSyncJobId,
    neteaseSyncSummary,
    neteaseSyncWarnings,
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
  };
}
