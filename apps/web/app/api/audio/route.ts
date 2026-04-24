import { NextRequest } from "next/server";

const allowedHosts = new Set(["soundhelix.com", "www.soundhelix.com"]);
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";

const copyHeaders = (upstream: Response) => {
  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  const contentLength = upstream.headers.get("content-length");
  const acceptRanges = upstream.headers.get("accept-ranges");
  const contentRange = upstream.headers.get("content-range");

  if (contentType) {
    headers.set("content-type", contentType);
  }

  if (contentLength) {
    headers.set("content-length", contentLength);
  }

  if (acceptRanges) {
    headers.set("accept-ranges", acceptRanges);
  }

  if (contentRange) {
    headers.set("content-range", contentRange);
  }

  headers.set("cache-control", "public, max-age=3600, s-maxage=3600");

  return headers;
};

export async function GET(request: NextRequest) {
  const source = request.nextUrl.searchParams.get("url");
  const trackId = request.nextUrl.searchParams.get("trackId");
  const sessionId = request.nextUrl.searchParams.get("sessionId");

  let resolvedSource = source || "";

  if (trackId) {
    if (!sessionId) {
      return Response.json({ ok: false, error: "Missing sessionId" }, { status: 401 });
    }

    const audioResponse = await fetch(`${apiBaseUrl}/api/audio/track/${encodeURIComponent(trackId)}`, {
      headers: {
        "x-gptdj-session-id": sessionId
      },
      cache: "no-store"
    });

    const audioData = (await audioResponse.json().catch(() => null)) as
      | {
          ok?: boolean;
          url?: string;
          error?: string;
        }
      | null;

    if (!audioResponse.ok || !audioData?.ok || !audioData.url) {
      return Response.json(
        { ok: false, error: audioData?.error || "Failed to resolve track audio" },
        { status: audioResponse.status || 502 }
      );
    }

    resolvedSource = audioData.url;
  }

  if (!resolvedSource) {
    return Response.json({ ok: false, error: "Missing url" }, { status: 400 });
  }

  let target: URL;

  try {
    target = new URL(resolvedSource);
  } catch {
    return Response.json({ ok: false, error: "Invalid url" }, { status: 400 });
  }

  if (
    !trackId &&
    (!["http:", "https:"].includes(target.protocol) || !allowedHosts.has(target.hostname))
  ) {
    return Response.json({ ok: false, error: "Audio source is not allowed" }, { status: 403 });
  }

  const requestHeaders = new Headers({
    "User-Agent": "gptdj-web-audio-proxy/1.0"
  });
  const range = request.headers.get("range");

  if (range) {
    requestHeaders.set("range", range);
  }

  const upstream = await fetch(target, {
    headers: requestHeaders,
    cache: "force-cache"
  });

  if (!upstream.ok || !upstream.body) {
    return Response.json(
      { ok: false, error: `Upstream audio fetch failed with status ${upstream.status}` },
      { status: 502 }
    );
  }

  const headers = copyHeaders(upstream);

  return new Response(upstream.body, {
    status: upstream.status,
    headers
  });
}
