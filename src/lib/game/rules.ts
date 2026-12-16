// Pure game rules for "Olai — restore the library" (docs/PLAN-v2.md §3). No I/O, fully unit-tested.

/** Mastery of one leaf (kural): 0 unseen, 1 found, 2 etched, 3 mended, 4 lit (gold). */
export type Tier = 0 | 1 | 2 | 3 | 4;

export type LeafState = {
  tier: Tier;
  /** Index into INTERVALS: how far up the review ladder the leaf is. */
  step: number;
  /** Epoch day (local) when the leaf next fades and wants relighting. */
  due: number;
  /** Epoch day of the last successful recall. */
  last: number;
};

export type Craft = "etch" | "mend" | "catch" | "echo" | "first" | "bind";

/** Review ladder in days (SM-2-lite): each successful recall of a due leaf climbs one step. */
export const INTERVALS = [1, 3, 7, 16, 35, 80] as const;

/** Local calendar day number, so "today" follows the learner's own midnight. */
export function epochDay(date: Date): number {
  return Math.floor((date.getTime() - date.getTimezoneOffset() * 60_000) / 86_400_000);
}

export const isDue = (leaf: LeafState | undefined, today: number): boolean =>
  !!leaf && leaf.tier > 0 && leaf.due <= today;

/**
 * Apply the outcome of a craft on a leaf. Success on a due (or new) leaf climbs the ladder;
 * success on a not-yet-due leaf only keeps it fresh; failure drops it back to step 0 (due tomorrow).
 */
export function review(
  leaf: LeafState | undefined,
  craft: Craft,
  success: boolean,
  today: number,
): LeafState {
  const prev: LeafState = leaf ?? { tier: 0, step: 0, due: today, last: 0 };
  if (!success) return { ...prev, tier: Math.max(prev.tier, 1) as Tier, step: 0, due: today + 1 };
  const wasDue = prev.tier === 0 || prev.due <= today;
  const step = wasDue
    ? Math.min(prev.tier === 0 ? 0 : prev.step + 1, INTERVALS.length - 1)
    : prev.step;
  // Ordering crafts (etch, catch, echo) prove the leaf is "etched"; recalling holes or the whole
  // couplet from first letters proves it "mended".
  const craftTier: Tier = craft === "mend" || craft === "first" ? 3 : craft === "bind" ? 1 : 2;
  // A leaf turns gold once it has been recalled successfully at a week-or-longer interval.
  const tier = (step >= 2 && prev.tier >= 3 ? 4 : Math.max(prev.tier, craftTier, 1)) as Tier;
  return { tier, step, due: today + INTERVALS[step]!, last: today };
}

/**
 * Ink (XP) for one craft: rewards recall, not activity (research: points for mere activity
 * push learners to grind). Due/new leaves earn full ink; early practice earns a token amount.
 */
export function inkFor(
  leaf: LeafState | undefined,
  success: boolean,
  mistakes: number,
  today: number,
): number {
  if (!success) return 0;
  const due = !leaf || leaf.tier === 0 || leaf.due <= today;
  if (!due) return 2;
  return Math.max(4, 12 - mistakes * 3);
}

export const RANKS = [
  { id: "student", ta: "மாணாக்கர்", en: "Student", ink: 0 },
  { id: "scribe", ta: "எழுத்தர்", en: "Scribe", ink: 150 },
  { id: "copyist", ta: "ஏடெழுதி", en: "Copyist", ink: 500 },
  { id: "poet", ta: "புலவர்", en: "Poet", ink: 1200 },
  { id: "teacher", ta: "ஆசான்", en: "Teacher", ink: 2600 },
  { id: "sage", ta: "சான்றோர்", en: "Sage", ink: 5200 },
] as const;
export type Rank = (typeof RANKS)[number];

export function rankFor(ink: number): { rank: Rank; next: Rank | null; progress: number } {
  let i = 0;
  while (i + 1 < RANKS.length && ink >= RANKS[i + 1]!.ink) i++;
  const rank = RANKS[i]!;
  const next = RANKS[i + 1] ?? null;
  const progress = next ? (ink - rank.ink) / (next.ink - rank.ink) : 1;
  return { rank, next, progress };
}

export type Lamp = { lastDay: number; streak: number; restWeek: number };

/**
 * The daily lamp: lit by finishing one lesson. Missing one day is forgiven once per week
 * (a rest day), so the streak never punishes a single busy day.
 */
export function tendLamp(lamp: Lamp, today: number): Lamp {
  if (lamp.lastDay === today) return lamp;
  const week = Math.floor(today / 7);
  const gap = today - lamp.lastDay;
  if (lamp.lastDay > 0 && gap === 1)
    return { lastDay: today, streak: lamp.streak + 1, restWeek: lamp.restWeek };
  if (lamp.lastDay > 0 && gap === 2 && lamp.restWeek !== week)
    return { lastDay: today, streak: lamp.streak + 1, restWeek: week };
  return { lastDay: today, streak: 1, restWeek: lamp.restWeek };
}

/** Is the lamp still burning today (lit today, or yesterday, or within an unused rest day)? */
export function lampLit(lamp: Lamp, today: number): boolean {
  if (lamp.lastDay === 0) return false;
  const gap = today - lamp.lastDay;
  return gap <= 1 || (gap === 2 && lamp.restWeek !== Math.floor(today / 7));
}

/** The five tiṇai and their times of day (Tolkāppiyam): the flower earned depends on when you play. */
export const TINAI = [
  { id: "marutham", ta: "மருதம்", en: "Marutham", land: "farmland", time: "dawn", from: 4, to: 10 },
  { id: "paalai", ta: "பாலை", en: "Paalai", land: "wasteland", time: "noon", from: 10, to: 14 },
  {
    id: "neythal",
    ta: "நெய்தல்",
    en: "Neythal",
    land: "seashore",
    time: "afternoon",
    from: 14,
    to: 18,
  },
  { id: "mullai", ta: "முல்லை", en: "Mullai", land: "forest", time: "evening", from: 18, to: 22 },
  {
    id: "kurinji",
    ta: "குறிஞ்சி",
    en: "Kurinji",
    land: "mountains",
    time: "night",
    from: 22,
    to: 4,
  },
] as const;
export type TinaiId = (typeof TINAI)[number]["id"];

export function tinaiAt(hour: number): (typeof TINAI)[number] {
  return (
    TINAI.find((t) =>
      t.from < t.to ? hour >= t.from && hour < t.to : hour >= t.from || hour < t.to,
    ) ?? TINAI[4]
  );
}

/** Which leaves to practise in a bundle: due leaves first, then new ones, then the weakest. */
export function pickLeaves(
  numbers: number[],
  leaves: Record<string, LeafState>,
  today: number,
  count = 3,
): number[] {
  const score = (n: number) => {
    const l = leaves[n];
    if (!l || l.tier === 0) return 1; // new
    if (l.due <= today) return 0; // due first
    return 2 + l.step + l.tier / 10; // weakest of the rest
  };
  return [...numbers].sort((a, b) => score(a) - score(b) || a - b).slice(0, count);
}
