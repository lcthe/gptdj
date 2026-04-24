import type pg from "pg";
import { getPool } from "./db";

type PersistedPlaylistInput = {
  id: number;
  name: string;
  coverUrl: string;
  trackCount: number;
  playCount: number;
  subscribed: boolean;
  tracks?: PersistedTrackInput[];
};

type PersistedTrackInput = {
  sourceTrackId: number;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  durationMs: number;
  tags: string[];
  playableStatus: string;
  positionIndex: number;
};

type PersistNeteaseInput = {
  profile: {
    uid: number;
    nickname: string;
    avatarUrl: string;
  };
  cookie: string;
  playlists: PersistedPlaylistInput[];
};

const pool = getPool();
const DEADLOCK_ERROR_CODE = "40P01";
const MAX_TRANSACTION_RETRIES = 3;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isDeadlockError = (error: unknown) => {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      typeof (error as { code?: unknown }).code === "string" &&
      (error as { code: string }).code === DEADLOCK_ERROR_CODE
  );
};

const withTransaction = async <T>(callback: (client: pg.PoolClient) => Promise<T>) => {
  for (let attempt = 1; attempt <= MAX_TRANSACTION_RETRIES; attempt += 1) {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      const result = await callback(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");

      if (isDeadlockError(error) && attempt < MAX_TRANSACTION_RETRIES) {
        await sleep(attempt * 150);
        continue;
      }

      throw error;
    } finally {
      client.release();
    }
  }

  throw new Error("Transaction retry limit reached");
};

export const persistNeteaseProfileAndPlaylists = async (input: PersistNeteaseInput) => {
  return withTransaction(async (client) => {
    const accountResult = await client.query<{ id: string }>(
      `
        INSERT INTO music_source_accounts (
          source_type,
          source_user_id,
          nickname,
          avatar_url,
          cookie_text,
          updated_at
        )
        VALUES ($1, $2, $3, $4, $5, NOW())
        ON CONFLICT (source_type, source_user_id)
        DO UPDATE SET
          nickname = EXCLUDED.nickname,
          avatar_url = EXCLUDED.avatar_url,
          cookie_text = EXCLUDED.cookie_text,
          updated_at = NOW()
        RETURNING id
      `,
      [
        "netease",
        String(input.profile.uid),
        input.profile.nickname,
        input.profile.avatarUrl,
        input.cookie
      ]
    );

    const sourceAccountId = Number(accountResult.rows[0]?.id);

    for (const playlist of input.playlists) {
      const playlistResult = await client.query<{ id: string }>(
        `
          INSERT INTO source_playlists (
            source_account_id,
            source_type,
            source_playlist_id,
            title,
            cover_url,
            track_count,
            snapshot_time,
            updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
          ON CONFLICT (source_type, source_playlist_id)
          DO UPDATE SET
            source_account_id = EXCLUDED.source_account_id,
            title = EXCLUDED.title,
            cover_url = EXCLUDED.cover_url,
            track_count = EXCLUDED.track_count,
            snapshot_time = NOW(),
            updated_at = NOW()
          RETURNING id
        `,
        [
          sourceAccountId,
          "netease",
          String(playlist.id),
          playlist.name,
          playlist.coverUrl,
          playlist.trackCount
        ]
      );

      const playlistId = Number(playlistResult.rows[0]?.id);

      if (!playlist.tracks || playlist.tracks.length === 0) {
        continue;
      }

      await client.query(`DELETE FROM source_playlist_tracks WHERE playlist_id = $1`, [playlistId]);

      for (const track of playlist.tracks) {
        const trackResult = await client.query<{ id: string }>(
          `
            INSERT INTO tracks (
              source_type,
              source_track_id,
              title,
              artist,
              album,
              cover_url,
              duration_ms,
              tags_json,
              playable_status,
              updated_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, NOW())
            ON CONFLICT (source_type, source_track_id)
            DO UPDATE SET
              title = EXCLUDED.title,
              artist = EXCLUDED.artist,
              album = EXCLUDED.album,
              cover_url = EXCLUDED.cover_url,
              duration_ms = EXCLUDED.duration_ms,
              tags_json = EXCLUDED.tags_json,
              playable_status = EXCLUDED.playable_status,
              updated_at = NOW()
            RETURNING id
          `,
          [
            "netease",
            String(track.sourceTrackId),
            track.title,
            track.artist,
            track.album,
            track.coverUrl,
            track.durationMs,
            JSON.stringify(track.tags),
            track.playableStatus
          ]
        );

        const trackId = Number(trackResult.rows[0]?.id);

        await client.query(
          `
            INSERT INTO source_playlist_tracks (
              playlist_id,
              track_id,
              position_index
            )
            VALUES ($1, $2, $3)
            ON CONFLICT (playlist_id, track_id)
            DO UPDATE SET
              position_index = EXCLUDED.position_index
          `,
          [playlistId, trackId, track.positionIndex]
        );
      }
    }

    return {
      sourceAccountId,
      playlistCount: input.playlists.length,
      trackCount: input.playlists.reduce((sum, playlist) => sum + (playlist.tracks?.length || 0), 0)
    };
  });
};

