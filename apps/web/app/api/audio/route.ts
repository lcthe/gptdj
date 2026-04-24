import { NextRequest } from "next/server";

const allowedHosts = new Set(["soundhelix.com", "www.soundhelix.com"]);

export async function GET(request: NextRequest) {
  const source = request.nextUrl.searchParams.get("url");

  if (!source) {
    return Response.json({ ok: false, error: "Missing url" }, { status: 400 });
  }

  let target: URL;

  try {
    target = new URL(source);
  } catch {
    return Response.json({ ok: false, error: "Invalid url" }, { status: 400 });
  }

  if (!["http:", "https:"].includes(target.protocol) || !allowedHosts.has(target.hostname)) {
    return Response.json({ ok: false, error: "Audio source is not allowed" }, { status: 403 });
  }

  const upstream = await fetch(target, {
    headers: {
      "User-Agent": "gptdj-web-audio-proxy/1.0"
    },
    cache: "force-cache"
  });

  if (!upstream.ok || !upstream.body) {
    return Response.json(
      { ok: false, error: `Upstream audio fetch failed with status ${upstream.status}` },
      { status: 502 }
    );
  }

  const headers = new Headers();
  const contentType = upstream.headers.get("content-type");
  const contentLength = upstream.headers.get("content-length");
  const acceptRanges = upstream.headers.get("accept-ranges");

  if (contentType) {
    headers.set("content-type", contentType);
  }

  if (contentLength) {
    headers.set("content-length", contentLength);
  }

  if (acceptRanges) {
    headers.set("accept-ranges", acceptRanges);
  }

  headers.set("cache-control", "public, max-age=3600, s-maxage=3600");

  return new Response(upstream.body, {
    status: 200,
    headers
  });
}
