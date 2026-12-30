// Single source of truth for HTTP headers (CLAUDE.md §10). scripts/headers.ts writes vercel.json and
// public/_headers from this, and tests/unit/headers.test.ts fails if either drifts.

/**
 * Outer CSP sent as a header. script-src allows 'unsafe-inline' here only as an upper bound: every
 * HTML page also carries a <meta> CSP with that page's exact SHA-256 script hashes (written by
 * scripts/postbuild.ts). Browsers enforce both, so the effective script policy is hash-based.
 */
export const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": CSP,
  "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy":
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export type HeaderRule = { source: string; headers: Record<string, string> };

export const HEADER_RULES: HeaderRule[] = [
  {
    source: "/(.*)",
    headers: { ...SECURITY_HEADERS, "Cache-Control": "public, max-age=0, must-revalidate" },
  },
  {
    source: "/_next/static/(.*)",
    headers: { "Cache-Control": "public, max-age=31536000, immutable" },
  },
  { source: "/icons/(.*)", headers: { "Cache-Control": "public, max-age=604800" } },
  {
    source: "/data/(.*)",
    headers: { "Cache-Control": "public, max-age=0, s-maxage=3600, must-revalidate" },
  },
  {
    source: "/sw.js",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  },
  { source: "/sw-kill.json", headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } },
];

/** Vercel route pattern → Netlify/Cloudflare `_headers` path pattern. */
const toNetlifyPath = (source: string) => source.replace("(.*)", "*");

export function vercelConfig(): Record<string, unknown> {
  return {
    $schema: "https://openapi.vercel.sh/vercel.json",
    framework: null,
    installCommand: "corepack enable pnpm && pnpm install --frozen-lockfile",
    buildCommand: "pnpm build",
    outputDirectory: "out",
    cleanUrls: true,
    trailingSlash: false,
    headers: HEADER_RULES.map((r) => ({
      source: r.source,
      headers: Object.entries(r.headers).map(([key, value]) => ({ key, value })),
    })),
  };
}

/**
 * These hosts join a header that matches several rules instead of letting the last one win, so the
 * site-wide Cache-Control is left out; "max-age=0, must-revalidate" is their default anyway.
 */
const netlifyEntries = (r: HeaderRule) =>
  Object.entries(r.headers).filter(([k]) => !(r.source === "/(.*)" && k === "Cache-Control"));

export function netlifyHeaders(): string {
  return `${HEADER_RULES.map((r) => [toNetlifyPath(r.source), ...netlifyEntries(r).map(([k, v]) => `  ${k}: ${v}`)].join("\n")).join("\n\n")}\n`;
}
