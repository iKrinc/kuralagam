/**
 * Validates all shipped data (CLAUDE.md §6.1, §6.6) and the canonical-text checksum (§3.1).
 *
 *   pnpm validate:data             validate data/canonical, data/meanings and data/works (CI)
 *   pnpm validate:data --rebuild   first rebuild data/canonical from data/raw (needs pnpm fetch:sources)
 *
 * Rebuild: each kural line is taken by majority vote of tk120404, Project Madurai and Tamil
 * Wikisource (compared after NFC + whitespace normalisation); with no majority, Wikisource wins.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import {
  CHAPTER_COUNT,
  KURAL_COUNT,
  SourceSchema,
  chapterOf,
  chapterRange,
  type Chapter,
  type Iyal,
  type Kural,
  type PaalInfo,
  type Structure,
} from "../src/lib/data/schema";
import { isTamilLine } from "../src/lib/data/text";
import { getLanguage } from "../src/lib/languages";
import {
  majority,
  normaliseLine,
  parseProjectMadurai,
  parseWikisourceChapter,
  titleKey,
  type Couplet,
} from "./lib/parse-sources";
import {
  validateKurals,
  validateMeanings,
  validateStructure,
  validateTranslation,
  type Report,
} from "./lib/validate";
import {
  GroupSchema,
  UnitSchema,
  WorkSchema,
  fromThirukkural,
  validateWork,
  validateWorkSet,
} from "./lib/works";

const ROOT = process.cwd();
const RAW = join(ROOT, "data", "raw");
const CANON = join(ROOT, "data", "canonical");
const MEANINGS = join(ROOT, "data", "meanings");
const CHECKSUMS = join(ROOT, "data", "CHECKSUMS.txt");
const CANONICAL_FILES = ["kurals.ta.json", "structure.json"] as const;

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const writeJson = (path: string, data: unknown) =>
  writeFileSync(path, `${JSON.stringify(data, null, 1)}\n`);
const sha256 = (path: string) => createHash("sha256").update(readFileSync(path)).digest("hex");
const clean = (s: string) => s.normalize("NFC").replace(/\s+/gu, " ").trim();

// ---------- rebuild from raw ----------

const TkKural = z.object({
  Number: z.number(),
  Line1: z.string(),
  Line2: z.string(),
  transliteration1: z.string(),
  transliteration2: z.string(),
});
const TkName = z.object({
  name: z.string(),
  translation: z.string(),
  transliteration: z.string(),
  number: z.number(),
});
const TkChapter = TkName.extend({ start: z.number(), end: z.number() });
const TkIyal = TkName.extend({ chapters: z.object({ detail: z.array(TkChapter) }) });
const TkPaal = TkName.extend({ chapterGroup: z.object({ detail: z.array(TkIyal) }) });
const TkDetail = z.array(z.object({ section: z.object({ detail: z.array(TkPaal) }) })).min(1);

function buildStructure(): Structure {
  const detail = TkDetail.parse(readJson(join(RAW, "tk120404", "detail.json")));
  const paals: PaalInfo[] = [];
  const iyals: Iyal[] = [];
  const chapters: Chapter[] = [];
  for (const p of detail[0]!.section.detail) {
    const paal = p.number as 1 | 2 | 3;
    const paalChapters: number[] = [];
    for (const g of p.chapterGroup.detail) {
      const iyalN = iyals.length + 1;
      const chs = g.chapters.detail.map((c) => {
        chapters.push({
          n: c.number,
          ta: clean(c.name),
          en: clean(c.translation),
          tr: clean(c.transliteration),
          paal,
          iyal: iyalN,
          first: c.start,
          last: c.end,
        });
        return c.number;
      });
      paalChapters.push(...chs);
      iyals.push({
        n: iyalN,
        ta: IYAL_NAME_FIXES[clean(g.name)] ?? clean(g.name),
        en: clean(g.translation),
        tr: clean(g.transliteration),
        paal,
        firstChapter: Math.min(...chs),
        lastChapter: Math.max(...chs),
      });
    }
    paals.push({
      n: paal,
      ta: clean(p.name),
      en: clean(p.translation),
      tr: clean(p.transliteration),
      firstChapter: Math.min(...paalChapters),
      lastChapter: Math.max(...paalChapters),
    });
  }
  chapters.sort((a, b) => a.n - b.n);
  return { paals, iyals, chapters };
}

type Diff = {
  n: number;
  line: 1 | 2;
  chosen: string;
  agreed: string[];
  basis: string;
  note: string | undefined;
  readings: Record<string, string | null>;
};

/**
 * Lines where all three sources differ in letters and the Wikisource tie-breaker is visibly
 * wrong. Each entry selects an existing source reading (never new text) and says why.
 * Reviewed 2026-11-02; listed in docs/SOURCES.md.
 */
