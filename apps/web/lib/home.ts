import type { NeteasePanelLabels } from "../components/netease-panel";
import type { Language, PlaybackMode } from "../types/app";
import { copy } from "./copy";

export const getPlaybackModeLabel = (language: Language, playbackMode: PlaybackMode) => {
  const text = copy[language];

  if (playbackMode === "single") {
    return String(text.playbackModeSingle);
  }

  if (playbackMode === "shuffle") {
    return String(text.playbackModeShuffle);
  }

  return String(text.playbackModeLoop);
};

export const getNeteasePanelLabels = (language: Language): NeteasePanelLabels => {
  const text = copy[language];

  return {
    neteaseCookieCancel: String(text.neteaseCookieCancel),
    neteaseCookieHint: String(text.neteaseCookieHint),
    neteaseCookieLogin: String(text.neteaseCookieLogin),
    neteaseCookiePlaceholder: String(text.neteaseCookiePlaceholder),
    neteaseCookieSubmit: String(text.neteaseCookieSubmit),
    neteaseCookieTitle: String(text.neteaseCookieTitle),
    neteaseConnect: String(text.neteaseConnect),
    neteaseEmpty: String(text.neteaseEmpty),
    neteaseImportAll: String(text.neteaseImportAll),
    neteaseImportCancel: String(text.neteaseImportCancel),
    neteaseImportClear: String(text.neteaseImportClear),
    neteaseImportConfirm: String(text.neteaseImportConfirm),
    neteaseImportHint: String(text.neteaseImportHint),
    neteaseImportSelect: String(text.neteaseImportSelect),
    neteaseImportTitle: String(text.neteaseImportTitle),
    neteaseLogout: String(text.neteaseLogout),
    neteasePlaylists: String(text.neteasePlaylists),
    neteaseRefresh: String(text.neteaseRefresh),
    neteaseSelectPlaylist: String(text.neteaseSelectPlaylist),
    neteaseTitle: String(text.neteaseTitle),
    neteaseTracks: String(text.neteaseTracks),
    neteaseTracksLoading: String(text.neteaseTracksLoading),
    neteaseTracksPending: String(text.neteaseTracksPending),
    neteaseWaiting: String(text.neteaseWaiting),
    noData: String(text.noData),
    unknownAlbum: language === "zh" ? "\u672a\u77e5\u4e13\u8f91" : "Unknown album",
    unknownArtist: language === "zh" ? "\u672a\u77e5\u827a\u672f\u5bb6" : "Unknown artist"
  };
};

export const getHistoryHintText = (language: Language) =>
  language === "zh" ? "\u5411\u4e0a\u6ed1\u52a8\u67e5\u770b\u66f4\u65e9\u6d88\u606f" : "Scroll up to view earlier messages";

export const getOnAirLabel = (language: Language) => (language === "zh" ? "\u5728\u7ebf" : "On Air");

export const getRemoveFromQueueLabel = (language: Language) =>
  language === "zh" ? "\u4ece\u64ad\u653e\u5217\u8868\u5220\u9664" : "Remove from queue";

export const getLanguageToggleLabel = (language: Language) => (language === "zh" ? "\u4e2d" : "EN");
