"use client";

import MiniSearch, { type SearchResult } from "minisearch";
import { KURAL_COUNT, chapterOf } from "@/lib/data/constants";
import { KuralsRT } from "@/lib/data/runtime-schemas";
import type { Kural } from "@/lib/data/schema";
import { SEARCH_OPTIONS, type SearchDoc } from "./options";

let index: Promise<MiniSearch<SearchDoc>> | null = null;

export function loadSearchIndex(): Promise<MiniSearch<SearchDoc>> {
  if (!index) {
    index = fetch("/data/search-index.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      })
      .then((json) => MiniSearch.loadJSON<SearchDoc>(json, SEARCH_OPTIONS));
    index.catch(() => {
      index = null;
    });
  }
  return index;
}

const shards = new Map<number, Promise<Kural[]>>();
export function loadChapterKurals(ch: number): Promise<Kural[]> {
  let p = shards.get(ch);
  if (!p) {
    p = fetch(`/data/ta/${ch}.json`)
      .then((r) => r.json())
      .then((j) => KuralsRT.parse(j));
    p.catch(() => shards.delete(ch));
    shards.set(ch, p);
  }
  return p;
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