export const upsertNeteaseSourceAccount = async (input: PersistNeteaseInput["profile"] & { cookie: string }) => {
  const result = await pool.query<{ id: string }>(
    `
      INSERT INTO music_source_accounts (
        source_type,
        source_user_id,
        nickname,
        avatar_url,
        cookie_text,
        updated_at
      )
      VALUES ($1, $2, $3, $4, $5, NOW())
      ON CONFLICT (source_type, source_user_id)
      DO UPDATE SET
        nickname = EXCLUDED.nickname,
        avatar_url = EXCLUDED.avatar_url,
        cookie_text = EXCLUDED.cookie_text,
        updated_at = NOW()
      RETURNING id
    `,
    ["netease", String(input.uid), input.nickname, input.avatarUrl, input.cookie]
  );

  return Number(result.rows[0]?.id);
};

export const persistNeteasePlaylist = async (input: {
  sourceAccountId: number;
  playlist: PersistedPlaylistInput;
}) => {
  return withTransaction(async (client) => {
    const playlistResult = await client.query<{ id: string }>(
      `
        INSERT INTO source_playlists (
          source_account_id,
          source_type,
          source_playlist_id,
          title,
          cover_url,
          track_count,
          snapshot_time,
          updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        ON CONFLICT (source_type, source_playlist_id)
        DO UPDATE SET
          source_account_id = EXCLUDED.source_account_id,
          title = EXCLUDED.title,
          cover_url = EXCLUDED.cover_url,
          track_count = EXCLUDED.track_count,
          snapshot_time = NOW(),
          updated_at = NOW()
        RETURNING id
      `,
      [
        input.sourceAccountId,
        "netease",
        String(input.playlist.id),
        input.playlist.name,
        input.playlist.coverUrl,
        input.playlist.trackCount
      ]
    );

    const playlistId = Number(playlistResult.rows[0]?.id);

    await client.query(`DELETE FROM source_playlist_tracks WHERE playlist_id = $1`, [playlistId]);

    if (!input.playlist.tracks || input.playlist.tracks.length === 0) {
      return {
        playlistId,
        trackCount: 0
      };
    }

    for (const track of input.playlist.tracks) {
      const trackResult = await client.query<{ id: string }>(
        `
          INSERT INTO tracks (
            source_type,
            source_track_id,
            title,
            artist,
            album,
            cover_url,
            duration_ms,
            tags_json,
            playable_status,
            updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, NOW())
          ON CONFLICT (source_type, source_track_id)
          DO UPDATE SET
            title = EXCLUDED.title,
            artist = EXCLUDED.artist,
            album = EXCLUDED.album,
            cover_url = EXCLUDED.cover_url,
            duration_ms = EXCLUDED.duration_ms,
            tags_json = EXCLUDED.tags_json,
            playable_status = EXCLUDED.playable_status,
            updated_at = NOW()
          RETURNING id
        `,
        [
          "netease",
          String(track.sourceTrackId),
          track.title,
          track.artist,
          track.album,
          track.coverUrl,
          track.durationMs,
          JSON.stringify(track.tags),
          track.playableStatus
        ]
      );

      const trackId = Number(trackResult.rows[0]?.id);

      await client.query(
        `
          INSERT INTO source_playlist_tracks (
            playlist_id,
            track_id,
            position_index
          )
          VALUES ($1, $2, $3)
          ON CONFLICT (playlist_id, track_id)
          DO UPDATE SET
            position_index = EXCLUDED.position_index
        `,
        [playlistId, trackId, track.positionIndex]
      );
    }

    return {
      playlistId,
      trackCount: input.playlist.tracks.length
    };
  });
};

