"use client";

import MiniSearch, { type AsPlainObject, type SearchResult } from "minisearch";
import { KURAL_COUNT, chapterOf } from "@/lib/data/constants";
import { fetchWithRetry, loadChapterKurals } from "@/lib/data/client";
import type { Kural } from "@/lib/data/schema";
import { SEARCH_OPTIONS, type SearchDoc } from "./options";

let index: Promise<MiniSearch<SearchDoc>> | null = null;

export function loadSearchIndex(): Promise<MiniSearch<SearchDoc>> {
  if (!index) {
    index = fetchWithRetry("/data/search-index.json").then((json) => {
      if (!json) throw new Error("no search index");
      return MiniSearch.loadJS<SearchDoc>(json as AsPlainObject, SEARCH_OPTIONS);
    });
    index.catch(() => {
      index = null;
    });
  }
  return index;
}

/** Queries are capped and cleaned before use (CLAUDE.md §10). */
export function cleanQuery(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/[\p{C}]/gu, "")
    .slice(0, 80)
    .trim();
}

export function asKuralNumber(q: string): number | null {
  const n = /^\d{1,4}$/u.test(q) ? Number(q) : NaN;
  return n >= 1 && n <= KURAL_COUNT ? n : null;
}

export type Hit = { kural: Kural; terms: string[]; score: number };

export async function search(q: string, limit = 30): Promise<Hit[]> {
  const mini = await loadSearchIndex();
  const results: SearchResult[] = mini.search(q).slice(0, limit);
  const chapters = [...new Set(results.map((r) => chapterOf(Number(r.id))))];
  const loaded = new Map(
    await Promise.all(chapters.map(async (c) => [c, await loadChapterKurals(c)] as const)),
  );
  return results.flatMap((r) => {
    const n = Number(r.id);
    const kural = loaded.get(chapterOf(n))?.find((k) => k.n === n);
    return kural ? [{ kural, terms: r.terms, score: r.score }] : [];
  });
}