const REVIEWED_CHOICES: Record<
  string,
  { source: "tk120404" | "projectmadurai" | "wikisource"; why: string }
> = {
  "254.1": {
    source: "tk120404",
    why: "Wikisource has யாதெனில் (ல்/ன் slip); Project Madurai lost the initial அ in font conversion; tk120404 is the intact traditional reading.",
  },
  "895.1": {
    source: "tk120404",
    why: "Wikisource's line 1 omits வெந்துப்பின்; tk120404 and Project Madurai both carry it (Project Madurai with split spacing).",
  },
};

function buildKurals(structure: Structure): { kurals: Kural[]; diffs: Diff[] } {
  const tk = z
    .object({ kural: z.array(TkKural) })
    .parse(readJson(join(RAW, "tk120404", "thirukkural.json"))).kural;
  const pm = parseProjectMadurai(
    readFileSync(join(RAW, "projectmadurai", "pmuni0001.html"), "utf8"),
  );
  const ws = new Map<number, Couplet>();
  const wsDir = join(RAW, "wikisource");
  const manifest = z
    .object({ pages: z.array(z.object({ title: z.string(), file: z.string() })) })
    .parse(readJson(join(wsDir, "manifest.json")));
  // Align each page to a chapter by content (page titles use different sandhi spellings and the
  // printed numbers have typos). Every chapter must be matched exactly once, with high similarity.
  const tkChapterText = (c: number) => {
    const [first, last] = chapterRange(c);
    return tk
      .filter((k) => k.Number >= first && k.Number <= last)
      .map((k) => k.Line1 + k.Line2)
      .join("");
  };
  const tkTexts = Array.from({ length: structure.chapters.length }, (_, i) =>
    bigrams(titleKey(tkChapterText(i + 1))),
  );
  const matched = new Map<number, string>();
  for (const page of manifest.pages) {
    const couplets = parseWikisourceChapter(readFileSync(join(wsDir, page.file), "utf8"));
    const own = bigrams(titleKey(couplets.flat().join("")));
    const scores = tkTexts.map((t) => dice(own, t));
    const best = scores.indexOf(Math.max(...scores));
    const chapter = best + 1;
    if (scores[best]! < 0.8)
      throw new Error(
        `wikisource "${page.title}" best match chapter ${chapter} only ${scores[best]!.toFixed(2)}`,
      );
    if (matched.has(chapter))
      throw new Error(
        `wikisource chapter ${chapter} matched twice: ${matched.get(chapter)} / ${page.title}`,
      );
    matched.set(chapter, page.title);
    if (couplets.length !== 10)
      console.warn(`wikisource chapter ${chapter}: ${couplets.length} couplets parsed`);
    const [first] = chapterRange(chapter);
    couplets.forEach((c, i) => ws.set(first + i, c));
  }
  console.log(`parsed: tk120404 ${tk.length}, projectmadurai ${pm.size}, wikisource ${ws.size}`);

  const kurals: Kural[] = [];
  const diffs: Diff[] = [];
  for (let n = 1; n <= KURAL_COUNT; n++) {
    const t = tk.find((k) => k.Number === n);
    if (!t) throw new Error(`tk120404 lacks kural ${n}`);
    const lines = ([1, 2] as const).map((line) => {
      const idx = line - 1;
      const all = [
        { id: "tk120404", text: normaliseLine(line === 1 ? t.Line1 : t.Line2) },
        { id: "projectmadurai", text: pm.get(n)?.[idx] },
        { id: "wikisource", text: ws.get(n)?.[idx] },
      ];
      // A reading with characters outside assigned Tamil script (encoding damage) cannot vote.
      const readings = all.map((r) => ({
        id: r.id,
        text: r.text && isTamilLine(r.text) ? r.text : undefined,
      }));
      const voted = majority(readings, "wikisource", ["wikisource", "tk120404", "projectmadurai"]);
      if (!voted) throw new Error(`no valid reading for kural ${n} line ${line}`);
      const override = REVIEWED_CHOICES[`${n}.${line}`];
      const vote = override
        ? {
            ...voted,
            text: readings.find((r) => r.id === override.source)?.text ?? "",
            agreed: [override.source],
            basis: "reviewed",
          }
        : voted;
      if (!vote.text)
        throw new Error(`reviewed choice for ${n}.${line} points at a missing reading`);
      if (vote.agreed.length < 3 || override) {
        diffs.push({
          n,
          line,
          chosen: vote.text,
          agreed: vote.agreed,
          basis: vote.basis,
          note: override?.why,
          readings: Object.fromEntries(all.map((r) => [r.id, r.text ?? null])),
        });
      }
      return vote.text;
    });
    const l2 = lines[1]!.endsWith("?") ? lines[1]! : `${lines[1]!}.`;
    const tr = TRANSLITERATION_FIXES[n] ?? {};
    kurals.push({
      n,
      ch: chapterOf(n),
      l1: lines[0]!,
      l2,
      tr1: tr.tr1 ?? clean(t.transliteration1),
      tr2: tr.tr2 ?? clean(t.transliteration2),
    });
  }
  return { kurals, diffs };
}

