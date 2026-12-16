/**
 * Verifying a transcription of Pope's 1886 English verse against OCR of the printed book
 * (docs/PLAN-v2.md Phase E, CLAUDE.md §6.3). Pure functions, unit-tested; no I/O.
 *
 * OCR of a 19th-century book is noisy (broken letters, stray marks, Tamil glyphs read as Latin),
 * so matching is by similarity of letters only, and a couplet is accepted only when the scans
 * agree with it closely. Alignment walks through each scan in kural order.
 */

/** Letters only, lower-case: punctuation, quotes and spacing are where OCR and transcriptions differ most. */
export const letters = (s: string): string => s.toLowerCase().replace(/[^a-z]/gu, "");

/** Is this OCR line English verse (mostly Latin letters, a few words), not Tamil read as junk? */
export function isEnglishLine(line: string): boolean {
  const t = line.trim();
  if (t.length < 12) return false;
  const latin = (t.match(/[A-Za-z]/gu) ?? []).length;
  const words = t.split(/\s+/u).filter((w) => /^[A-Za-z'’,.;:!?-]+$/u.test(w)).length;
  return latin / t.replace(/\s/gu, "").length >= 0.75 && words >= 3;
}

/** Levenshtein similarity in [0, 1] (1 = identical). Strings here are ~100 letters. */
export function similarity(a: string, b: string): number {
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(
        prev[j]! + 1,
        cur[j - 1]! + 1,
        prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    prev = cur;
  }
  return 1 - prev[b.length]! / Math.max(a.length, b.length);
}

/** Bigram Dice coefficient: a fast pre-filter before the exact similarity. */
export function dice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0;
  const grams = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const g = a.slice(i, i + 2);
    grams.set(g, (grams.get(g) ?? 0) + 1);
  }
  let hit = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const g = b.slice(i, i + 2);
    const c = grams.get(g) ?? 0;
    if (c > 0) {
      hit++;
      grams.set(g, c - 1);
    }
  }
  return (2 * hit) / (a.length - 1 + (b.length - 1));
}

export type Witness = { id: string; lines: string[] };
export type Match = { score: number; line: number; span: number; text: string[] };

/**
 * For each candidate couplet in order, find the 1–4 consecutive English lines (Pope sets some
 * couplets as quatrains) of the scan most
 * like it, searching forward from the previous good match (the book is in kural order).
 */
export function alignWitness(
  candidates: string[],
  witness: Witness,
  window = 400,
): (Match | null)[] {
  const lines = witness.lines.map((raw) => ({ raw, key: letters(raw), en: isEnglishLine(raw) }));
  const english = lines.map((l, i) => (l.en ? i : -1)).filter((i) => i >= 0);
  let cursor = 0; // index into `english`
  const search = (want: string, from: number, to: number) => {
    let best: Match | null = null;
    let bestPos = from;
    for (let p = from; p < to; p++) {
      let joined = "";
      const text: string[] = [];
      for (let span = 1; span <= 4 && p + span - 1 < english.length; span++) {
        const l = lines[english[p + span - 1]!]!;
        joined += l.key;
        text.push(l.raw.trim().replace(/\s+/gu, " "));
        if (joined.length > want.length * 1.6) break;
        if (dice(want, joined) < 0.55) continue;
        const score = similarity(want, joined);
        if (!best || score > best.score) {
          best = { score, line: english[p]!, span, text: [...text] };
          bestPos = p + span;
        }
      }
    }
    return { best, bestPos };
  };
  return candidates.map((cand) => {
    const want = letters(cand);
    let { best, bestPos } = search(
      want,
      Math.max(0, cursor - 10),
      Math.min(english.length, cursor + window),
    );
    // Not near the last match (e.g. the long introduction before kural 1): look through the rest
    // of the book, but only jump there on a strong match, so notes quoting a line cannot derail it.
    if (!best || best.score < 0.6) {
      const far = search(want, cursor, english.length);
      if (far.best && far.best.score >= 0.8) ({ best, bestPos } = far);
    }
    if (best && best.score >= 0.6) cursor = bestPos;
    return best;
  });
}

export type Verdict = "verified" | "unverified";

/**
 * Accept a couplet when one scan reads it almost exactly (≥ 0.92), or two scans agree well
 * (≥ 0.85 each): OCR noise lowers scores, but a wrong or edited text cannot reach these on both.
 */
export function verdict(scores: number[]): Verdict {
  const sorted = [...scores].sort((a, b) => b - a);
  if ((sorted[0] ?? 0) >= 0.92) return "verified";
  if ((sorted[1] ?? 0) >= 0.85) return "verified";
  return "unverified";
}

/**
 * Split a one-string couplet into Pope's lines, following where the best scan breaks them: each
 * break falls at the word boundary whose running length best matches the scan's running length.
 * Returns the text whole when the scan's lines cannot be matched closely.
 */
