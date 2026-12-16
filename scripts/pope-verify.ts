/**
 * Phase E: verify a transcription of G. U. Pope's 1886 English verse translation against OCR of
 * three scans of the printed book, and write only the verified couplets.
 *
 * Inputs (git-ignored, untrusted, parsed as data only):
 *   data/raw/tk120404/thirukkural.json  — `couplet` field: a transcription that looks like Pope
 *   data/raw/pope/{toronto,dli,reprint1980}.txt — Internet Archive OCR (see docs/SOURCES.md)
 *   data/translations/pope-review.json — reviewed decisions on every change the scans propose,
 *     plus a few manual corrections read from the scans (committed)
 * Outputs (committed):
 *   data/translations/pope-1886-en.json — verified couplets in Pope's own lines
 *   data/translations/pope-1886-en.report.json — every kural's scores, changes and verdict
 * Usage: pnpm pope:verify    (exits 1, listing them, if a proposed change has no decision yet)
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { z } from "zod";
import { join } from "node:path";
import {
  alignWitness,
  changeId,
  letters,
  reconcile,
  similarity,
  splitLines,
  tokens,
  verdict,
  type Match,
} from "./lib/pope";

const ROOT = process.cwd();
const RAW = join(ROOT, "data", "raw");
const OUT = join(ROOT, "data", "translations");
const WITNESSES = [
  { id: "toronto", file: "toronto.txt" },
  { id: "dli", file: "dli.txt" },
  { id: "reprint1980", file: "reprint1980.txt" },
];

/** NFC, straight quotes, single spaces; no other change to the transcription. */
const clean = (s: string) =>
  s.normalize("NFC").replace(/[‘’]/gu, "'").replace(/[“”]/gu, '"').replace(/\s+/gu, " ").trim();

type Raw = { Number: number; couplet?: unknown };
const data = JSON.parse(readFileSync(join(RAW, "tk120404", "thirukkural.json"), "utf8")) as {
  kural: Raw[];
};
const candidates = data.kural
  .sort((a, b) => a.Number - b.Number)
  .map((k) => (typeof k.couplet === "string" ? clean(k.couplet) : ""));
if (candidates.length !== 1330) throw new Error(`expected 1330 couplets, got ${candidates.length}`);

/** Every word Pope uses in the transcription: a scan's reading is written in only if it is one. */
const vocabulary = new Set(candidates.flatMap((c) => tokens(c).map((t) => t.key)));

const Review = z.object({
  manual: z.array(
    z.object({
      n: z.number().int().min(1).max(1330),
      from: z.string().min(1),
      to: z.string(),
      why: z.string().min(1),
    }),
  ),
  open: z.optional(z.array(z.object({ n: z.number().int(), note: z.string() }))),
  decisions: z.record(
    z.string(),
    z.record(z.string(), z.object({ accept: z.boolean(), why: z.string().min(1) })),
  ),
});
const review = Review.parse(JSON.parse(readFileSync(join(OUT, "pope-review.json"), "utf8")));

for (const m of review.manual) {
  const c = candidates[m.n - 1]!;
  if (c.split(m.from).length !== 2)
    throw new Error(`manual correction for ${m.n}: "${m.from}" must occur exactly once`);
  candidates[m.n - 1] = c.replace(m.from, m.to);
}

