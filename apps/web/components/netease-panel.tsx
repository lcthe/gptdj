"use client";

import type { ChangeEventHandler } from "react";
import type { NeteasePlaylist, PersistedPlaylistTrack } from "../types/netease";

export type NeteasePanelLabels = {
  neteaseCookieCancel: string;
  neteaseCookieHint: string;
  neteaseCookieLogin: string;
  neteaseCookiePlaceholder: string;
  neteaseCookieSubmit: string;
  neteaseCookieTitle: string;
  neteaseConnect: string;
  neteaseEmpty: string;
  neteaseImportAll: string;
  neteaseImportCancel: string;
  neteaseImportClear: string;
  neteaseImportConfirm: string;
  neteaseImportHint: string;
  neteaseImportSelect: string;
  neteaseImportTitle: string;
  neteaseLogout: string;
  neteasePlaylists: string;
  neteaseRefresh: string;
  neteaseSelectPlaylist: string;
  neteaseTitle: string;
  neteaseTracks: string;
  neteaseTracksLoading: string;
  neteaseTracksPending: string;
  neteaseWaiting: string;
  noData: string;
  unknownAlbum: string;
  unknownArtist: string;
};

type NeteaseSharedProps = {
  labels: NeteasePanelLabels;
  neteaseAvailablePlaylists: NeteasePlaylist[];
  neteaseCookieInput: string;
  neteaseCookieLoginOpen: boolean;
  neteaseCookieSubmitting: boolean;
  neteaseError: string;
  neteaseImportOpen: boolean;
  neteaseImportSelection: number[];
  neteaseImportSubmitting: boolean;
  neteaseLibrarySummary: string;
  neteaseLoading: boolean;
  neteasePlaylists: NeteasePlaylist[];
  neteaseProfile: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  } | null;
  neteaseQrImage: string;
  neteaseQrVisible: boolean;
  neteaseStatus: string;
  neteaseSyncInProgress: boolean;
  onClearImports: () => void;
  onCloseCookieLogin: () => void;
  onCloseImport: () => void;
  onCookieInputChange: ChangeEventHandler<HTMLTextAreaElement>;
  onOpenCookieLogin: () => void;
  onOpenImport: () => void;
  onSelectAllImports: () => void;
  onStartNeteaseQrLogin: () => void | Promise<void>;
  onSubmitCookieLogin: () => void | Promise<void>;
  onSubmitImport: () => void | Promise<void>;
  onToggleImportSelection: (playlistId: number) => void;
};

type NeteaseAccountMenuProps = Pick<
  NeteaseSharedProps,
  | "labels"
  | "neteaseAvailablePlaylists"
  | "neteaseError"
  | "neteaseLibrarySummary"
  | "neteaseLoading"
  | "neteaseProfile"
  | "neteaseQrImage"
  | "neteaseQrVisible"
  | "neteaseStatus"
  | "onOpenCookieLogin"
  | "onOpenImport"
  | "onStartNeteaseQrLogin"
> & {
  logoutNetease: () => void | Promise<void>;
};

type NeteaseSidebarProps = Pick<
  NeteaseSharedProps,
  "labels" | "neteasePlaylists" | "neteaseSyncInProgress"
> & {
  currentTrackId?: string;
  loadPlaylistTracks: (sourcePlaylistId: string, title: string) => void | Promise<void>;
  onPlayPersistedPlaylistTrack: (track: PersistedPlaylistTrack, sourcePlaylistId: string) => void;
  playerQueueSourcePlaylistId: string | null;
  playlistTracksLoading: boolean;
  selectedPlaylistId: string;
  selectedPlaylistTitle: string;
  selectedPlaylistTracks: PersistedPlaylistTrack[];
};

type NeteaseModalsProps = Pick<
  NeteaseSharedProps,
  | "labels"
  | "neteaseAvailablePlaylists"
  | "neteaseCookieInput"
  | "neteaseCookieLoginOpen"
  | "neteaseCookieSubmitting"
  | "neteaseImportOpen"
  | "neteaseImportSelection"
  | "neteaseImportSubmitting"
  | "onClearImports"
  | "onCloseCookieLogin"
  | "onCloseImport"
  | "onCookieInputChange"
  | "onSelectAllImports"
  | "onSubmitCookieLogin"
  | "onSubmitImport"
  | "onToggleImportSelection"
>;

