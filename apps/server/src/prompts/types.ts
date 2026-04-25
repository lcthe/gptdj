export type PromptLanguage = "zh" | "en";

export type PromptTrack = {
  sourcePlaylistId?: string;
  sourceTrackId: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  positionIndex?: number;
};

export type PromptRequest = {
  language: PromptLanguage;
  memoryContext?: {
    summary?: string;
    profile?: {
      favoriteArtists?: string[];
      favoriteGenres?: string[];
      favoriteScenarios?: string[];
      dislikes?: string[];
      responseTone?: string;
    };
  };
  libraryContext?: {
    profile?: {
      uid: number;
      nickname: string;
    };
    playlists: Array<{
      sourcePlaylistId: string;
      title: string;
      trackCount: number;
      tracks: PromptTrack[];
    }>;
    currentQueue?: Array<{
      title: string;
      artist: string;
      duration: string;
      state: string;
    }>;
    currentPlayback?: {
      title: string;
      artist: string;
      duration: string;
      isPlaying: boolean;
      currentTime: string;
    };
  };
};
