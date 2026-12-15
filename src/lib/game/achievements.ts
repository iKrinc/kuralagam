import { CHAPTER_COUNT, KURAL_COUNT, chapterRange } from "@/lib/data/constants";
import type { LeafState, TinaiId } from "./rules";

export type GameSnapshot = {
  leaves: Record<string, LeafState>;
  ink: number;
  lamp: { streak: number };
  flowers: TinaiId[];
  stats: { lessons: number; perfectEcho: number; languagesRead: string[]; lateLessons: number };
};

export type Achievement = {
  id: string;
  ta: string;
  en: string;
  hint: string;
  icon: "seal" | "leaf" | "lamp" | "flower" | "yazh" | "bundle";
  earned: (g: GameSnapshot) => boolean;
};

const etched = (g: GameSnapshot) => Object.values(g.leaves).filter((l) => l.tier >= 2).length;
const lit = (g: GameSnapshot) => Object.values(g.leaves).filter((l) => l.tier >= 4).length;
const bundleDone = (g: GameSnapshot, ch: number) => {
  const [first, last] = chapterRange(ch);
  for (let n = first; n <= last; n++) if ((g.leaves[n]?.tier ?? 0) < 2) return false;
  return true;
};
const bundlesDone = (g: GameSnapshot, from = 1, to = CHAPTER_COUNT) => {
  let c = 0;
  for (let ch = from; ch <= to; ch++) if (bundleDone(g, ch)) c++;
  return c;
};

/** Achievements are earned, never bought; each names what you did, in Tamil and English. */
export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first-leaf",
    ta: "முதல் ஓலை",
    en: "First leaf",
    hint: "Etch your first kural",
    icon: "leaf",
    earned: (g) => etched(g) >= 1,
  },
  {
    id: "kural-one",
    ta: "அகர முதல",
    en: "A, the first letter",
    hint: "Etch kural 1",
    icon: "leaf",
    earned: (g) => (g.leaves[1]?.tier ?? 0) >= 2,
  },
  {
    id: "first-bundle",
    ta: "முதல் கட்டு",
    en: "A full bundle",
    hint: "Restore all ten leaves of a chapter",
    icon: "bundle",
    earned: (g) => bundlesDone(g) >= 1,
  },
  {
    id: "ten-bundles",
    ta: "பத்துக் கட்டுகள்",
    en: "Ten bundles",
    hint: "Restore ten chapters",
    icon: "bundle",
    earned: (g) => bundlesDone(g) >= 10,
  },
  {
    id: "hall-aram",
    ta: "அறக்கூடம்",
    en: "Hall of Virtue",
    hint: "Restore all 38 chapters of Aram",
    icon: "seal",
    earned: (g) => bundlesDone(g, 1, 38) === 38,
  },
  {
    id: "hall-porul",
    ta: "பொருட்கூடம்",
    en: "Hall of Wealth",
    hint: "Restore all 70 chapters of Porul",
    icon: "seal",
    earned: (g) => bundlesDone(g, 39, 108) === 70,
  },
  {
    id: "hall-inbam",
    ta: "இன்பக்கூடம்",
    en: "Hall of Love",
    hint: "Restore all 25 chapters of Inbam",
    icon: "seal",
    earned: (g) => bundlesDone(g, 109, 133) === 25,
  },
  {
    id: "first-gold",
    ta: "பொன் ஓலை",
    en: "Golden leaf",
    hint: "Remember a kural after a week",
    icon: "leaf",
    earned: (g) => lit(g) >= 1,
  },
  {
    id: "hundred-gold",
    ta: "நூறு பொன்னோலை",
    en: "A hundred golden leaves",
    hint: "Remember 100 kurals for a week or more",
    icon: "leaf",
    earned: (g) => lit(g) >= 100,
  },
  {
    id: "lamp-7",
    ta: "ஏழு நாள் விளக்கு",
    en: "Seven lamps",
    hint: "Keep the lamp lit for 7 days",
    icon: "lamp",
    earned: (g) => g.lamp.streak >= 7,
  },
  {
    id: "lamp-30",
    ta: "திங்கள் விளக்கு",
    en: "A month of lamps",
    hint: "Keep the lamp lit for 30 days",
    icon: "lamp",
    earned: (g) => g.lamp.streak >= 30,
  },
  {
    id: "garland",
    ta: "ஐந்திணை மாலை",
    en: "Garland of five lands",
    hint: "Collect all five tiṇai flowers",
    icon: "flower",
    earned: (g) => new Set(g.flowers).size >= 5,
  },
  {
    id: "echo",
    ta: "எதிரொலி",
    en: "Echo",
    hint: "Finish an Echo craft without a mistake",
    icon: "yazh",
    earned: (g) => g.stats.perfectEcho >= 1,
  },
  {
    id: "polyglot",
    ta: "பன்மொழி",
    en: "Many tongues",
    hint: "Read a kural in three languages or scripts",
    icon: "seal",
    earned: (g) => g.stats.languagesRead.length >= 3,
  },
  {
    id: "night-scribe",
    ta: "யாம எழுத்தர்",
    en: "Night scribe",
    hint: "Finish a lesson in the Kurinji hours (10 pm – 4 am)",
    icon: "lamp",
    earned: (g) => g.stats.lateLessons >= 1,
  },
  {
    id: "all",
    ta: "முழு நூலகம்",
    en: "The whole library",
    hint: `Etch all ${KURAL_COUNT} kurals`,
    icon: "seal",
    earned: (g) => etched(g) >= KURAL_COUNT,
  },
];

/** Ids that are earned in `after` but not in `before` — what to celebrate after a lesson. */
export function newlyEarned(
  before: GameSnapshot,
  after: GameSnapshot,
  have: ReadonlySet<string>,
): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !have.has(a.id) && a.earned(after) && !a.earned(before));
}
