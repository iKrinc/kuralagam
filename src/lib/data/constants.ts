// Structural constants and helpers, free of Zod so client bundles stay small (CLAUDE.md §6.5 budget).
export const KURAL_COUNT = 1330;
export const CHAPTER_COUNT = 133;
export const KURALS_PER_CHAPTER = 10;
/** Traditionally nine iyals; the pinned source splits Porul into seven, giving 13. See DECISIONS.md. */
export const MAX_IYALS = 13;

export const chapterOf = (n: number): number => Math.ceil(n / KURALS_PER_CHAPTER);

export const chapterRange = (c: number): [number, number] => [
  KURALS_PER_CHAPTER * (c - 1) + 1,
  KURALS_PER_CHAPTER * c,
];
