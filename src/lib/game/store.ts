"use client";

import { createPersistentStore, useStore } from "@/lib/storage/persistent";
import { z, type Output } from "@/lib/zod-mini";
import { ACHIEVEMENTS, newlyEarned, type Achievement, type GameSnapshot } from "./achievements";
import { dailyFor, questClaimable, type Daily, type Quest } from "./quests";
import {
  epochDay,
  inkFor,
  rankFor,
  review,
  tendLamp,
  tinaiAt,
  type Craft,
  type Rank,
  type TinaiId,
} from "./rules";

/** All game progress, on this device only (docs/PLAN-v2.md §3.6). Versioned for future migrations. */
const LeafSchema = z.object({
  tier: z.number().check(z.int(), z.minimum(0), z.maximum(4)),
  step: z.number().check(z.int(), z.minimum(0), z.maximum(10)),
  due: z.number(),
  last: z.number(),
});
const TINAI_IDS = ["marutham", "paalai", "neythal", "mullai", "kurinji"] as const;
const count = () => z.number().check(z.int(), z.minimum(0), z.maximum(100_000));
const DailySchema = z.object({
  day: z.number(),
  leaves: count(),
  combo: count(),
  clean: count(),
  caught: count(),
  ink: count(),
  claimed: z.array(z.string().check(z.maxLength(20))).check(z.maxLength(20)),
});

const GameSchema = z.object({
  v: z.literal(1),
  leaves: z.record(z.string().check(z.regex(/^\d{1,4}$/u)), LeafSchema),
  ink: z.number().check(z.minimum(0)),
  lamp: z.object({ lastDay: z.number(), streak: z.number(), restWeek: z.number() }),
  flowers: z.array(z.enum(TINAI_IDS)).check(z.maxLength(200)),
  achievements: z.record(z.string().check(z.maxLength(40)), z.number()),
  stats: z.object({
    lessons: z.number(),
    perfectEcho: z.number(),
    languagesRead: z.array(z.string().check(z.maxLength(16))).check(z.maxLength(100)),
    lateLessons: z.number(),
  }),
  daily: z.optional(DailySchema),
});
export type GameState = Output<typeof GameSchema>;

export const EMPTY_GAME: GameState = {
  v: 1,
  leaves: {},
  ink: 0,
  lamp: { lastDay: 0, streak: 0, restWeek: -1 },
  flowers: [],
  achievements: {},
  stats: { lessons: 0, perfectEcho: 0, languagesRead: [], lateLessons: 0 },
};

export const gameStore = createPersistentStore<GameState>(
  "game",
  GameSchema,
  EMPTY_GAME,
  256 * 1024,
);

export function useGame(): GameState {
  return useStore(gameStore, EMPTY_GAME);
}

const snapshot = (g: GameState): GameSnapshot => ({
  leaves: g.leaves as GameSnapshot["leaves"],
  ink: g.ink,
  lamp: g.lamp,
  flowers: g.flowers,
  stats: g.stats,
});

/** Record one craft on one leaf; returns the ink earned. */
/** Today's record, reset at local midnight. */
export function dailyOf(game: GameState, today: number): Daily {
  return dailyFor(game.daily, today);
}

function bumpDaily(g: GameState, today: number, patch: (d: Daily) => Partial<Daily>): GameState {
  const d = dailyFor(g.daily, today);
  return { ...g, daily: { ...d, ...patch(d) } };
}

/** Longest run of correct taps today (only ever rises). */
export function recordCombo(combo: number, now = new Date()): void {
  const g = gameStore.get();
  const today = epochDay(now);
  if (combo <= dailyFor(g.daily, today).combo) return;
  gameStore.set(bumpDaily(g, today, () => ({ combo })));
}

export function recordCaught(words: number, now = new Date()): void {
  gameStore.set(bumpDaily(gameStore.get(), epochDay(now), (d) => ({ caught: d.caught + words })));
}

/** Claim a finished quest's ink once per day; returns the ink added (0 if not claimable). */
export function claimQuest(q: Quest, now = new Date()): number {
  const g = gameStore.get();
  const today = epochDay(now);
  const d = dailyFor(g.daily, today);
  if (!questClaimable(q, d)) return 0;
  gameStore.set({ ...g, ink: g.ink + q.reward, daily: { ...d, claimed: [...d.claimed, q.id] } });
  return q.reward;
}

/** The Kural-of-the-day ritual's bonus, once per local day. */
export const RITUAL_INK = 20;
export const ritualDone = (g: GameState, today: number): boolean =>
  dailyFor(g.daily, today).claimed.includes("ritual");

