// Pure analysis of a LibriVox chapter recording (docs/PLAN-v2.md §5). After the spoken intro, each
// kural is read as three long phrases — Tamil line 1, Tamil line 2, then a longer segment (most
// likely Pope's English verse; to be confirmed by a listener) — with short spoken markers between.

export type Segment = [start: number, end: number];

/** Speech segments from per-window RMS: above an adaptive threshold, split by ≥ minSilence of quiet. */
export function speechSegments(rms: number[], windowSec: number, minSilence = 0.6): Segment[] {
  const sorted = [...rms].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.1)] ?? 0;
  const threshold = Math.max(floor * 4, 0.01);
  const out: Segment[] = [];
  let start: number | null = null;
  let quiet = 0;
  rms.forEach((v, i) => {
    const t = i * windowSec;
    if (v > threshold) {
      if (start === null) start = t;
      quiet = 0;
    } else if (start !== null && ++quiet * windowSec >= minSilence) {
      out.push([start, t - quiet * windowSec + windowSec]);
      start = null;
      quiet = 0;
    }
  });
  if (start !== null) out.push([start, rms.length * windowSec]);
  return out;
}

export type KuralClip = {
  index: number;
  start: number;
  end: number;
  lines: Segment[];
  after: Segment;
};

/** Rough spoken length of a Tamil couplet in syllable units (consonant/vowel letters; a puḷḷi consonant counts half). */
export function syllableUnits(text: string): number {
  let units = 0;
  const chars = [...text.normalize("NFC")];
  chars.forEach((c, i) => {
    if (/[அ-ஔக-ஹ]/u.test(c)) units += chars[i + 1] === "்" ? 0.5 : 1;
  });
  return units;
}

const SHORT = 1.4;
/** Seconds of speech allowed after the last couplet (the LibriVox outro). */
const OUTRO_MAX = 6;
/** The LibriVox intro (disclaimer, title, chapter name) ends within about this many seconds. */
const INTRO_MAX = 66; // spoken markers ("kural one", "meaning") are shorter than this
const sum = (segs: Segment[]) => segs.reduce((s, x) => s + dur(x), 0);

type Block = { tamil: Segment[]; after: Segment; cost: number };

/** Best block for kural i over segments (from, to]: [markers] Tamil-run, marker, after-run (1–2 segments). */
function bestBlock(segs: Segment[], from: number, to: number, expectTamil: number): Block | null {
  let best: Block | null = null;
  for (let afterLen = 1; afterLen <= 3; afterLen++) {
    const afterStart = to - afterLen + 1;
    if (afterStart - 1 <= from) continue;
    const after = segs.slice(afterStart, to + 1);
    const afterDur = after[after.length - 1]![1] - after[0]![0];
    if (afterDur < 3.5 || afterDur > 11) continue;
    // The spoken marker before the "after" segment is usually there, but not always.
    for (const withMarker of [true, false]) {
      const tamilEnd = withMarker ? afterStart - 1 : afterStart;
      if (withMarker && dur(segs[afterStart - 1]!) > SHORT) continue;
      let k = from + 1;
      while (k < tamilEnd && dur(segs[k]!) <= SHORT && k - from <= 3) k++; // leading number markers
      const tamil = segs.slice(k, tamilEnd);
      if (!tamil.length) continue;
      const tamilSpan = tamil[tamil.length - 1]![1] - tamil[0]![0];
      if (tamilSpan < 2.5 || tamilSpan > 18) continue;
      const cost =
        Math.abs(sum(tamil) - expectTamil) / expectTamil +
        Math.abs(afterDur - 7) / 7 +
        (afterLen - 1) * 0.12 +
        (withMarker ? 0 : 0.25);
      if (!best || cost < best.cost)
        best = { tamil, after: [after[0]![0], after[after.length - 1]![1]], cost };
    }
  }
  return best;
}

/**
 * Align a chapter's speech segments with its ten couplets by dynamic programming: choose block
 * boundaries so each Tamil run's length best matches the couplet's syllable count at a speaking
 * rate fitted per chapter. Intro and outro segments are skipped. Rejects poor fits.
 */
