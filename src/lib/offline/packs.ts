"use client";

import { CHAPTER_COUNT } from "@/lib/data/constants";

/** Cache shared with the service worker (scripts/sw.template.js), so downloaded packs work offline. */
export const DATA_CACHE = "kuralagam-data-v1";

export function canDownload(): boolean {
  return typeof window !== "undefined" && "caches" in window;
}

export function packUrls(lang: string, chapters: number[]): string[] {
  const core = [
    "/data/structure.json",
    "/data/sources.json",
    "/data/meaning/index.json",
    "/data/search-index.json",
  ];
  const tamil = Array.from({ length: CHAPTER_COUNT }, (_, i) => `/data/ta/${i + 1}.json`);
  const meanings = chapters.map((c) => `/data/meaning/${encodeURIComponent(lang)}/${c}.json`);
  // English is the fallback for anything missing, so every pack carries it.
  const english = Array.from({ length: CHAPTER_COUNT }, (_, i) => `/data/meaning/en/${i + 1}.json`);
  return [...new Set([...core, ...tamil, ...meanings, ...english])];
}

/** Downloads a language pack in small batches, reporting progress. Resolves false if interrupted. */
export async function downloadPack(
  urls: string[],
  onProgress: (done: number, total: number) => void,
): Promise<boolean> {
  const cache = await caches.open(DATA_CACHE).catch(() => null);
  if (!cache) return false;
  let done = 0;
  for (let i = 0; i < urls.length; i += 8) {
    const batch = urls.slice(i, i + 8);
    try {
      await Promise.all(
        batch.map(async (url) => {
          const res = await fetch(url, { credentials: "same-origin" });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          await cache.put(url, res);
        }),
      );
    } catch {
      return false;
    }
    done += batch.length;
    onProgress(done, urls.length);
  }
  return true;
}

/**
 * Languages whose whole pack is stored. Every file is checked: ordinary reading fills the same
 * cache one chapter at a time, so a few files prove nothing.
 */
export async function downloadedPacks(
  index: Record<string, { chapters: number[] }>,
): Promise<string[]> {
  if (!canDownload()) return [];
  const cache = await caches.open(DATA_CACHE);
  const stored = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  return Object.entries(index)
    .filter(([lang, v]) => packUrls(lang, v.chapters).every((u) => stored.has(u)))
    .map(([lang]) => lang);
}
