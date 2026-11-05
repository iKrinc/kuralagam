import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CSP, netlifyHeaders, vercelConfig } from "../../scripts/lib/headers";
import { metaCsp, scriptHashes } from "../../scripts/postbuild";

const root = process.cwd();

describe("security headers (CLAUDE.md §10)", () => {
  it("vercel.json and public/_headers match the generator (run `pnpm headers`)", () => {
    expect(JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"))).toEqual(vercelConfig());
    expect(readFileSync(join(root, "public/_headers"), "utf8")).toBe(netlifyHeaders());
  });

  it("CSP has every required directive", () => {
    for (const d of [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "worker-src 'self'",
      "upgrade-insecure-requests",
    ]) {
      expect(CSP).toContain(d);
    }
  });

  it("sets HSTS, nosniff, referrer, permissions, COOP and CORP on every path", () => {
    const all = vercelConfig().headers as {
      source: string;
      headers: { key: string; value: string }[];
    }[];
    const keys = all.find((r) => r.source === "/(.*)")!.headers.map((h) => h.key);
    expect(keys).toEqual(
      expect.arrayContaining([
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
        "Cross-Origin-Resource-Policy",
      ]),
    );
  });

  it("hashes inline scripts but not JSON-LD or external scripts", () => {
    const html = `<script>a()</script><script src="/x.js"></script><script type="application/ld+json">{}</script>`;
    const hashes = scriptHashes(html);
    expect(hashes).toHaveLength(1);
    expect(metaCsp(hashes)).toContain("script-src 'self' 'sha256-");
  });

  it("built pages carry the per-page CSP meta when out/ exists", () => {
    let html: string;
    try {
      html = readFileSync(join(root, "out/kural/1.html"), "utf8");
    } catch {
      return; // not built in this run
    }
    expect(html).toMatch(
      /<meta http-equiv="Content-Security-Policy" content="script-src 'self'( 'sha256-[^']+')+/u,
    );
    expect(html).toContain('"@type":"CreativeWork"');
  });
});
