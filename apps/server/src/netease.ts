import { z } from "zod";
import {
  login_qr_check,
  login_qr_create,
  login_qr_key,
  login_status,
  playlist_track_all,
  song_url_v1,
  user_playlist
} from "@neteasecloudmusicapienhanced/api";

const qrCreateBodySchema = z.object({
  data: z.object({
    qrurl: z.string().optional(),
    qrimg: z.string().optional()
  })
});

const qrCheckBodySchema = z.object({
  code: z.number(),
  message: z.string().optional(),
  cookie: z.string().optional()
});

const loginStatusBodySchema = z.object({
  data: z.object({
    account: z
      .object({
        id: z.number()
      })
      .optional(),
    profile: z
      .object({
        userId: z.number().optional(),
        nickname: z.string().optional(),
        avatarUrl: z.string().optional()
      })
      .optional()
  })
});

const userPlaylistBodySchema = z.object({
  playlist: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      coverImgUrl: z.string().optional(),
      trackCount: z.number().optional(),
      playCount: z.number().optional(),
      subscribed: z.boolean().optional(),
      creator: z
        .object({
          userId: z.number().optional(),
          nickname: z.string().optional()
        })
        .optional()
    })
  )
});

const playlistTrackAllBodySchema = z.object({
  songs: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      dt: z.number().optional(),
      resourceState: z.boolean().optional(),
      noCopyrightRcmd: z.unknown().optional(),
      ar: z
        .array(
          z.object({
            id: z.number().optional(),
            name: z.string().nullish()
          })
        )
        .optional(),
      al: z
        .object({
          id: z.number().optional(),
          name: z.string().nullish(),
          picUrl: z.string().nullish()
        })
        .nullish()
    })
  )
});

const getObjectKeysPreview = (value: unknown) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return "";
  }

  return Object.keys(value).slice(0, 12).join(",");
};

const getNeteaseErrorMessage = (error: unknown, playlistId: number) => {
  if (error instanceof Error) {
    return error.message;
  }

  if (error && typeof error === "object") {
    const status = "status" in error ? String(error.status ?? "") : "";
    const body = "body" in error ? error.body : undefined;
    const code = body && typeof body === "object" && "code" in body ? String(body.code ?? "") : "";
    const msg = body && typeof body === "object" && "msg" in body ? String(body.msg ?? "") : "";
    const bodyKeys = getObjectKeysPreview(body);

    return [
      `Failed to fetch NetEase playlist tracks for playlist ${playlistId}`,
      status ? `status=${status}` : "",
      code ? `code=${code}` : "",
      msg ? `msg=${msg}` : "",
      bodyKeys ? `bodyKeys=${bodyKeys}` : ""
    ]
      .filter(Boolean)
      .join(" | ");
  }

  return `Failed to fetch NetEase playlist tracks for playlist ${playlistId}`;
};

const getCookieString = (cookies: string[] | undefined, fallback?: string) => {
  if (cookies && cookies.length > 0) {
    return cookies.map((item) => item.split(";")[0]).join("; ");
  }

  return fallback || "";
};

export const createNeteaseQrLogin = async () => {
  const keyResponse = await login_qr_key({});
  const key = (keyResponse.body as { data?: { unikey?: string } })?.data?.unikey;

  if (!key) {
    throw new Error("Failed to create NetEase QR login key");
  }

  const qrResponse = await login_qr_create({
    key,
    qrimg: true
  });

  const parsed = qrCreateBodySchema.safeParse(qrResponse.body);

  if (!parsed.success) {
    throw new Error("Failed to create NetEase QR login image");
  }

  return {
    key,
    qrUrl: parsed.data.data.qrurl || "",
    qrImage: parsed.data.data.qrimg || ""
  };
};

export const checkNeteaseQrLogin = async (key: string) => {
  const response = await login_qr_check({ key });
  const parsed = qrCheckBodySchema.safeParse(response.body);

  if (!parsed.success) {
    throw new Error("Failed to check NetEase QR login status");
  }

  const cookie = getCookieString(response.cookie, parsed.data.cookie);

  return {
    code: parsed.data.code,
    message: parsed.data.message || "",
    cookie,
    authorized: parsed.data.code === 803 && Boolean(cookie)
  };
};

