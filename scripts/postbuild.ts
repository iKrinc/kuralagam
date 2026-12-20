/**
 * Runs after `next build` on the static export in out/:
 *  1. Per-page CSP <meta> with SHA-256 hashes of that page's inline scripts (CLAUDE.md §10).
 *  2. JSON-LD (schema.org) for kural and chapter pages, injected as data (no React innerHTML).
 *  3. The service worker: template + precache list + content-hash version → out/sw.js.
 * Fails if an inline event handler or javascript: URL appears in any page.
 */
import { createHash } from "node:crypto";
import { copyFileSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import {
  CHAPTER_COUNT,
  KURAL_COUNT,
  chapterOf,
  type Kural,
  type Meaning,
  type Structure,
} from "../src/lib/data/schema";
import { SITE_URL } from "../src/lib/site";

const ROOT = process.cwd();
const OUT = join(ROOT, "out");

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "_next" ? [] : htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

const sha256 = (s: string) => `'sha256-${createHash("sha256").update(s, "utf8").digest("base64")}'`;
/** Inline <script> elements that execute (JSON-LD and other data blocks are not scripts for CSP). */
const INLINE_SCRIPT =
  /<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/giu;

export function scriptHashes(html: string): string[] {
  return [...new Set([...html.matchAll(INLINE_SCRIPT)].map((m) => sha256(m[1] ?? "")))];
}

export function metaCsp(hashes: string[]): string {
  const scriptSrc = ["'self'", ...hashes].join(" ");
  return `<meta http-equiv="Content-Security-Policy" content="script-src ${scriptSrc}; object-src 'none'; base-uri 'self'">`;
}

/** JSON for embedding inside <script type="application/ld+json">: escape "<" so it can never close the tag. */
const safeJson = (data: unknown) => JSON.stringify(data).replace(/</gu, "\\u003c");

function jsonLdFor(
  rel: string,
  kurals: Kural[],
  structure: Structure,
  english: Map<number, string>,
): unknown | null {
  const kural = rel.match(/^kural[\\/](\d+)\.html$/u);
  if (kural) {
    const n = Number(kural[1]);
    const k = kurals[n - 1];
    if (!k || n > KURAL_COUNT) return null;
    const ch = structure.chapters[chapterOf(n) - 1]!;
    return {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: `திருக்குறள் ${n}`,
      alternateName: `Thirukkural ${n}`,
      text: `${k.l1}\n${k.l2}`,
      inLanguage: "ta",
      author: { "@type": "Person", name: "Thiruvalluvar" },
      isPartOf: {
        "@type": "Chapter",
        name: `${ch.ta} (${ch.en})`,
        url: `${SITE_URL}/chapter/${ch.n}`,
      },
      abstract: english.get(n),
      url: `${SITE_URL}/kural/${n}`,
      license: "https://creativecommons.org/publicdomain/mark/1.0/",
    };
  }
  const chapter = rel.match(/^chapter[\\/](\d+)\.html$/u);
  if (chapter) {
    const c = structure.chapters[Number(chapter[1]) - 1];
    if (!c || c.n > CHAPTER_COUNT) return null;
    return {
      "@context": "https://schema.org",
      "@type": "Chapter",
      name: `${c.ta} (${c.en})`,
      position: c.n,
      inLanguage: "ta",
      url: `${SITE_URL}/chapter/${c.n}`,
      isPartOf: {
        "@type": "Book",
        name: "திருக்குறள் (Thirukkural)",
        author: { "@type": "Person", name: "Thiruvalluvar" },
      },
    };
  }
  return null;
}

/**
 * Next 16's static export writes route-segment prefetch payloads as nested folders
 * (`browse/__next.browse/__PAGE__.txt`) but the client requests the flat, dotted name
 * (`browse/__next.browse.__PAGE__.txt`). Static hosts serve files as they are, so write the flat
 * copies too; otherwise every prefetch 404s and navigation falls back to full page loads.
 */
function flattenSegmentPayloads(dir: string): number {
  let count = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (!statSync(path).isDirectory() || name === "_next") continue;
    if (name.startsWith("__next.")) {
      const walk = (sub: string, prefix: string) => {
        for (const entry of readdirSync(sub)) {
          const p = join(sub, entry);
          if (statSync(p).isDirectory()) walk(p, `${prefix}.${entry}`);
          else if (entry.endsWith(".txt")) {
            copyFileSync(p, join(dir, `${prefix}.${entry}`));
            count++;
          }
        }
      };
      walk(path, name);
    } else count += flattenSegmentPayloads(path);
  }
  return count;
}

