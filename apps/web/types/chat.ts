export type ChatRole = "user" | "assistant";

export type ChatUiMessage = {
  id: string;
  role: ChatRole;
  meta: string;
  body: string;
  time: string;
  avatar: string;
};

export type ChatApiResponse = {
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