export function alignChapter(
  segments: Segment[],
  units: number[],
  maxMeanCost = 0.45,
): ChapterAnalysis {
  const m = segments.length;
  const n = units.length;
  let bestResult: { cost: number; blocks: Block[] } | null = null;
  for (let rate = 0.28; rate <= 0.62; rate += 0.02) {
    // cost[i][e]: best total cost with kural i ending at segment e
    const cost: number[][] = Array.from({ length: n }, () => Array(m).fill(Infinity));
    const choice: (null | { prev: number; block: Block })[][] = Array.from({ length: n }, () =>
      Array(m).fill(null),
    );
    for (let e = 0; e < m; e++) {
      for (let from = -1; from < e; from++) {
        const b = bestBlock(segments, from, e, units[0]! * rate);
        // Anchor the start: the first couplet follows the intro, not a minute later.
        const late = b ? Math.max(0, b.tamil[0]![0] - INTRO_MAX) * 0.5 : 0;
        if (b && b.cost + late < cost[0]![e]!) {
          cost[0]![e] = b.cost + late;
          choice[0]![e] = { prev: from, block: b };
        }
      }
    }
    for (let i = 1; i < n; i++) {
      for (let e = 0; e < m; e++) {
        for (let prev = Math.max(0, e - 14); prev < e; prev++) {
          if (!Number.isFinite(cost[i - 1]![prev]!)) continue;
          const b = bestBlock(segments, prev, e, units[i]! * rate);
          if (!b) continue;
          const c = cost[i - 1]![prev]! + b.cost;
          if (c < cost[i]![e]!) {
            cost[i]![e] = c;
            choice[i]![e] = { prev, block: b };
          }
        }
      }
    }
    // A chapter ends with only a short LibriVox outro: speech left after the last couplet costs a
    // lot, so the alignment cannot slide one kural back into the spoken intro.
    const trailing = (e: number) => Math.max(0, sum(segments.slice(e + 1)) - OUTRO_MAX);
    let end = -1;
    let endCost = Infinity;
    for (let e = 0; e < m; e++) {
      const c = cost[n - 1]![e]! + trailing(e) * 0.5;
      if (c < endCost) {
        endCost = c;
        end = e;
      }
    }
    if (end < 0 || !Number.isFinite(endCost)) continue;
    const blocks: Block[] = [];
    for (let i = n - 1, e = end; i >= 0; i--) {
      const c = choice[i]![e]!;
      blocks.unshift(c.block);
      e = c.prev;
    }
    const total = endCost;
    if (!bestResult || total < bestResult.cost) bestResult = { cost: total, blocks };
  }
  if (!bestResult) return { ok: false, reason: "no alignment found", longs: 0 };
  const mean = bestResult.cost / n;
  if (mean > maxMeanCost)
    return { ok: false, reason: `poor alignment (mean cost ${mean.toFixed(2)})`, longs: 0 };
  return {
    ok: true,
    clips: bestResult.blocks.map((b, index) => ({
      index,
      start: Math.max(0, b.tamil[0]![0] - 0.15),
      end: b.tamil[b.tamil.length - 1]![1] + 0.3,
      lines: b.tamil,
      after: b.after,
    })),
  };
}
export type ChapterAnalysis =
  { ok: true; clips: KuralClip[] } | { ok: false; reason: string; longs: number };

const dur = (s: Segment) => s[1] - s[0];

/**
 * Pick the ten couplets: the last 30 "long" phrases (≥ minLong s) are 10 × (line 1, line 2, after).
 * Validated: lines 1.5–9 s each, the gap between the two lines under 3 s, and the "after" segment
 * starting after line 2. Anything else is reported, never guessed.
 */
export function pickCouplets(segments: Segment[], minLong = 2.6, perChapter = 10): ChapterAnalysis {
  const longs = segments.filter((s) => dur(s) >= minLong);
  if (longs.length < perChapter * 3)
    return { ok: false, reason: `only ${longs.length} long phrases`, longs: longs.length };
  const tail = longs.slice(-perChapter * 3);
  const clips: KuralClip[] = [];
  for (let i = 0; i < perChapter; i++) {
    const l1 = tail[i * 3]!;
    const l2 = tail[i * 3 + 1]!;
    const after = tail[i * 3 + 2]!;
    const gap = l2[0] - l1[1];
    if (dur(l1) > 9 || dur(l2) > 9)
      return {
        ok: false,
        reason: `kural ${i + 1}: a line is longer than 9 s`,
        longs: longs.length,
      };
    if (gap > 3)
      return {
        ok: false,
        reason: `kural ${i + 1}: ${gap.toFixed(1)} s between the two lines`,
        longs: longs.length,
      };
    if (after[0] <= l2[1])
      return { ok: false, reason: `kural ${i + 1}: overlapping segments`, longs: longs.length };
    clips.push({
      index: i,
      start: Math.max(0, l1[0] - 0.15),
      end: l2[1] + 0.3,
      lines: [l1, l2],
      after,
    });
  }
  return { ok: true, clips };
}
