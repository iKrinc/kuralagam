import { ACHIEVEMENTS, newlyEarned, type GameSnapshot } from "@/lib/game/achievements";
import {
  INTERVALS,
  inkFor,
  isDue,
  lampLit,
  pickLeaves,
  rankFor,
  review,
  tendLamp,
  tinaiAt,
  type LeafState,
} from "@/lib/game/rules";

const T = 20_000; // an arbitrary "today" (epoch day)

describe("spaced review", () => {
  it("a new leaf etched correctly is due tomorrow at tier 2", () => {
    const l = review(undefined, "etch", true, T);
    expect(l).toEqual({ tier: 2, step: 0, due: T + 1, last: T });
  });

  it("climbs the ladder only when recalled on or after the due day", () => {
    let l = review(undefined, "etch", true, T);
    l = review(l, "mend", true, T); // not due yet: stays on step 0
    expect(l.step).toBe(0);
    l = review(l, "mend", true, T + 1);
    expect(l.step).toBe(1);
    expect(l.due).toBe(T + 1 + INTERVALS[1]);
  });

  it("turns gold after a week-long recall of a mended leaf, and failure resets", () => {
    let l: LeafState = { tier: 3, step: 1, due: T, last: T - 3 };
    l = review(l, "mend", true, T);
    expect(l).toMatchObject({ tier: 4, step: 2 });
    const failed = review(l, "mend", false, T + 7);
    expect(failed).toMatchObject({ step: 0, due: T + 8, tier: 4 });
    expect(isDue(failed, T + 8)).toBe(true);
  });
});

describe("ink rewards recall, not grinding", () => {
  it("gives full ink for due leaves, a token for early practice, none for failure", () => {
    expect(inkFor(undefined, true, 0, T)).toBe(12);
    expect(inkFor(undefined, true, 2, T)).toBe(6);
    expect(inkFor({ tier: 2, step: 1, due: T + 3, last: T }, true, 0, T)).toBe(2);
    expect(inkFor(undefined, false, 0, T)).toBe(0);
  });

  it("maps ink to ranks with progress", () => {
    expect(rankFor(0).rank.id).toBe("student");
    expect(rankFor(149).next?.id).toBe("scribe");
    expect(rankFor(500).rank.id).toBe("copyist");
    expect(rankFor(99_999).progress).toBe(1);
  });
});

describe("forgiving lamp", () => {
  it("counts consecutive days and forgives one missed day per week", () => {
    let lamp = tendLamp({ lastDay: 0, streak: 0, restWeek: -1 }, T);
    lamp = tendLamp(lamp, T + 1);
    expect(lamp.streak).toBe(2);
    lamp = tendLamp(lamp, T + 3); // skipped one day: rest day used
    expect(lamp.streak).toBe(3);
    expect(lampLit(lamp, T + 4)).toBe(true);
    const again = tendLamp(lamp, T + 5); // second skip in the same week: restarts
    expect(again.streak).toBe(1);
  });

  it("does nothing twice on the same day", () => {
    const lamp = { lastDay: T, streak: 4, restWeek: -1 };
    expect(tendLamp(lamp, T)).toBe(lamp);
  });
});

describe("tiṇai by time of day", () => {
  it("follows the Tolkāppiyam times", () => {
    expect(tinaiAt(6).id).toBe("marutham");
    expect(tinaiAt(12).id).toBe("paalai");
    expect(tinaiAt(16).id).toBe("neythal");
    expect(tinaiAt(19).id).toBe("mullai");
    expect(tinaiAt(23).id).toBe("kurinji");
    expect(tinaiAt(2).id).toBe("kurinji");
  });
});

describe("leaf picking", () => {
  it("puts due leaves first, then new ones", () => {
    const leaves: Record<string, LeafState> = {
      1: { tier: 2, step: 1, due: T + 5, last: T },
      2: { tier: 2, step: 0, due: T, last: T - 1 },
    };
    expect(pickLeaves([1, 2, 3, 4], leaves, T)).toEqual([2, 3, 4]);
  });
});

describe("achievements", () => {
  const empty: GameSnapshot = {
    leaves: {},
    ink: 0,
    lamp: { streak: 0 },
    flowers: [],
    stats: { lessons: 0, perfectEcho: 0, languagesRead: [], lateLessons: 0 },
  };

  it("have unique ids", () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });

  it("detects first leaf, kural one and a full bundle", () => {
    const leaves: Record<string, LeafState> = {};
    for (let n = 1; n <= 10; n++) leaves[n] = { tier: 2, step: 0, due: T + 1, last: T };
    const after = { ...empty, leaves };
    const ids = newlyEarned(empty, after, new Set()).map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(["first-leaf", "kural-one", "first-bundle"]));
    expect(newlyEarned(empty, after, new Set(["first-leaf"])).map((a) => a.id)).not.toContain(
      "first-leaf",
    );
  });
});
