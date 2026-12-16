// Daily quests and star ratings: pure rules, no I/O (unit-tested in tests/unit/game.test.ts).

/** What happened today, on this device. Reset when the local day changes. */
export type Daily = {
  day: number;
  /** Leaves restored (any craft finished successfully). */
  leaves: number;
  /** Longest run of correct taps in a row. */
  combo: number;
  /** Leaves finished without a single slip. */
  clean: number;
  /** Words caught in "Catch the falling leaves". */
  caught: number;
  /** Ink earned from crafts (not from quest rewards). */
  ink: number;
  /** Quest ids whose reward has been claimed today. */
  claimed: string[];
};

export const emptyDaily = (day: number): Daily => ({
  day,
  leaves: 0,
  combo: 0,
  clean: 0,
  caught: 0,
  ink: 0,
  claimed: [],
});

/** Today's record, or a fresh one when the stored record is from another day. */
export const dailyFor = (d: Daily | undefined, day: number): Daily =>
  d && d.day === day ? d : emptyDaily(day);

export type Quest = {
  id: string;
  metric: "leaves" | "combo" | "clean" | "caught" | "ink";
  goal: number;
  reward: number;
};

export const QUESTS: readonly Quest[] = [
  { id: "leaves3", metric: "leaves", goal: 3, reward: 15 },
  { id: "leaves6", metric: "leaves", goal: 6, reward: 30 },
  { id: "combo5", metric: "combo", goal: 5, reward: 15 },
  { id: "combo10", metric: "combo", goal: 10, reward: 25 },
  { id: "clean1", metric: "clean", goal: 1, reward: 10 },
  { id: "clean3", metric: "clean", goal: 3, reward: 25 },
  { id: "caught12", metric: "caught", goal: 12, reward: 20 },
  { id: "ink40", metric: "ink", goal: 40, reward: 20 },
];

/**
 * Three quests for a day, the same for everyone on that day: one about restoring leaves, and two
 * others drawn from the rest so the board changes from day to day.
 */
export function questsFor(day: number): Quest[] {
  const leaf = QUESTS.filter((q) => q.metric === "leaves");
  const rest = QUESTS.filter((q) => q.metric !== "leaves");
  const a = rest[((day % rest.length) + rest.length) % rest.length]!;
  let b = rest[(((day * 7 + 3) % rest.length) + rest.length) % rest.length]!;
  if (b.metric === a.metric) b = rest[(rest.indexOf(a) + 2) % rest.length]!;
  return [leaf[Math.abs(day) % leaf.length]!, a, b];
}

export const questProgress = (q: Quest, d: Daily): number => Math.min(d[q.metric], q.goal);
export const questDone = (q: Quest, d: Daily): boolean => d[q.metric] >= q.goal;
export const questClaimable = (q: Quest, d: Daily): boolean =>
  questDone(q, d) && !d.claimed.includes(q.id);

/** Lesson stars: three for no slips, two for a few, one for finishing at all. */
export function lessonStars(mistakes: number): 1 | 2 | 3 {
  if (mistakes === 0) return 3;
  return mistakes <= 3 ? 2 : 1;
}

/** Stars on a bundle's trail stone: half restored, fully restored, all gold. */
export function bundleStars(done: number, gold: number): 0 | 1 | 2 | 3 {
  if (gold >= 10) return 3;
  if (done >= 10) return 2;
  return done >= 5 ? 1 : 0;
}