const results: (Match | null)[][] = WITNESSES.map((w) => {
  const lines = readFileSync(join(RAW, "pope", w.file), "utf8").split(/\r?\n/u);
  const t0 = Date.now();
  const m = alignWitness(candidates, { id: w.id, lines });
  console.log(`${w.id}: aligned in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return m;
});

let restoredEnds = 0;
const report = candidates.map((original, i) => {
  // Only scans that clearly found this couplet take part in reconciling it.
  const found = results.map((r) => r[i]).filter((m): m is Match => !!m && m.score >= 0.8);
  const decided = review.decisions[String(i + 1)] ?? {};
  const reconciled = original
    ? reconcile(
        original,
        found.map((m) => m.text),
        vocabulary,
        (c) => c.kind !== "duplicate-ignored" && decided[changeId(c)]?.accept === true,
      )
    : { text: "", changes: [] };
  const { changes } = reconciled;
  let { text } = reconciled;
  // The transcription drops each couplet's closing mark; restore it where two scans agree on it.
  const ends = found.map((m) => /([.!?])[\s'’"”]*$/u.exec(m.text.at(-1) ?? "")?.[1]);
  const closing = [".", "!", "?"].find((p) => ends.filter((e) => e === p).length >= 2);
  if (text && closing && !/[.!?][\s'"]*$/u.test(text)) {
    text = text.replace(/[,;:]$/u, "") + closing;
    restoredEnds++;
  }
  const scores = results.map((r) => {
    const m = r[i];
    return Number((m ? similarity(letters(text), letters(m.text.join(" "))) : 0).toFixed(3));
  });
  const bestW = scores.indexOf(Math.max(...scores));
  const best = results[bestW]![i];
  return {
    n: i + 1,
    // Every couplet Pope printed runs to at least two lines: a one-line match means half is missing.
    verdict: text && (best?.text.length ?? 0) >= 2 ? verdict(scores) : ("unverified" as const),
    scores: Object.fromEntries(WITNESSES.map((w, j) => [w.id, scores[j] ?? 0])),
    best: best ? { witness: WITNESSES[bestW]!.id, line: best.line + 1, ocr: best.text } : null,
    changes: changes.map((c) => ({
      id: changeId(c),
      ...c,
      decision: decided[changeId(c)] ?? null,
    })),
    manual: review.manual.filter((m) => m.n === i + 1),
    transcription: data.kural[i]!.couplet,
    text,
  };
});

const verified = report
  .filter((r) => r.verdict === "verified")
  .map((r) => {
    const lines = splitLines(r.text, r.best?.ocr);
    return { n: r.n, lines };
  });

mkdirSync(OUT, { recursive: true });
writeFileSync(
  join(OUT, "pope-1886-en.json"),
  `${JSON.stringify({ source: "pope-1886-en", count: verified.length, kurals: verified }, null, 1)}\n`,
);
/** Full detail (OCR lines, transcription, result) only where something changed or the match is imperfect. */
function slim(r: (typeof report)[number]) {
  const notable =
    r.changes.length > 0 || r.manual.length > 0 || Math.max(...Object.values(r.scores)) < 0.99;
  if (notable) return r;
  return {
    n: r.n,
    verdict: r.verdict,
    scores: r.scores,
    best: r.best && { witness: r.best.witness, line: r.best.line },
  };
}

// One kural per line: readable in a diff, a third the size of pretty-printed JSON.
writeFileSync(
  join(OUT, "pope-1886-en.report.json"),
  `[\n${report.map((r) => JSON.stringify(slim(r))).join(",\n")}\n]\n`,
);

const unverified = report.filter((r) => r.verdict !== "verified");
const shapes = new Map<number, number>();
for (const v of verified) shapes.set(v.lines.length, (shapes.get(v.lines.length) ?? 0) + 1);
console.log(
  `verified ${verified.length} / 1330; lines per couplet: ${JSON.stringify([...shapes])}`,
);
console.log(`closing marks restored from the scans: ${restoredEnds}`);
console.log(`unverified ${unverified.length}: ${unverified.map((r) => r.n).join(", ")}`);
const proposed = report.flatMap((r) =>
  r.changes.filter((c) => c.kind !== "duplicate-ignored").map((c) => ({ n: r.n, ...c })),
);
const accepted = proposed.filter((c) => c.decision?.accept);
console.log(
  `changes proposed by the scans: ${proposed.length}; accepted on review: ${accepted.length}; manual: ${review.manual.length}`,
);
const undecided = proposed.filter((c) => !c.decision);
if (undecided.length) {
  console.error(`\n${undecided.length} proposed changes have no review decision:`);
  for (const c of undecided) console.error(`  ${c.n}: "${c.id}"  (${c.scans} scans)`);
  process.exitCode = 1;
}
const dups = report.filter((r) => r.changes.some((c) => c.kind === "duplicate-ignored"));
console.log(`printer's repeats ignored: ${dups.map((r) => r.n).join(", ") || "none"}`);
