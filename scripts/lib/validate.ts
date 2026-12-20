// Pure validators for canonical data and meanings (CLAUDE.md §6.1, §6.6). Each returns a list of
// errors (build fails) and warnings (logged only).
import {
  CHAPTER_COUNT,
  KURAL_COUNT,
  KuralSchema,
  MeaningSchema,
  StructureSchema,
  TranslationFileSchema,
  chapterOf,
  chapterRange,
  type Kural,
  type Meaning,
  type Structure,
} from "../../src/lib/data/schema";
import {
  findTextProblems,
  scriptShare,
  isLatinTransliteration,
  isTamilLine,
  words,
} from "../../src/lib/data/text";

export type Report = { errors: string[]; warnings: string[] };

const EXPECTED_PAALS = [
  { n: 1, chapters: 38, first: 1, last: 380 },
  { n: 2, chapters: 70, first: 381, last: 1080 },
  { n: 3, chapters: 25, first: 1081, last: 1330 },
] as const;

export function validateStructure(input: unknown): Report {
  const errors: string[] = [];
  const parsed = StructureSchema.safeParse(input);
  if (!parsed.success)
    return { errors: [`structure schema: ${parsed.error.message}`], warnings: [] };
  const s: Structure = parsed.data;

  if (s.chapters.length !== CHAPTER_COUNT)
    errors.push(`expected ${CHAPTER_COUNT} chapters, got ${s.chapters.length}`);
  s.chapters.forEach((c, i) => {
    const [first, last] = chapterRange(i + 1);
    if (c.n !== i + 1) errors.push(`chapter at index ${i} has n=${c.n}`);
    if (c.first !== first || c.last !== last)
      errors.push(`chapter ${c.n} covers ${c.first}-${c.last}, expected ${first}-${last}`);
    for (const f of [c.ta, c.en, c.tr])
      for (const p of findTextProblems(f)) errors.push(`chapter ${c.n} name: ${p}`);
  });

  for (const want of EXPECTED_PAALS) {
    const chs = s.chapters.filter((c) => c.paal === want.n);
    const paal = s.paals.find((p) => p.n === want.n);
    if (chs.length !== want.chapters)
      errors.push(`paal ${want.n}: ${chs.length} chapters, expected ${want.chapters}`);
    if (chs[0]?.first !== want.first || chs.at(-1)?.last !== want.last)
      errors.push(`paal ${want.n}: kural range mismatch`);
    if (!paal || paal.firstChapter !== chs[0]?.n || paal.lastChapter !== chs.at(-1)?.n)
      errors.push(`paal ${want.n}: chapter range mismatch`);
  }

  // Iyals must tile chapters 1–133 in order, with no gaps or overlaps, and sit inside one paal.
  let next = 1;
  for (const iyal of s.iyals) {
    if (iyal.firstChapter !== next)
      errors.push(`iyal ${iyal.n} starts at chapter ${iyal.firstChapter}, expected ${next}`);
    if (iyal.lastChapter < iyal.firstChapter) errors.push(`iyal ${iyal.n} is empty`);
    for (let c = iyal.firstChapter; c <= iyal.lastChapter; c++) {
      const ch = s.chapters[c - 1];
      if (ch && (ch.iyal !== iyal.n || ch.paal !== iyal.paal))
        errors.push(`chapter ${c} not assigned to iyal ${iyal.n}/paal ${iyal.paal}`);
    }
    next = iyal.lastChapter + 1;
  }
  if (next !== CHAPTER_COUNT + 1)
    errors.push(`iyals end at chapter ${next - 1}, expected ${CHAPTER_COUNT}`);
  return { errors, warnings: [] };
}

