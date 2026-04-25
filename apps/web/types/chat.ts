export type ChatRole = "user" | "assistant";

export type ChatSuggestionTrack = {
  sourcePlaylistId?: string;
  sourceTrackId: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  positionIndex?: number;
  note?: string;
};

export type ChatUiMessage = {
  id: string;
  role: ChatRole;
  meta: string;
  body: string;
  time: string;
  avatar: string;
  avatarImageUrl?: string;
  suggestions?: ChatSuggestionTrack[];
};

export type ChatApiResponse = {
  ok: boolean;
  chatSessionId?: string;
  message?: {
    role: "assistant";
    content: string;
  };
  plan?: {
    mode: "keep_queue" | "append_queue" | "replace_queue";
    title: string;
    reason: string;
    tracks: ChatSuggestionTrack[];
  } | null;
  suggestions?: ChatSuggestionTrack[] | null;
  error?: string;
};

export type ChatSessionHistoryResponse = {
  ok: boolean;
  session?: {
    id: string;
    language: "zh" | "en";
    createdAt: string;
    updatedAt: string;
    lastMessageAt: string;
  };
  messages?: Array<{
    role: "user" | "assistant";
    content: string;
    plan?: ChatApiResponse["plan"] | null;
    suggestions?: ChatSuggestionTrack[] | null;
    createdAt: string;
  }>;
  error?: string;
};
