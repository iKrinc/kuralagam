/**
 * Emits the static data the app loads at runtime (CLAUDE.md §6.5) into public/data/:
 *   structure.json                      all chapters, iyals, paals
 *   ta/<chapter>.json                   ten kurals (Tamil + transliteration)
 *   meaning/<lang>/<chapter>.json       ten meanings
 *   meaning/index.json                  languages with data and their chapter coverage
 *   sources.json                        provenance for every meaning source
 *   search-index.json                   MiniSearch index: Tamil + transliteration + English meaning
 * Fails if a shard exceeds the 60 KB gzip budget. Run after `pnpm validate:data`.
 */
import { gzipSync } from "node:zlib";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import MiniSearch from "minisearch";
import {
  CHAPTER_COUNT,
  chapterRange,
  type Kural,
  type Meaning,
  type Source,
  type Structure,
} from "../src/lib/data/schema";
import { SEARCH_OPTIONS, type SearchDoc } from "../src/lib/search/options";

const ROOT = process.cwd();
const OUT = join(ROOT, "public", "data");
const SHARD_BUDGET = 60 * 1024;
const SEARCH_BUDGET = 400 * 1024;

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const sizes: { file: string; gzip: number }[] = [];

function emit(rel: string, data: unknown): void {
  const path = join(OUT, rel);
  mkdirSync(dirname(path), { recursive: true });
  const body = JSON.stringify(data);
  writeFileSync(path, body);
  sizes.push({ file: rel, gzip: gzipSync(body).length });
}

rmSync(OUT, { recursive: true, force: true });
const structure = readJson<Structure>(join(ROOT, "data/canonical/structure.json"));
const kurals = readJson<Kural[]>(join(ROOT, "data/canonical/kurals.ta.json"));
const sources = readJson<Source[]>(join(ROOT, "data/meanings/sources.json"));

emit("structure.json", structure);
emit("sources.json", sources);
for (let c = 1; c <= CHAPTER_COUNT; c++) {
  const [first, last] = chapterRange(c);
  emit(`ta/${c}.json`, kurals.slice(first - 1, last));
}

const meaningDir = join(ROOT, "data/meanings");
const index: Record<string, { chapters: number[] }> = {};
const english = new Map<number, string>();
for (const lang of readdirSync(meaningDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)
  .sort()) {
  const chapters: number[] = [];
  for (let c = 1; c <= CHAPTER_COUNT; c++) {
    const file = join(meaningDir, lang, `${c}.json`);
    if (!existsSync(file)) continue;
    const meanings = readJson<Meaning[]>(file);
    emit(`meaning/${lang}/${c}.json`, meanings);
    chapters.push(c);
    if (lang === "en") for (const m of meanings) english.set(m.n, m.text);
  }
  if (chapters.length) index[lang] = { chapters };
}
emit("meaning/index.json", index);

const search = new MiniSearch<SearchDoc>(SEARCH_OPTIONS);
search.addAll(
  kurals.map((k) => ({
    id: k.n,
    ta: `${k.l1} ${k.l2}`,
    tr: `${k.tr1} ${k.tr2}`,
    en: english.get(k.n) ?? "",
  })),
);
emit("search-index.json", search.toJSON());

const over = sizes.filter(
  (s) => s.gzip > (s.file === "search-index.json" ? SEARCH_BUDGET : SHARD_BUDGET),
);
const largest = [...sizes].sort((a, b) => b.gzip - a.gzip).slice(0, 4);
console.log(
  `emitted ${sizes.length} files; largest (gzip): ${largest.map((s) => `${s.file} ${(s.gzip / 1024).toFixed(1)} KB`).join(", ")}`,
);
console.log(
  `meaning coverage: ${
    Object.entries(index)
      .map(([l, v]) => `${l} ${v.chapters.length}/${CHAPTER_COUNT}`)
      .join(", ") || "none"
  }`,
);
if (over.length) {
  console.error(
    `over budget: ${over.map((s) => `${s.file} ${(s.gzip / 1024).toFixed(1)} KB`).join(", ")}`,
  );
  process.exit(1);
}
