import { NextRequest, NextResponse } from "next/server";

// ── What this proxy may read ─────────────────────────────────────────
// Only the demo BAM/BAI pairs of the strhub-demo-data 0.1 release. The URL is
// compared in its normalised form, so "../" or "%2e%2e/" segments (which
// fetch() would resolve to another github.com path) never match.
const ALLOWED_FILE =
  /^https:\/\/github\.com\/Tfronta\/strhub-demo-data\/releases\/download\/0\.1\/HG\d{5}_primary\.bam(?:\.bai)?$/;

// GitHub answers a release download with a redirect to its asset CDN.
// Redirects are followed by hand and only to these hosts.
const ALLOWED_REDIRECT_HOSTS = new Set([
  "objects.githubusercontent.com",
  "release-assets.githubusercontent.com",
]);
const MAX_REDIRECTS = 3;

/** Headers we forward from the upstream response. */
const PASSTHROUGH_HEADERS = [
  "content-length",
  "content-range",
  "accept-ranges",
  "etag",
  "last-modified",
] as const;

function allowedSource(raw: string): URL | null {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.href !== raw) return null;
  return ALLOWED_FILE.test(parsed.href) ? parsed : null;
}

async function fetchFromGitHub(source: URL, headers: HeadersInit): Promise<Response> {
  let current = source;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(current, { headers, redirect: "manual" });
    if (res.status < 300 || res.status >= 400) return res;
    const location = res.headers.get("location");
    if (!location) return res;
    const next = new URL(location, current);
    if (next.protocol !== "https:" || !ALLOWED_REDIRECT_HOSTS.has(next.hostname)) {
      throw new Error("redirect target not allowed");
    }
    current = next;
  }
  throw new Error("too many redirects");
}

// ── GET handler — stream-proxy with Range support ───────────────────
// Same-origin only: the IGV viewer calls it with a relative URL, so no CORS
// headers are sent and other sites cannot use it as a GitHub proxy.
export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url") ?? "";
  const source = allowedSource(url);
  if (!source) {
    return NextResponse.json({ error: "URL not allowed" }, { status: 400 });
  }

  const upstreamHeaders: HeadersInit = {};
  const rangeHeader = req.headers.get("range");
  if (rangeHeader) {
    upstreamHeaders["Range"] = rangeHeader;
  }

  try {
    const upstream = await fetchFromGitHub(source, upstreamHeaders);

    if (!upstream.ok && upstream.status !== 206) {
      return new NextResponse(`Upstream error: ${upstream.status}`, {
        status: upstream.status,
      });
    }

    // BAM/BAI are binary: never pass through an upstream content type.
    const responseHeaders: Record<string, string> = {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": "attachment",
      "X-Content-Type-Options": "nosniff",
    };
    for (const name of PASSTHROUGH_HEADERS) {
      const value = upstream.headers.get(name);
      if (value) {
        responseHeaders[name] = value;
      }
    }

    return new NextResponse(upstream.body as ReadableStream, {
      status: upstream.status, // 200 or 206
      headers: responseHeaders,
    });
  } catch (err: unknown) {
    console.error("[igv-proxy]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Upstream unavailable" }, { status: 502 });
  }
}