export function claimRitual(now = new Date()): number {
  const g = gameStore.get();
  const today = epochDay(now);
  if (ritualDone(g, today)) return 0;
  const d = dailyFor(g.daily, today);
  gameStore.set({
    ...g,
    ink: g.ink + RITUAL_INK,
    daily: { ...d, claimed: [...d.claimed, "ritual"] },
  });
  return RITUAL_INK;
}

/** The library file: the whole game state with a small header, for export and import. */
export const LIBRARY_KIND = "kuralagam-library";
export function libraryFile(g: GameState, now = new Date()): string {
  return JSON.stringify({ kind: LIBRARY_KIND, exported: now.toISOString(), game: g });
}

/** Parse a library file (untrusted): null unless it is one and its game state validates. */
export function parseLibrary(text: string): GameState | null {
  if (text.length > 256 * 1024) return null;
  try {
    const raw: unknown = JSON.parse(text);
    if (typeof raw !== "object" || raw === null) return null;
    const file = raw as { kind?: unknown; game?: unknown };
    if (file.kind !== LIBRARY_KIND) return null;
    const parsed = GameSchema.safeParse(file.game);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function replaceLibrary(g: GameState): void {
  gameStore.set(g);
}

/** Pay ink for a hint; false (and nothing spent) when there is not enough. */
export function spendInk(amount: number): boolean {
  const g = gameStore.get();
  if (g.ink < amount) return false;
  gameStore.set({ ...g, ink: g.ink - amount });
  return true;
}

export function recordCraft(
  n: number,
  craft: Craft,
  success: boolean,
  mistakes: number,
  now = new Date(),
): number {
  const today = epochDay(now);
  const g = gameStore.get();
  const prev = g.leaves[n] as GameSnapshot["leaves"][string] | undefined;
  const ink = inkFor(prev, success, mistakes, today);
  const next = bumpDaily(g, today, (d) => ({
    leaves: d.leaves + (success ? 1 : 0),
    clean: d.clean + (success && mistakes === 0 ? 1 : 0),
    ink: d.ink + ink,
  }));
  gameStore.set({
    ...next,
    ink: g.ink + ink,
    leaves: { ...g.leaves, [n]: review(prev, craft, success, today) },
  });
  return ink;
}

export function recordLanguageRead(lang: string): void {
  const g = gameStore.get();
  if (g.stats.languagesRead.includes(lang)) return;
  gameStore.set({ ...g, stats: { ...g.stats, languagesRead: [...g.stats.languagesRead, lang] } });
}

export type LessonResult = {
  ink: number;
  flower: TinaiId | null;
  lampStreak: number;
  rankUp: Rank | null;
  achievements: Achievement[];
};

/**
 * Close a lesson: tend the lamp, award the flower of the current tiṇai when a bundle is complete,
 * and work out rank-ups and newly earned achievements relative to `before`.
 */
export function finishLesson(
  before: GameState,
  opts: { bundleComplete: boolean; perfectEcho?: boolean },
  now = new Date(),
): LessonResult {
  const today = epochDay(now);
  const hour = now.getHours();
  const g = gameStore.get();
  const tinai = tinaiAt(hour);
  const flower = opts.bundleComplete ? tinai.id : null;
  const next: GameState = {
    ...g,
    lamp: tendLamp(g.lamp, today),
    flowers: flower ? [...g.flowers, flower].slice(-200) : g.flowers,
    stats: {
      ...g.stats,
      lessons: g.stats.lessons + 1,
      perfectEcho: g.stats.perfectEcho + (opts.perfectEcho ? 1 : 0),
      lateLessons: g.stats.lateLessons + (tinai.id === "kurinji" ? 1 : 0),
    },
  };
  const earned = newlyEarned(
    snapshot(before),
    snapshot(next),
    new Set(Object.keys(before.achievements)),
  );
  for (const a of earned) next.achievements = { ...next.achievements, [a.id]: today };
  gameStore.set(next);
  const beforeRank = rankFor(before.ink).rank;
  const afterRank = rankFor(next.ink).rank;
  return {
    ink: next.ink - before.ink,
    flower,
    lampStreak: next.lamp.streak,
    rankUp: afterRank.id !== beforeRank.id ? afterRank : null,
    achievements: earned,
  };
}

export function earnedAchievements(g: GameState): Achievement[] {
  return ACHIEVEMENTS.filter((a) => a.id in g.achievements);
}
