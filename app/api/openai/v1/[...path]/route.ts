import { NextRequest } from "next/server";

export const runtime = "nodejs";

const UPSTREAM_BASE = "https://api.openai.com/v1";

// RFC 7230 hop-by-hop headers — нельзя проксировать
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
]);

function forwardHeaders(inHeaders: Headers) {
  const out = new Headers();

  inHeaders.forEach((value, key) => {
    const k = key.toLowerCase();
    if (k === "host") return;
    if (HOP_BY_HOP.has(k)) return;
    out.set(key, value);
  });

  return out;
}

async function handler(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  const { path } = await ctx.params;

  // сохраняем query string
  const url = new URL(req.url);
  const upstreamUrl = `${UPSTREAM_BASE}/${path.join("/")}${url.search}`;

  const upstreamRes = await fetch(upstreamUrl, {
    method: req.method,
    headers: forwardHeaders(req.headers),
    body: req.body,
    // требуется для streaming body в Node
    // @ts-expect-error
    duplex: "half",
  });

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    statusText: upstreamRes.statusText,
    headers: forwardHeaders(upstreamRes.headers),
  });
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const OPTIONS = handler;
