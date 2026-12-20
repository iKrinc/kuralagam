/**
 * Prepares compact, read-only inputs for translating the Kuralagam Plain Meaning into a new
 * language without the API (CLAUDE.md §7: subagents, one language per run). For each chapter
 * range it writes data/translate-work/kurals-<first>-<last>.txt (git-ignored):
 *
 *   # ch 12 · நடுவு நிலைமை · Impartiality
 *   111 | <Tamil line 1> / <Tamil line 2> | <English plain meaning>
 *
 * Translators write data/meanings/<lang>/<ch>.json; `pnpm validate:data` checks shape, source id,
 * text rules and that the text is in the language's own script.
 * Usage: pnpm translate:prep [first-last ...]   (default: 1-34 35-67 68-100 101-133)
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Kural, Meaning, Structure } from "../src/lib/data/schema";

const ROOT = process.cwd();
const read = <T>(rel: string): T => JSON.parse(readFileSync(join(ROOT, rel), "utf8")) as T;

const structure = read<Structure>("data/canonical/structure.json");
const kurals = read<Kural[]>("data/canonical/kurals.ta.json");
const ranges = (
  process.argv.slice(2).length ? process.argv.slice(2) : ["1-34", "35-67", "68-100", "101-133"]
)
  .map((r) => r.split("-").map(Number) as [number, number])
  .filter(([a, b]) => a >= 1 && b <= 133 && a <= b);

const out = join(ROOT, "data", "translate-work");
mkdirSync(out, { recursive: true });
for (const [first, last] of ranges) {
  const lines: string[] = [];
  for (let ch = first; ch <= last; ch++) {
    const c = structure.chapters[ch - 1]!;
    lines.push(`# ch ${ch} · ${c.ta} · ${c.en}`);
    const en = read<Meaning[]>(`data/meanings/en/${ch}.json`);
    for (const k of kurals.filter((k) => k.ch === ch)) {
      const m = en.find((x) => x.n === k.n)?.text ?? "";
      lines.push(`${k.n} | ${k.l1} / ${k.l2} | ${m}`);
    }
  }
  const file = join(out, `kurals-${first}-${last}.txt`);
  writeFileSync(file, `${lines.join("\n")}\n`);
  console.log(`${file}: chapters ${first}–${last}`);
}
