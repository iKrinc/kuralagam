/** Small deterministic PRNG (mulberry32), so a leaf's puzzle is stable for a seed and testable. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates with a seed; guarantees the result differs from the input order when possible. */
export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const r = rng(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  if (out.length > 1 && out.every((v, i) => v === items[i])) out.push(out.shift()!);
  return out;
}

/** Positions of the words to remove for Mend: the longest words (the hardest to recall), spread over both lines. */
export function pickHoles(words: string[], count: number, seed: number): number[] {
  const r = rng(seed);
  const ranked = words
    .map((w, i) => ({ i, score: [...w].length + r() }))
    .sort((a, b) => b.score - a.score);
  return ranked
    .slice(0, Math.min(count, words.length))
    .map((x) => x.i)
    .sort((a, b) => a - b);
}