export function NeteaseAccountMenu({
  labels,
  logoutNetease,
  neteaseAvailablePlaylists,
  neteaseError,
  neteaseLibrarySummary,
  neteaseLoading,
  neteaseProfile,
  neteaseQrImage,
  neteaseQrVisible,
  neteaseStatus,
  onOpenCookieLogin,
  onOpenImport,
  onStartNeteaseQrLogin
}: NeteaseAccountMenuProps) {
  return (
    <div className="gptdj-account-menu">
      <button aria-label={labels.neteaseTitle} className="gptdj-account-trigger" type="button">
        {neteaseProfile?.avatarUrl ? (
          <img src={neteaseProfile.avatarUrl} alt={neteaseProfile.nickname} />
        ) : (
          <span>{neteaseProfile?.nickname?.slice(0, 1) || "GJ"}</span>
        )}
      </button>

      <div className="gptdj-account-popover">
        <div className="gptdj-account-popover-head">
          <p className="gptdj-side-eyebrow">{labels.neteaseTitle}</p>
          {neteaseProfile ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{neteaseProfile.nickname}</p>
              <p className="theme-text-secondary text-xs">UID {neteaseProfile.uid}</p>
            </div>
          ) : null}
        </div>

        {neteaseQrVisible && neteaseQrImage && !neteaseProfile ? (
          <div className="gptdj-netease-qr-wrap">
            <img className="gptdj-netease-qr" src={neteaseQrImage} alt="NetEase QR code" />
          </div>
        ) : null}

        <div className="gptdj-account-actions">
          <button
            className="gptdj-tool-btn gptdj-tool-btn-compact"
            disabled={neteaseLoading}
            onClick={() => void onStartNeteaseQrLogin()}
            type="button"
          >
            {neteaseQrVisible && neteaseQrImage ? labels.neteaseRefresh : labels.neteaseConnect}
          </button>

          <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={onOpenCookieLogin} type="button">
            {labels.neteaseCookieLogin}
          </button>

          {neteaseProfile && neteaseAvailablePlaylists.length > 0 ? (
            <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={onOpenImport} type="button">
              {labels.neteaseImportSelect}
            </button>
          ) : null}

          {neteaseProfile ? (
            <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={() => void logoutNetease()} type="button">
              {labels.neteaseLogout}
            </button>
          ) : null}
        </div>

        {neteaseStatus ? <p className="theme-text-secondary text-xs">{neteaseStatus}</p> : null}
        {neteaseLibrarySummary ? <p className="theme-text-secondary text-xs">{neteaseLibrarySummary}</p> : null}
        {neteaseError ? <p className="gptdj-netease-error">{neteaseError}</p> : null}
      </div>
    </div>
  );
}

export function NeteaseSidebar({
  currentTrackId,
  labels,
  loadPlaylistTracks,
  neteasePlaylists,
  neteaseSyncInProgress,
  onPlayPersistedPlaylistTrack,
  playerQueueSourcePlaylistId,
  playlistTracksLoading,
  selectedPlaylistId,
  selectedPlaylistTitle,
  selectedPlaylistTracks
}: NeteaseSidebarProps) {
  return (
    <aside className="gptdj-sidebar theme-divider">
      <div className="gptdj-side-section">
        <h4 className="gptdj-side-title">{labels.neteasePlaylists}</h4>
        <div className="gptdj-side-list gptdj-side-list-scroll">
          {neteasePlaylists.length > 0 ? (
            neteasePlaylists.map((item, index) => (
              <button
                key={item.id}
                className={`gptdj-side-card gptdj-side-card-button ${
                  selectedPlaylistId === String(item.sourcePlaylistId || item.id) ? "gptdj-side-card-active" : ""
                }`}
                disabled={neteaseSyncInProgress}
                onClick={() => void loadPlaylistTracks(String(item.sourcePlaylistId || item.id), item.name)}
                type="button"
              >
                <div className="gptdj-side-rank">{String(index + 1).padStart(2, "0")}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="theme-text-secondary mt-1 text-xs leading-6">{item.trackCount} tracks · {item.playCount} plays</p>
                </div>
              </button>
            ))
          ) : (
            <article className="gptdj-side-card">
              <div className="min-w-0">
                <p className="theme-text-secondary text-xs leading-6">{labels.neteaseEmpty}</p>
              </div>
            </article>
          )}
        </div>
      </div>

      <div className="gptdj-side-section">
        <h4 className="gptdj-side-title">{labels.neteaseTracks}</h4>
        <div className="gptdj-side-list gptdj-side-list-scroll">
          {selectedPlaylistId ? (
            <>
              <article className="gptdj-side-card">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{selectedPlaylistTitle}</p>
                  <p className="theme-text-secondary mt-1 text-xs leading-6">{selectedPlaylistTracks.length} tracks</p>
                </div>
              </article>
              {selectedPlaylistTracks.map((track, index) => (
                <button
                  key={`${track.sourceTrackId}-${index}`}
                  className={`gptdj-side-card gptdj-side-card-button ${
                    playerQueueSourcePlaylistId === selectedPlaylistId && currentTrackId === String(track.sourceTrackId)
                      ? "gptdj-side-card-active"
                      : ""
                  }`}
                  onClick={() => onPlayPersistedPlaylistTrack(track, selectedPlaylistId)}
                  type="button"
                >
                  <div className="gptdj-side-rank">{String(index + 1).padStart(2, "0")}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{track.title}</p>
                    <p className="theme-text-secondary mt-1 text-xs leading-6">{track.artist || labels.unknownArtist}</p>
                    <p className="theme-text-secondary text-xs leading-6">{track.album || labels.unknownAlbum}</p>
                  </div>
                </button>
              ))}
              {selectedPlaylistTracks.length === 0 ? (
                <article className="gptdj-side-card">
                  <div className="min-w-0">
                    <p className="theme-text-secondary text-xs leading-6">{labels.noData}</p>
                  </div>
                </article>
              ) : null}
            </>
          ) : (
            <article className="gptdj-side-card">
              <div className="min-w-0">
                <p className="theme-text-secondary text-xs leading-6">
                  {neteaseSyncInProgress
                    ? labels.neteaseTracksPending
                    : playlistTracksLoading
                      ? labels.neteaseTracksLoading
                      : labels.neteaseSelectPlaylist}
                </p>
              </div>
            </article>
          )}
        </div>
      </div>
    </aside>
  );
}

