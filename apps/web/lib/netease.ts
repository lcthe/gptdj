import { copy } from "./copy";
import { getBrowserCookie } from "./browser";
import type { Language } from "../types/app";

export const getNeteaseSessionHeaders = (cookieName: string): Record<string, string> => {
  const sessionId = getBrowserCookie(cookieName);

  if (!sessionId) {
    return {};
  }

  return {
    "x-gptdj-session-id": sessionId
  };
};

export const isNeteaseSessionError = (message?: string) =>
  message === "Missing NetEase session" || message === "Session not found" || message === "Session mismatch";

export const formatNeteaseUiError = (language: Language, scope: "connect" | "sync" | "tracks", raw?: string) => {
  const text = copy[language];

  if (scope === "sync" && raw?.includes("閮ㄥ垎姝屽崟鍚屾澶辫触")) {
    return raw;
  }

  if (scope === "connect") {
    return String(text.neteaseConnectError);
  }

  if (scope === "tracks") {
    if (raw === "Missing NetEase session" || raw === "Session not found" || raw === "Session mismatch") {
      return language === "zh" ? "缃戞槗浜戠櫥褰曠姸鎬佸凡澶辨晥锛岃閲嶆柊鐧诲綍銆?" : "Your NetEase session expired. Please sign in again.";
    }

    if (raw === "Playlist not found") {
      return language === "zh" ? "杩欎釜姝屽崟鍦ㄦ湰鍦板簱閲屼笉瀛樺湪锛岃閲嶆柊鍚屾銆?" : "This playlist is missing from the local library. Please sync again.";
    }

    if (raw === "Forbidden") {
      return language === "zh" ? "褰撳墠璐﹀彿鏃犳潈鏌ョ湅杩欎釜姝屽崟鐨勬洸鐩€?" : "Your current session cannot access this playlist.";
    }

    return String(text.neteaseTracksError);
  }

  return String(text.neteaseSyncError);
};