export function validateKurals(input: unknown): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!Array.isArray(input)) return { errors: ["kurals: not an array"], warnings };
  if (input.length !== KURAL_COUNT)
    errors.push(`expected ${KURAL_COUNT} kurals, got ${input.length}`);

  const seen = new Set<number>();
  input.forEach((raw, i) => {
    const parsed = KuralSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(
        `kural at index ${i}: ${parsed.error.issues.map((x) => `${x.path.join(".")} ${x.message}`).join("; ")}`,
      );
      return;
    }
    const k: Kural = parsed.data;
    if (k.n !== i + 1) errors.push(`kural at index ${i} has n=${k.n}`);
    if (seen.has(k.n)) errors.push(`duplicate kural ${k.n}`);
    seen.add(k.n);
    if (k.ch !== chapterOf(k.n))
      errors.push(`kural ${k.n} in chapter ${k.ch}, expected ${chapterOf(k.n)}`);
    for (const [field, value] of Object.entries({ l1: k.l1, l2: k.l2, tr1: k.tr1, tr2: k.tr2 })) {
      for (const p of findTextProblems(value)) errors.push(`kural ${k.n} ${field}: ${p}`);
    }
    if (!isTamilLine(k.l1) || !isTamilLine(k.l2))
      errors.push(`kural ${k.n}: Tamil line has non-Tamil, unassigned or non-NFC characters`);
    if (!isLatinTransliteration(k.tr1) || !isLatinTransliteration(k.tr2))
      errors.push(`kural ${k.n}: transliteration is not Latin text`);
    const w1 = words(k.l1).length;
    const w2 = words(k.l2).length;
    if (w1 !== 4 || w2 !== 3) warnings.push(`kural ${k.n}: ${w1}+${w2} words (traditional 4+3)`);
  });
  for (let n = 1; n <= KURAL_COUNT; n++) if (!seen.has(n)) errors.push(`missing kural ${n}`);
  return { errors, warnings };
}

export function validateMeanings(
  input: unknown,
  sourceIds: ReadonlySet<string>,
  expected: number[],
  label: string,
  script?: string,
): Report {
  const errors: string[] = [];
  if (!Array.isArray(input)) return { errors: [`${label}: not an array`], warnings: [] };
  const got = new Set<number>();
  for (const raw of input) {
    const parsed = MeaningSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(
        `${label}: ${parsed.error.issues.map((x) => `${x.path.join(".")} ${x.message}`).join("; ")}`,
      );
      continue;
    }
    const m: Meaning = parsed.data;
    if (got.has(m.n)) errors.push(`${label}: duplicate meaning for kural ${m.n}`);
    got.add(m.n);
    if (!sourceIds.has(m.src)) errors.push(`${label}: kural ${m.n} has unknown src "${m.src}"`);
    for (const p of findTextProblems(m.text)) errors.push(`${label}: kural ${m.n}: ${p}`);
    if (m.text.normalize("NFC") !== m.text) errors.push(`${label}: kural ${m.n}: not NFC`);
    const share = script ? scriptShare(m.text, script) : null;
    // Proper nouns may stay in Latin; anything below 85 % is the wrong language or script.
    if (share !== null && share < 0.85)
      errors.push(`${label}: kural ${m.n}: only ${Math.round(share * 100)}% ${script} letters`);
  }
  for (const n of expected) if (!got.has(n)) errors.push(`${label}: missing kural ${n}`);
  for (const n of got)
    if (!expected.includes(n)) errors.push(`${label}: kural ${n} does not belong here`);
  return { errors, warnings: [] };
}

/**
 * A verse translation file (data/translations/<id>.json): known source, kurals in order with no
 * duplicates, and every line passes the same text rules as meanings (§6.6). Partial coverage is
 * allowed (a translator may cover some books only) but reported.
 */
export function validateTranslation(
  input: unknown,
  sourceIds: ReadonlySet<string>,
  label: string,
): Report {
  const parsed = TranslationFileSchema.safeParse(input);
  if (!parsed.success)
    return {
      errors: [
        `${label}: ${parsed.error.issues
          .slice(0, 5)
          .map((x) => `${x.path.join(".")} ${x.message}`)
          .join("; ")}`,
      ],
      warnings: [],
    };
  const { source, count, kurals } = parsed.data;
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!sourceIds.has(source)) errors.push(`${label}: unknown source "${source}"`);
  if (count !== kurals.length) errors.push(`${label}: count ${count} but ${kurals.length} kurals`);
  let prev = 0;
  for (const v of kurals) {
    if (v.n <= prev) errors.push(`${label}: kural ${v.n} out of order or duplicated`);
    prev = v.n;
    for (const line of v.lines) {
      for (const p of findTextProblems(line)) errors.push(`${label}: kural ${v.n}: ${p}`);
      if (line.normalize("NFC") !== line) errors.push(`${label}: kural ${v.n}: not NFC`);
    }
  }
  if (kurals.length !== KURAL_COUNT)
    warnings.push(`${label}: ${kurals.length}/${KURAL_COUNT} kurals`);
  return { errors, warnings };
}
