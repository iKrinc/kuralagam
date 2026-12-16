"use client";

import { echoSources, echoVoiceFor } from "@/lib/audio/echo";
import { loadMeanings } from "@/lib/data/client";
import { CHAPTER_COUNT, chapterOf, chapterRange } from "@/lib/data/constants";
import { kuralOfTheDay } from "@/lib/data/kural-of-day";
import type { Kural, Meaning } from "@/lib/data/schema";
import { epochDay, isDue, pickLeaves, type LeafState } from "@/lib/game/rules";
import { gameStore } from "@/lib/game/store";
import { loadChapterKurals } from "@/lib/search/client";
import type { EchoVoice } from "./EchoCraft";

export type Mode = { kind: "bundle"; bundle: number } | { kind: "review" } | { kind: "daily" };
export type CraftId = "etch" | "mend" | "catch" | "echo" | "first";
export type Step = { n: number; craft: CraftId; voice?: EchoVoice };
export type Loaded = {
  steps: Step[];
  kurals: Map<number, Kural>;
  bundles: Map<number, Kural[]>;
  meanings: Map<number, Meaning>;
};

/** The lesson mode from the URL ("review", "daily" or "b<n>"); anything else means bundle 1. */
export function readModeKey(search: string): string {
  const q = new URLSearchParams(search);
  if (q.get("review") === "1") return "review";
  if (q.get("daily") === "1") return "daily";
  const b = Number(q.get("bundle"));
  return Number.isInteger(b) && b >= 1 && b <= CHAPTER_COUNT ? `b${b}` : "b1";
}

export function parseMode(raw: string | null): Mode | null {
  if (raw === "review") return { kind: "review" };
  if (raw === "daily") return { kind: "daily" };
  if (typeof raw === "string" && raw.startsWith("b"))
    return { kind: "bundle", bundle: Number(raw.slice(1)) };
  return null;
}

/**
 * Vary the crafts. New leaves are mostly etched, every third caught from the wind. Etched leaves
 * rotate through mend, catch and (when something can sound) echo; mended leaves add first letters.
 */
export function craftFor(
  tier: number,
  i: number,
  n: number,
  round: number,
  canEcho: boolean,
): CraftId {
  if (tier < 2) return i % 3 === 1 ? "catch" : "etch";
  const options: CraftId[] = ["mend", "catch"];
  if (canEcho) options.push("echo");
  if (tier >= 3) options.push("first");
  return options[(n + round) % options.length]!;
}

function pickNumbers(mode: Mode, leaves: Record<string, LeafState>, round: number): number[] {
  const today = epochDay(new Date());
  if (mode.kind === "daily") return [kuralOfTheDay(new Date())];
  if (mode.kind === "review")
    return Object.entries(leaves)
      .filter(([, l]) => isDue(l, today))
      .sort((a, b) => a[1].due - b[1].due)
      .slice(0, 5)
      .map(([n]) => Number(n));
  const [first, last] = chapterRange(mode.bundle);
  const all = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return pickLeaves(all, leaves, today, 3 + (round % 2));
}

export async function loadLesson(mode: Mode, lang: string, round: number): Promise<Loaded> {
  const leaves = gameStore.get().leaves as Record<string, LeafState>;
  const numbers = pickNumbers(mode, leaves, round);
  const chapters = [...new Set(numbers.map(chapterOf))];
  const [shards, meaningShards, sources] = await Promise.all([
    Promise.all(chapters.map(loadChapterKurals)),
    Promise.all(
      chapters.map(
        async (c) =>
          (await loadMeanings(lang, c).catch(() => null)) ??
          (await loadMeanings("en", c).catch(() => null)) ??
          [],
      ),
    ),
    echoSources().catch(() => ({ tts: false, clips: new Set<number>() })),
  ]);
  const bundles = new Map(chapters.map((c, i) => [c, shards[i]!]));
  const kurals = new Map(shards.flat().map((k) => [k.n, k]));
  const meanings = new Map(meaningShards.flat().map((m) => [m.n, m]));
  const steps = numbers.map((n, i): Step => {
    const voice = echoVoiceFor(n, sources) ?? undefined;
    // The daily ritual always ends by etching the day's leaf.
    const craft =
      mode.kind === "daily" ? "etch" : craftFor(leaves[n]?.tier ?? 0, i, n, round, !!voice);
    return { n, craft, voice };
  });
  return { steps, kurals, bundles, meanings };
}