export const listPersistedSourcePlaylists = async (sourceType: string, sourceUserId?: string) => {
  const result = await pool.query<{
    id: string;
    source_playlist_id: string;
    title: string;
    cover_url: string;
    track_count: number;
    snapshot_time: string;
    nickname: string;
    source_user_id: string;
  }>(
    `
      SELECT
        sp.id,
        sp.source_playlist_id,
        sp.title,
        sp.cover_url,
        sp.track_count,
        sp.snapshot_time,
        msa.nickname,
        msa.source_user_id
      FROM source_playlists sp
      LEFT JOIN music_source_accounts msa
        ON msa.id = sp.source_account_id
      WHERE sp.source_type = $1
        AND ($2::varchar IS NULL OR msa.source_user_id = $2)
      ORDER BY sp.updated_at DESC, sp.id DESC
    `,
    [sourceType, sourceUserId || null]
  );

  return result.rows.map((row) => ({
    id: Number(row.id),
    sourcePlaylistId: row.source_playlist_id,
    title: row.title,
    coverUrl: row.cover_url,
    trackCount: row.track_count,
    snapshotTime: row.snapshot_time,
    ownerNickname: row.nickname,
    sourceUserId: row.source_user_id
  }));
};

export const listPersistedPlaylistTracks = async (sourcePlaylistId: string) => {
  const playlistResult = await pool.query<{
    playlist_id: string;
    playlist_title: string;
    source_playlist_id: string;
    source_user_id: string;
  }>(
    `
      SELECT
        sp.id AS playlist_id,
        sp.title AS playlist_title,
        sp.source_playlist_id,
        msa.source_user_id
      FROM source_playlists sp
      LEFT JOIN music_source_accounts msa
        ON msa.id = sp.source_account_id
      WHERE sp.source_type = $1
        AND sp.source_playlist_id = $2
      LIMIT 1
    `,
    ["netease", sourcePlaylistId]
  );

  if (playlistResult.rows.length === 0) {
    return null;
  }

  const result = await pool.query<{
    playlist_id: string;
    playlist_title: string;
    source_playlist_id: string;
    track_id: string;
    source_track_id: string;
    track_title: string;
    artist: string;
    album: string;
    cover_url: string;
    duration_ms: number;
    playable_status: string;
    position_index: number;
    source_user_id: string;
  }>(
    `
      SELECT
        sp.id AS playlist_id,
        sp.title AS playlist_title,
        sp.source_playlist_id,
        msa.source_user_id,
        t.id AS track_id,
        t.source_track_id,
        t.title AS track_title,
        t.artist,
        t.album,
        t.cover_url,
        t.duration_ms,
        t.playable_status,
        spt.position_index
      FROM source_playlists sp
      INNER JOIN music_source_accounts msa
        ON msa.id = sp.source_account_id
      INNER JOIN source_playlist_tracks spt
        ON spt.playlist_id = sp.id
      INNER JOIN tracks t
        ON t.id = spt.track_id
      WHERE sp.source_type = $1
        AND sp.source_playlist_id = $2
      ORDER BY spt.position_index ASC
    `,
    ["netease", sourcePlaylistId]
  );

  if (result.rows.length === 0) {
    return {
      playlist: {
        id: Number(playlistResult.rows[0].playlist_id),
        sourcePlaylistId: playlistResult.rows[0].source_playlist_id,
        title: playlistResult.rows[0].playlist_title,
        sourceUserId: playlistResult.rows[0].source_user_id
      },
      tracks: []
    };
  }

  return {
    playlist: {
      id: Number(result.rows[0].playlist_id),
      sourcePlaylistId: result.rows[0].source_playlist_id,
      title: result.rows[0].playlist_title,
      sourceUserId: result.rows[0].source_user_id
    },
    tracks: result.rows.map((row) => ({
      id: Number(row.track_id),
      sourceTrackId: row.source_track_id,
      title: row.track_title,
      artist: row.artist,
      album: row.album,
      coverUrl: row.cover_url,
      durationMs: row.duration_ms,
      playableStatus: row.playable_status,
      positionIndex: row.position_index
    }))
  };
};
