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
  return [...core, ...tamil, ...meanings];
}

/** Downloads a language pack in small batches, reporting progress. Resolves false if interrupted. */
export async function downloadPack(
  urls: string[],
  onProgress: (done: number, total: number) => void,
): Promise<boolean> {
  const cache = await caches.open(DATA_CACHE);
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

export async function isPackDownloaded(lang: string, chapters: number[]): Promise<boolean> {
  if (!canDownload() || chapters.length === 0) return false;
  const cache = await caches.open(DATA_CACHE);
  const last = await cache.match(
    `/data/meaning/${encodeURIComponent(lang)}/${chapters.at(-1)}.json`,
  );
  return !!last;
}
