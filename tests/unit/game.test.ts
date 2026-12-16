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

describe("daily quests and stars", () => {
  it("gives three quests a day: one about leaves, all different metrics, same for everyone", async () => {
    const { questsFor } = await import("@/lib/game/quests");
    for (let day = 19_000; day < 19_060; day++) {
      const qs = questsFor(day);
      expect(qs).toHaveLength(3);
      expect(qs[0]!.metric).toBe("leaves");
      expect(new Set(qs.map((q) => q.metric)).size).toBe(3);
      expect(questsFor(day)).toEqual(qs);
    }
  });

  it("resets on a new day and claims only finished, unclaimed quests", async () => {
    const { dailyFor, emptyDaily, questClaimable, questProgress } =
      await import("@/lib/game/quests");
    const d = { ...emptyDaily(10), leaves: 4, claimed: [] as string[] };
    expect(dailyFor(d, 11)).toEqual(emptyDaily(11));
    const q = { id: "leaves3", metric: "leaves" as const, goal: 3, reward: 15 };
    expect(questProgress(q, d)).toBe(3);
    expect(questClaimable(q, d)).toBe(true);
    expect(questClaimable(q, { ...d, claimed: ["leaves3"] })).toBe(false);
    expect(questClaimable(q, { ...d, leaves: 2 })).toBe(false);
  });

  it("rates lessons and bundles with stars", async () => {
    const { bundleStars, lessonStars } = await import("@/lib/game/quests");
    expect([0, 1, 3, 4, 9].map(lessonStars)).toEqual([3, 2, 2, 1, 1]);
    expect(bundleStars(0, 0)).toBe(0);
    expect(bundleStars(5, 0)).toBe(1);
    expect(bundleStars(10, 3)).toBe(2);
    expect(bundleStars(10, 10)).toBe(3);
  });
});

describe("first letters and the Inbam hall", () => {
  it("keeps vowel signs and the pulli with the first letter", async () => {
    const { firstLetter } = await import("@/lib/game/letters");
    expect(firstLetter("அகர")).toBe("அ");
    expect(firstLetter("முதல")).toBe("மு");
    expect(firstLetter("கொல்லாமை")).toBe("கொ");
    expect(firstLetter("க்ஷ")).toBe("க்");
    expect(firstLetter("")).toBe("");
  });

  it("places every Inbam chapter in a tiṇai and nothing else", async () => {
    const { INBAM_TINAI, inbamTinai } = await import("@/lib/game/inbam-tinai");
    for (let ch = 109; ch <= 133; ch++) expect(inbamTinai(ch)).not.toBeNull();
    expect(Object.keys(INBAM_TINAI)).toHaveLength(25);
    expect(inbamTinai(108)).toBeNull();
    expect(new Set(Object.values(INBAM_TINAI)).size).toBe(5);
  });
});

describe("lesson plan", () => {
  it("rotates crafts by mastery and only offers Echo when something can sound", async () => {
    const { craftFor } = await import("@/components/game/lesson-plan");
    expect([0, 1, 2].map((i) => craftFor(0, i, 1, 0, true))).toEqual(["etch", "catch", "etch"]);
    const etched = new Set(Array.from({ length: 12 }, (_, n) => craftFor(2, 0, n, 0, false)));
    expect([...etched].sort()).toEqual(["catch", "mend"]);
    const withEcho = new Set(Array.from({ length: 12 }, (_, n) => craftFor(2, 0, n, 0, true)));
    expect(withEcho.has("echo")).toBe(true);
    expect(withEcho.has("first")).toBe(false);
    const mended = new Set(Array.from({ length: 12 }, (_, n) => craftFor(3, 0, n, 0, false)));
    expect(mended.has("first")).toBe(true);
  });

  it("reads the lesson mode from an allowlist", async () => {
    const { readModeKey, parseMode } = await import("@/components/game/lesson-plan");
    expect(readModeKey("?daily=1")).toBe("daily");
    expect(readModeKey("?review=1")).toBe("review");
    expect(readModeKey("?bundle=133")).toBe("b133");
    expect(readModeKey("?bundle=999")).toBe("b1");
    expect(readModeKey("?bundle=<script>")).toBe("b1");
    expect(parseMode("daily")).toEqual({ kind: "daily" });
  });
});

describe("library file", () => {
  it("round-trips the library and rejects anything else", async () => {
    const { EMPTY_GAME, libraryFile, parseLibrary } = await import("@/lib/game/store");
    const g = { ...EMPTY_GAME, ink: 42, leaves: { "1": { tier: 2, step: 0, due: 5, last: 4 } } };
    expect(parseLibrary(libraryFile(g))).toEqual(g);
    expect(parseLibrary("not json")).toBeNull();
    expect(parseLibrary(JSON.stringify({ kind: "other", game: g }))).toBeNull();
    expect(
      parseLibrary(JSON.stringify({ kind: "kuralagam-library", game: { ...g, ink: -1 } })),
    ).toBeNull();
    expect(parseLibrary("x".repeat(300 * 1024))).toBeNull();
  });
});