export function splitLines(text: string, ocrLines: string[] | undefined): string[] {
  if (!ocrLines || ocrLines.length < 2) return [text];
  const words = text.split(/\s+/u);
  const cum: number[] = [];
  let acc = 0;
  for (const w of words) cum.push((acc += letters(w).length));
  const out: string[] = [];
  let start = 0;
  let target = 0;
  for (const line of ocrLines.slice(0, -1)) {
    target += letters(line).length;
    let bestI = -1;
    let bestGap = Infinity;
    for (let i = start; i < words.length - 1; i++) {
      const gap = Math.abs(cum[i]! - target);
      if (gap < bestGap) {
        bestGap = gap;
        bestI = i;
      }
    }
    if (bestI < 0 || bestGap > Math.max(4, letters(line).length * 0.2)) return [text];
    out.push(words.slice(start, bestI + 1).join(" "));
    start = bestI + 1;
  }
  out.push(words.slice(start).join(" "));
  return out;
}

/**
 * Words with their letters-only key. Lines the transcription ran together ("gainBy", "gain,'Tis",
 * "before-Sorrow") are separated; contractions the book prints apart ("they 've") are joined to
 * their word; pure punctuation tokens (OCR's "fame ;") are dropped.
 */
export function tokens(text: string): { raw: string; key: string }[] {
  const out: { raw: string; key: string }[] = [];
  const spaced = text
    .replace(/([a-z])(['"]?)([A-Z])/gu, "$1$2 $3")
    .replace(/([,;:!?.)])(?=['"(]?[A-Za-z])/gu, "$1 ")
    .replace(/-(?=['"]?[A-Z])/gu, "- ")
    .replace(/([a-z])\((?=[A-Za-z])/gu, "$1 (");
  let lead = "";
  for (const raw of spaced.split(/\s+/u)) {
    const key = letters(raw);
    const prev = out[out.length - 1];
    if (!key) {
      // Punctuation standing alone ("—") stays with its neighbour so nothing is lost on rebuild.
      if (prev) prev.raw += ` ${raw}`;
      else lead += `${raw} `;
      continue;
    }
    if (prev && /^['’](s|ve|re|ll|d|t|st|m)\b/u.test(raw)) {
      prev.raw += raw;
      prev.key += key;
    } else {
      out.push({ raw: lead + raw, key });
      lead = "";
    }
  }
  return out;
}

type Op =
  | { kind: "same" | "noise" | "sub" | "del"; d: number; w?: string }
  | { kind: "ins"; gap: number; w: string };

/** Word-level alignment of the transcription against one scan's words (Levenshtein over words). */
function alignWords(d: { key: string }[], w: { raw: string; key: string }[]): Op[] {
  const cost = (a: string, b: string) => (a === b ? 0 : similarity(a, b) >= 0.6 ? 0.4 : 1);
  const n = d.length;
  const m = w.length;
  const dp = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= n; i++)
    for (let j = 1; j <= m; j++)
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost(d[i - 1]!.key, w[j - 1]!.key),
      );
  const ops: Op[] = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i]![j] === dp[i - 1]![j - 1]! + cost(d[i - 1]!.key, w[j - 1]!.key)) {
      const c = cost(d[i - 1]!.key, w[j - 1]!.key);
      ops.push({ kind: c === 0 ? "same" : c < 1 ? "noise" : "sub", d: i - 1, w: w[j - 1]!.raw });
      i--;
      j--;
    } else if (i > 0 && dp[i]![j] === dp[i - 1]![j]! + 1) {
      ops.push({ kind: "del", d: i - 1 });
      i--;
    } else {
      ops.push({ kind: "ins", gap: i, w: w[j - 1]!.raw });
      j--;
    }
  }
  ops.reverse();
  // A run of differences between two agreeing words whose letters are the same on both sides is
  // only spacing or hyphenation ("palm tree" / "palm-tree", "never more" / "nevermore"): drop it.
  const keep: Op[] = [];
  let run: Op[] = [];
  const flush = () => {
    const dl = run.map((o) => (o.kind === "ins" ? "" : d[o.d]!.key)).join("");
    const wl = run.map((o) => (o.kind === "del" ? "" : letters(o.w ?? ""))).join("");
    if (dl !== wl) keep.push(...run);
    run = [];
  };
  for (const op of ops) {
    if (op.kind === "same") {
      flush();
      keep.push(op);
    } else run.push(op);
  }
  flush();
  return keep;
}

export type Change = {
  kind: "insert" | "delete" | "replace" | "duplicate-ignored";
  word: string;
  at: number;
  scans: number;
};

/** Stable id of a proposed change, used as the key of its review decision. */
export const changeId = (c: Change): string => `${c.kind}@${c.at}:${c.word}`;

const SHORT_WORDS = new Set(["a", "i", "o"]);

/** A word without the punctuation around it; a leading apostrophe ("'Tis") is part of the word. */
const bareWord = (w: string): string =>
  w
    .trim()
    .replace(/[^A-Za-z]+$/u, "")
    .replace(/^(?!['’][A-Za-z])[^A-Za-z]+/u, "");

/**
 * Reconcile the transcription with the scans, word by word. The printed book is the authority,
 * but OCR of one book is noisy in correlated ways, so changes are conservative:
 * - only real words: ones Pope uses somewhere in the translation (`vocabulary`), so OCR junk
 *   ("tbn", "Ii") is never written in;
 * - a missing word is inserted, or an extra word removed, when at least two scans agree (a word
 *   that merely repeats its neighbour, a printer's slip like "itself itself", is left out and noted);
 * - a word is replaced only when every scan reads the same different real word (near misses
 *   such as "ten" / "often" included).
 * Each proposed change is then applied only if `accept` says so: OCR loses words ("1" for "I",
 * a torn line start) far more often than a transcription adds them, so the caller checks every
 * proposal against a reviewed list (data/translations/pope-review.json).
 */
export function reconcile(
  text: string,
  scans: string[][],
  vocabulary: ReadonlySet<string>,
  accept: (c: Change) => boolean = () => true,
): { text: string; changes: Change[] } {
  const d = tokens(text);
  const perScan = scans
    .filter((s) => s.length)
    .map((lines) => alignWords(d, tokens(lines.join(" "))));
  const changes: Change[] = [];
  const need = Math.min(2, perScan.length);
  const all = perScan.length;
  const real = (w: string) => {
    const k = letters(w);
    return (k.length > 1 || SHORT_WORDS.has(k)) && vocabulary.has(k);
  };

  const inserts = new Map<number, Map<string, { raw: string; votes: number }>>();
  const dels = new Map<number, number>();
  const subs = new Map<number, Map<string, number>>();
  for (const ops of perScan) {
    const seenIns = new Map<number, string[]>();
    for (const op of ops) {
      if (op.kind === "ins") seenIns.set(op.gap, [...(seenIns.get(op.gap) ?? []), op.w]);
      else if (op.kind === "del") dels.set(op.d, (dels.get(op.d) ?? 0) + 1);
      else if ((op.kind === "sub" || op.kind === "noise") && op.w) {
        const m = subs.get(op.d) ?? new Map<string, number>();
        const w = bareWord(op.w);
        m.set(w, (m.get(w) ?? 0) + 1);
        subs.set(op.d, m);
      }
    }
    for (const [gap, words] of seenIns) {
      const raw = words
        .flatMap((w) => w.split(/\s+/u))
        .map(bareWord)
        .filter((w) => letters(w))
        .join(" ");
      const key = letters(raw);
      const m = inserts.get(gap) ?? new Map<string, { raw: string; votes: number }>();
      const prev = m.get(key);
      m.set(key, { raw: prev?.raw ?? raw, votes: (prev?.votes ?? 0) + 1 });
      inserts.set(gap, m);
    }
  }

  const out: string[] = [];
  for (let gap = 0; gap <= d.length; gap++) {
    for (const [key, v] of inserts.get(gap) ?? []) {
      if (v.votes < need || !v.raw.split(" ").every(real)) continue;
      if (d[gap - 1]?.key === key || d[gap]?.key === key) {
        changes.push({ kind: "duplicate-ignored", word: v.raw, at: gap, scans: v.votes });
        continue;
      }
      const c: Change = { kind: "insert", word: v.raw, at: gap, scans: v.votes };
      changes.push(c);
      if (accept(c)) out.push(v.raw);
    }
    const t = d[gap];
    if (!t) continue;
    if ((dels.get(gap) ?? 0) >= need && real(t.raw)) {
      const c: Change = { kind: "delete", word: t.raw, at: gap, scans: dels.get(gap)! };
      changes.push(c);
      if (accept(c)) continue;
    }
    // A near miss ("ten" / "often") is usually OCR noise, so it counts only when every scan reads
    // the same real word, and like every change it still needs a reviewer's decision.
    const sub = [...(subs.get(gap) ?? [])].find(
      ([w, votes]) => votes >= all && all >= 2 && real(w) && letters(w) !== t.key,
    );
    if (sub) {
      const head = t.raw.match(/^[^A-Za-z]*/u)?.[0] ?? "";
      const tail = t.raw.match(/[^A-Za-z]*$/u)?.[0] ?? "";
      const upper = /^[^A-Za-z]*[A-Z]/u.test(t.raw);
      const word = upper ? sub[0][0]!.toUpperCase() + sub[0].slice(1) : sub[0].toLowerCase();
      const c: Change = { kind: "replace", word: `${t.raw} → ${word}`, at: gap, scans: sub[1] };
      changes.push(c);
      if (accept(c)) {
        out.push(`${head}${word}${tail}`);
        continue;
      }
    }
    out.push(t.raw);
  }
  return { text: out.join(" "), changes };
}