export function NeteaseModals({
  labels,
  neteaseAvailablePlaylists,
  neteaseCookieInput,
  neteaseCookieLoginOpen,
  neteaseCookieSubmitting,
  neteaseImportOpen,
  neteaseImportSelection,
  neteaseImportSubmitting,
  onClearImports,
  onCloseCookieLogin,
  onCloseImport,
  onCookieInputChange,
  onSelectAllImports,
  onSubmitCookieLogin,
  onSubmitImport,
  onToggleImportSelection
}: NeteaseModalsProps) {
  return (
    <>
      {neteaseImportOpen ? (
        <div className="gptdj-modal-backdrop" role="presentation">
          <div aria-modal="true" className="gptdj-modal-card" role="dialog">
            <div className="gptdj-modal-head">
              <div>
                <p className="gptdj-side-eyebrow">{labels.neteaseTitle}</p>
                <h3 className="gptdj-modal-title">{labels.neteaseImportTitle}</h3>
                <p className="theme-text-secondary text-sm leading-7">{labels.neteaseImportHint}</p>
              </div>
            </div>

            <div className="gptdj-modal-toolbar">
              <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={onSelectAllImports} type="button">
                {labels.neteaseImportAll}
              </button>
              <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={onClearImports} type="button">
                {labels.neteaseImportClear}
              </button>
            </div>

            <div className="gptdj-modal-list">
              {neteaseAvailablePlaylists.map((item) => {
                const checked = neteaseImportSelection.includes(item.id);

                return (
                  <label key={item.id} className={`gptdj-modal-option ${checked ? "gptdj-modal-option-active" : ""}`}>
                    <input checked={checked} onChange={() => onToggleImportSelection(item.id)} type="checkbox" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="theme-text-secondary mt-1 text-xs leading-6">{item.trackCount} tracks · {item.playCount} plays</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="gptdj-modal-actions">
              <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={onCloseImport} type="button">
                {labels.neteaseImportCancel}
              </button>
              <button
                className="gptdj-tool-btn gptdj-tool-btn-compact"
                disabled={neteaseImportSubmitting}
                onClick={() => void onSubmitImport()}
                type="button"
              >
                {labels.neteaseImportConfirm}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {neteaseCookieLoginOpen ? (
        <div className="gptdj-modal-backdrop" role="presentation">
          <div aria-modal="true" className="gptdj-modal-card" role="dialog">
            <div className="gptdj-modal-head">
              <div>
                <p className="gptdj-side-eyebrow">{labels.neteaseTitle}</p>
                <h3 className="gptdj-modal-title">{labels.neteaseCookieTitle}</h3>
                <p className="theme-text-secondary text-sm leading-7">{labels.neteaseCookieHint}</p>
              </div>
            </div>

            <div className="gptdj-cookie-login-body">
              <textarea
                className="radio-input gptdj-cookie-textarea"
                onChange={onCookieInputChange}
                placeholder={labels.neteaseCookiePlaceholder}
                rows={6}
                value={neteaseCookieInput}
              />
            </div>

            <div className="gptdj-modal-actions">
              <button className="gptdj-tool-btn gptdj-tool-btn-compact" onClick={onCloseCookieLogin} type="button">
                {labels.neteaseCookieCancel}
              </button>
              <button
                className="gptdj-tool-btn gptdj-tool-btn-compact"
                disabled={neteaseCookieSubmitting}
                onClick={() => void onSubmitCookieLogin()}
                type="button"
              >
                {labels.neteaseCookieSubmit}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
