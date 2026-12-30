"use client";

import { KuralsRT, MeaningIndexRT, MeaningsRT, SourcesRT } from "./runtime-schemas";
import type { Kural, Meaning, Source } from "./schema";
import type { Parser } from "@/lib/zod-mini";

function parseOrThrow<T>(schema: Parser<T>, json: unknown): T {
  const r = schema.safeParse(json);
  if (!r.success) throw new Error("invalid data shard");
  return r.data;
}

/**
 * Fetches a same-origin JSON shard with retry and backoff (3 tries), parses it with Zod and
 * memoises it. When the network fails, the service worker cache answers the same request.
 */
const cache = new Map<string, Promise<unknown>>();

export async function fetchWithRetry(url: string, tries = 3): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 0; attempt < tries; attempt++) {
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      lastError = error;
      if (attempt < tries - 1) await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
    }
  }
  throw lastError;
}

function load<T>(url: string, schema: Parser<T>): Promise<T | null> {
  let pending = cache.get(url) as Promise<T | null> | undefined;
  if (!pending) {
    pending = fetchWithRetry(url).then((json) =>
      json === null ? null : parseOrThrow(schema, json),
    );
    pending.catch(() => cache.delete(url));
    cache.set(url, pending);
  }
  return pending;
}

/** Meanings for one language and chapter; null when that language has no data for the chapter. */
export function loadMeanings(lang: string, chapter: number): Promise<Meaning[] | null> {
  return load(`/data/meaning/${encodeURIComponent(lang)}/${chapter}.json`, MeaningsRT);
}

/** The ten Tamil couplets of a chapter. */
export async function loadChapterKurals(chapter: number): Promise<Kural[]> {
  const kurals = await load(`/data/ta/${chapter}.json`, KuralsRT);
  if (!kurals) throw new Error(`no Tamil data for chapter ${chapter}`);
  return kurals;
}

export function loadMeaningIndex(): Promise<Record<string, { chapters: number[] }> | null> {
  return load("/data/meaning/index.json", MeaningIndexRT);
}

export function loadSources(): Promise<Source[] | null> {
  return load("/data/sources.json", SourcesRT);
}

/** Warm the next chapter after the current one is shown. */
export function prefetchMeanings(lang: string, chapter: number): void {
  if (chapter >= 1 && chapter <= 133) void loadMeanings(lang, chapter).catch(() => undefined);
}
