export type NeteaseQrStartResponse = {
  ok: boolean;
  key?: string;
  qrUrl?: string;
  qrImage?: string;
  error?: string;
};

export type NeteaseQrCheckResponse = {
  ok: boolean;
  code?: number;
  message?: string;
  cookie?: string;
  authorized?: boolean;
  error?: string;
};

export type NeteaseLoginStatusResponse = {
  ok: boolean;
  profile?: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  };
  error?: string;
};

export type NeteasePlaylist = {
  id: number;
  name: string;
  coverUrl: string;
  trackCount: number;
  playCount: number;
  sourcePlaylistId?: string;
};

export type PersistedPlaylistTrack = {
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

export type PersistedPlaylistTracksResponse = {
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

export type NeteasePlaylistsResponse = {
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

export type NeteaseSyncStartResponse = {
  ok: boolean;
  selectedPlaylistCount?: number;
  syncJob?: NeteasePlaylistsResponse["syncJob"];
  error?: string;
};

export type NeteaseSyncJobResponse = {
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

export type NeteaseSyncWarning = {
  playlistId: number;
  playlistName: string;
  error: string;
};

export type NeteaseSessionRestoreResponse = {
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