export const getNeteaseLoginProfile = async (cookie: string) => {
  const response = await login_status({ cookie });
  const parsed = loginStatusBodySchema.safeParse(response.body);

  if (!parsed.success) {
    throw new Error("Failed to fetch NetEase login status");
  }

  const accountId = parsed.data.data.account?.id;
  const profile = parsed.data.data.profile;
  const uid = profile?.userId || accountId;

  if (!uid) {
    throw new Error("No NetEase user id found in login status");
  }

  return {
    uid,
    nickname: profile?.nickname || "",
    avatarUrl: profile?.avatarUrl || ""
  };
};

export const getNeteaseUserPlaylists = async (cookie: string) => {
  const profile = await getNeteaseLoginProfile(cookie);
  const response = await user_playlist({
    uid: profile.uid,
    cookie,
    limit: 1000
  });

  const parsed = userPlaylistBodySchema.safeParse(response.body);

  if (!parsed.success) {
    throw new Error("Failed to fetch NetEase playlists");
  }

  return {
    profile,
    playlists: parsed.data.playlist.map((item) => ({
      id: item.id,
      name: item.name,
      coverUrl: item.coverImgUrl || "",
      trackCount: item.trackCount || 0,
      playCount: item.playCount || 0,
      subscribed: item.subscribed || false,
      creator: {
        userId: item.creator?.userId || 0,
        nickname: item.creator?.nickname || ""
      }
    }))
  };
};

export const getNeteasePlaylistTracks = async (playlistId: number, cookie: string) => {
  let response: Awaited<ReturnType<typeof playlist_track_all>>;

  try {
    response = await playlist_track_all({
      id: playlistId,
      cookie,
      limit: 1000
    });
  } catch (error) {
    throw new Error(getNeteaseErrorMessage(error, playlistId));
  }

  const payload =
    response.body &&
    typeof response.body === "object" &&
    "data" in response.body &&
    response.body.data &&
    typeof response.body.data === "object"
      ? response.body.data
      : response.body;

  const parsed = playlistTrackAllBodySchema.safeParse(payload);

  if (!parsed.success) {
    const body = response.body;
    const payloadKeys = getObjectKeysPreview(payload);
    const bodyKeys = getObjectKeysPreview(body);
    const code =
      body && typeof body === "object" && "code" in body && body.code !== undefined ? String(body.code) : "";
    const msg =
      body && typeof body === "object" && "msg" in body && body.msg !== undefined ? String(body.msg) : "";

    throw new Error(
      [
        `Failed to fetch NetEase playlist tracks for playlist ${playlistId}`,
        `validation=invalid-shape`,
        code ? `code=${code}` : "",
        msg ? `msg=${msg}` : "",
        payloadKeys ? `payloadKeys=${payloadKeys}` : "",
        bodyKeys ? `bodyKeys=${bodyKeys}` : "",
        `issues=${parsed.error.issues.map((issue) => issue.path.join(".") || "root").slice(0, 6).join(",")}`
      ]
        .filter(Boolean)
        .join(" | ")
    );
  }

  return parsed.data.songs.map((song, index) => ({
    sourceTrackId: song.id,
    title: song.name,
    artist: (song.ar || [])
      .map((artist) => artist.name?.trim() || "")
      .filter(Boolean)
      .join(" / "),
    album: song.al?.name?.trim() || "",
    coverUrl: song.al?.picUrl || "",
    durationMs: song.dt || 0,
    tags: [],
    playableStatus: song.noCopyrightRcmd ? "restricted" : song.resourceState === false ? "restricted" : "available",
    positionIndex: index
  }));
};

const neteaseSongUrlBodySchema = z.object({
  data: z
    .array(
      z.object({
        id: z.number().optional(),
        url: z.string().nullable().optional(),
        level: z.string().optional(),
        type: z.string().optional()
      })
    )
    .default([])
});

type NeteaseAudioLevel = Parameters<typeof song_url_v1>[0]["level"];

const neteaseAudioLevels: NeteaseAudioLevel[] = ["exhigh" as NeteaseAudioLevel, "standard" as NeteaseAudioLevel];

export const getNeteaseTrackAudioSource = async (trackId: string, cookie: string) => {
  for (const level of neteaseAudioLevels) {
    const response = await song_url_v1({
      id: trackId,
      level,
      cookie
    });

    const parsed = neteaseSongUrlBodySchema.safeParse(response.body);

    if (!parsed.success) {
      continue;
    }

    const firstPlayable = parsed.data.data.find((item) => typeof item.url === "string" && item.url.length > 0);

    if (firstPlayable?.url) {
      return {
        url: firstPlayable.url,
        level: firstPlayable.level || level,
        type: firstPlayable.type || ""
      };
    }
  }

  return null;
};