function bigrams(s: string): Map<string, number> {
  const m = new Map<string, number>();
  const cps = [...s];
  for (let i = 0; i < cps.length - 1; i++) {
    const g = cps[i]! + cps[i + 1]!;
    m.set(g, (m.get(g) ?? 0) + 1);
  }
  return m;
}

/** Sørensen–Dice similarity over code-point bigram multisets. */
function dice(a: Map<string, number>, b: Map<string, number>): number {
  let overlap = 0;
  let total = 0;
  for (const [g, n] of a) {
    overlap += Math.min(n, b.get(g) ?? 0);
    total += n;
  }
  for (const n of b.values()) total += n;
  return total === 0 ? 0 : (2 * overlap) / total;
}

/**
 * tk120404 transliterations containing U+FFFD (encoding damage), repaired from the Tamil line.
 * Transliteration is project-derived Latin, not the sacred Tamil text (CLAUDE.md §3.1).
 */
const TRANSLITERATION_FIXES: Record<number, { tr1?: string; tr2?: string }> = {
  50: { tr1: "Vaiyaththul Vaazhvaangu Vaazhpavan Vaanuraiyum" },
  165: { tr2: "Vazhukkiyum Keteen Padhu" },
  479: { tr1: "Alavarindhu Vaazhaadhaan Vaazhkkai Ulapola" },
  763: { tr1: "Oliththakkaal Ennaam Uvari Elippakai" },
  895: { tr1: "Yaantuch Chendru Yaantum Ularaakaar Vendhuppin" },
  876: { tr1: "Therinum Theraa Vitinum Azhivinkan" },
  940: {
    tr1: "Izhaththoroouum Kaadhalikkum Soodhepol Thunpam",
    tr2: "Uzhaththoroouum Kaadhatru Uyir",
  },
  967: { tr1: "Ottaarpin Sendroruvan Vaazhdhalin Annilaiye" },
  1141: { tr1: "Alarezha Aaruyir Nirkum Adhanaip" },
  1192: { tr2: "Veezhvaar Alikkum Ali" },
};

/** Iyal names in the source with a clear typo; logged in DECISIONS.md. */
const IYAL_NAME_FIXES: Record<string, string> = { படையில்: "படையியல்" };

function rebuild(): void {
  mkdirSync(CANON, { recursive: true });
  const structure = buildStructure();
  const { kurals, diffs } = buildKurals(structure);
  writeJson(join(CANON, "structure.json"), structure);
  writeJson(join(CANON, "kurals.ta.json"), kurals);
  writeJson(join(ROOT, "data", "crosscheck.json"), {
    note: "Lines where the three sources did not all agree (after NFC + whitespace normalisation). 'chosen' is the shipped reading.",
    count: diffs.length,
    diffs,
  });
  writeFileSync(
    CHECKSUMS,
    CANONICAL_FILES.map((f) => `${sha256(join(CANON, f))}  data/canonical/${f}`).join("\n") + "\n",
  );
  console.log(
    `rebuilt canonical data; ${diffs.length} lines without unanimous agreement (data/crosscheck.json)`,
  );
}

// ---------- validation ----------