/** Fill the service-worker template. Fails the build if a placeholder is missing or left over. */
export function renderServiceWorker(template: string, version: string, precache: string[]): string {
  const slots = ['"__VERSION__"', "__PRECACHE__"];
  for (const slot of slots) {
    if (template.split(slot).length !== 2)
      throw new Error(`sw.template.js must contain ${slot} once`);
  }
  return template
    .replace('"__VERSION__"', JSON.stringify(version))
    .replace("__PRECACHE__", JSON.stringify(precache));
}

function buildServiceWorker(indexHtml: string, offlineHtml: string): void {
  const assets = new Set<string>([
    "/",
    "/offline",
    "/manifest.webmanifest",
    "/favicon.svg",
    "/theme-init.js",
    "/icons/icon-192.png",
  ]);
  for (const html of [indexHtml, offlineHtml]) {
    for (const m of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/gu)) assets.add(m[1]!);
  }
  const list = [...assets].sort();
  const version = createHash("sha256").update(list.join("\n")).digest("hex").slice(0, 12);
  const template = readFileSync(join(ROOT, "scripts", "sw.template.js"), "utf8");
  writeFileSync(join(OUT, "sw.js"), renderServiceWorker(template, version, list));
  console.log(`sw.js ${version}: ${list.length} precached assets`);
}

function main(): void {
  const kurals = JSON.parse(
    readFileSync(join(ROOT, "data/canonical/kurals.ta.json"), "utf8"),
  ) as Kural[];
  const structure = JSON.parse(
    readFileSync(join(ROOT, "data/canonical/structure.json"), "utf8"),
  ) as Structure;
  const english = new Map<number, string>();
  for (let c = 1; c <= CHAPTER_COUNT; c++) {
    for (const m of JSON.parse(
      readFileSync(join(ROOT, `data/meanings/en/${c}.json`), "utf8"),
    ) as Meaning[])
      english.set(m.n, m.text);
  }

  const files = htmlFiles(OUT);
  const allHashes = new Set<string>();
  for (const file of files) {
    let html = readFileSync(file, "utf8");
    if (/\son[a-z]+\s*=\s*["']/iu.test(html.replace(/<script[\s\S]*?<\/script>/giu, "")))
      throw new Error(`inline event handler in ${file}`);
    if (/href="javascript:/iu.test(html)) throw new Error(`javascript: URL in ${file}`);
    const rel = relative(OUT, file).split(sep).join("/");
    const ld = jsonLdFor(rel, kurals, structure, english);
    if (ld)
      html = html.replace(
        "</head>",
        `<script type="application/ld+json">${safeJson(ld)}</script></head>`,
      );
    const hashes = scriptHashes(html);
    hashes.forEach((h) => allHashes.add(h));
    html = html.replace(/<head>/u, `<head>${metaCsp(hashes)}`);
    writeFileSync(file, html);
  }
  console.log(
    `CSP meta written to ${files.length} pages (${allHashes.size} distinct inline-script hashes)`,
  );
  console.log(`flattened ${flattenSegmentPayloads(OUT)} route-segment payloads`);
  buildServiceWorker(
    readFileSync(join(OUT, "index.html"), "utf8"),
    readFileSync(join(OUT, "offline.html"), "utf8"),
  );
}

if (process.argv[1]?.endsWith("postbuild.ts")) main();