function validateMeaningTree(): Report {
  const errors: string[] = [];
  const sourcesPath = join(MEANINGS, "sources.json");
  if (!existsSync(sourcesPath)) return { errors: [], warnings: ["no data/meanings yet"] };
  const sources = z.array(SourceSchema).safeParse(readJson(sourcesPath));
  if (!sources.success) return { errors: [`sources.json: ${sources.error.message}`], warnings: [] };
  const ids = new Set(sources.data.map((s) => s.id));
  if (ids.size !== sources.data.length) errors.push("sources.json: duplicate ids");
  const warnings: string[] = [];
  for (const lang of readdirSync(MEANINGS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)) {
    const files = readdirSync(join(MEANINGS, lang)).filter((f) => /^\d+\.json$/u.test(f));
    for (const f of files) {
      const ch = Number(f.replace(".json", ""));
      if (ch < 1 || ch > CHAPTER_COUNT) {
        errors.push(`${lang}/${f}: no such chapter`);
        continue;
      }
      const [first, last] = chapterRange(ch);
      const expected = Array.from({ length: last - first + 1 }, (_, i) => first + i);
      const r = validateMeanings(
        readJson(join(MEANINGS, lang, f)),
        ids,
        expected,
        `${lang}/${f}`,
        getLanguage(lang)?.script,
      );
      errors.push(...r.errors);
    }
    if (files.length !== CHAPTER_COUNT)
      warnings.push(`${lang}: ${files.length}/${CHAPTER_COUNT} chapters`);
  }
  return { errors, warnings };
}

function validateTranslations(): Report {
  const dir = join(ROOT, "data", "translations");
  if (!existsSync(dir)) return { errors: [], warnings: [] };
  const sources = z.array(SourceSchema).parse(readJson(join(MEANINGS, "sources.json")));
  const ids = new Set(sources.filter((s) => s.kind === "translation").map((s) => s.id));
  const errors: string[] = [];
  const warnings: string[] = [];
  // Review notes and reports sit beside the data; only <id>.json files are translations.
  for (const f of readdirSync(dir).filter(
    (f) => /^[a-z0-9-]+\.json$/u.test(f) && !f.includes("review"),
  )) {
    const r = validateTranslation(readJson(join(dir, f)), ids, `translations/${f}`);
    errors.push(...r.errors);
    warnings.push(...r.warnings);
  }
  return { errors, warnings };
}

function validateChecksums(): Report {
  const errors: string[] = [];
  if (!existsSync(CHECKSUMS)) return { errors: ["data/CHECKSUMS.txt missing"], warnings: [] };
  const decisions = readFileSync(join(ROOT, "docs", "DECISIONS.md"), "utf8");
  for (const line of readFileSync(CHECKSUMS, "utf8").trim().split("\n")) {
    const [hash, file] = line.split(/\s+/u);
    if (!hash || !file) continue;
    const actual = sha256(join(ROOT, file));
    if (actual !== hash) errors.push(`${file}: checksum ${actual} does not match CHECKSUMS.txt`);
    if (!decisions.includes(hash))
      errors.push(`${file}: checksum ${hash} has no entry in docs/DECISIONS.md (CLAUDE.md §3.1)`);
  }
  return { errors, warnings: [] };
}

/** Every book in data/works, read through the shape they all share. */
function validateWorks(): Report {
  const root = join(ROOT, "data", "works");
  const works = readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => ({
      dir: d.name,
      work: WorkSchema.parse(readJson(join(root, d.name, "work.json"))),
    }));
  const pages = readdirSync(join(ROOT, "src", "app"), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
  const checksums = readFileSync(CHECKSUMS, "utf8");
  const { errors } = validateWorkSet(works, pages);
  for (const { work } of works) {
    const structure = readJson(join(ROOT, work.files.structure));
    const units = readJson(join(ROOT, work.files.units));
    const { groups, units: list } =
      work.format === "thirukkural"
        ? fromThirukkural(structure as Structure, units as Kural[])
        : {
            groups: z.array(GroupSchema).parse(structure),
            units: z.array(UnitSchema).parse(units),
          };
    errors.push(...validateWork(work, groups, list).errors);
    for (const file of Object.values(work.files))
      if (!checksums.includes(`  ${file}\n`)) errors.push(`${file}: not in CHECKSUMS.txt`);
  }
  return { errors, warnings: [] };
}

if (process.argv.includes("--rebuild")) rebuild();

const reports: [string, Report][] = [
  ["structure", validateStructure(readJson(join(CANON, "structure.json")))],
  ["kurals", validateKurals(readJson(join(CANON, "kurals.ta.json")))],
  ["meanings", validateMeaningTree()],
  ["translations", validateTranslations()],
  ["checksums", validateChecksums()],
  ["works", validateWorks()],
];
let failed = false;
for (const [name, r] of reports) {
  if (r.warnings.length)
    console.warn(
      `${name}: ${r.warnings.length} warning(s)\n  ${r.warnings.slice(0, 15).join("\n  ")}${r.warnings.length > 15 ? "\n  …" : ""}`,
    );
  if (r.errors.length) {
    failed = true;
    console.error(`${name}: ${r.errors.length} error(s)\n  ${r.errors.slice(0, 40).join("\n  ")}`);
  } else console.log(`${name}: ok`);
}
process.exit(failed ? 1 : 0);
