/**
 * The multi-book model (docs/PLAN-v2.md §6). Every book is a "work": a manifest in
 * data/works/<id>/work.json, a tree of groups, and numbered verse units made of lines.
 * The Thirukkural keeps its own checksummed files and is adapted to this shape; new works
 * use the shape directly (`"format": "work"`).
 */
import { z } from "zod";
import type { Kural, Structure } from "../../src/lib/data/schema";
import { findTextProblems, scriptShare } from "../../src/lib/data/text";
import type { Report } from "./validate";

const text = z.string().min(1);
const Name = z.strictObject({ native: text, en: text, tr: text.optional() });
/** A path inside data/, so a manifest can never point a script at another part of the disk. */
const DataPath = z.string().regex(/^data(?:\/[a-z0-9][a-z0-9.-]*)+\.json$/iu);

export const WorkSchema = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]*$/u),
  title: Name,
  author: Name.optional(),
  lang: z.string().min(2),
  script: z.string().regex(/^[A-Z][a-z]{3}$/u),
  license: text,
  /** "/" for the Thirukkural, whose URLs predate the model; "/<id>" for every other work. */
  route: z.string().regex(/^\/[a-z0-9-]*$/u),
  unit: Name.extend({ count: z.number().int().positive() }),
  /** Outermost first. The last level is the one that holds the units. */
  levels: z.array(Name.extend({ key: z.string().regex(/^[a-z]+$/u) })).min(1),
  format: z.enum(["work", "thirukkural"]),
  files: z.strictObject({ structure: DataPath, units: DataPath }),
});
export type Work = z.infer<typeof WorkSchema>;

export type Group = {
  n: number;
  title: z.infer<typeof Name>;
  first: number;
  last: number;
  children?: Group[];
};
export const GroupSchema: z.ZodType<Group> = z.strictObject({
  n: z.number().int().positive(),
  title: Name,
  first: z.number().int().positive(),
  last: z.number().int().positive(),
  get children() {
    return z.array(GroupSchema).min(1).optional();
  },
});

export const UnitSchema = z.strictObject({
  n: z.number().int().positive(),
  lines: z.array(z.strictObject({ text, tr: text })).min(1),
});
export type Unit = z.infer<typeof UnitSchema>;

export function fromThirukkural(structure: Structure, kurals: Kural[]) {
  const { chapters, iyals, paals } = structure;
  const title = (x: { ta: string; en: string; tr: string }) => ({
    native: x.ta,
    en: x.en,
    tr: x.tr,
  });
  const span = (from: number, to: number) => ({
    first: chapters[from - 1]!.first,
    last: chapters[to - 1]!.last,
  });
  const groups: Group[] = paals.map((p) => ({
    n: p.n,
    title: title(p),
    ...span(p.firstChapter, p.lastChapter),
    children: iyals
      .filter((i) => i.paal === p.n)
      .map((i) => ({
        n: i.n,
        title: title(i),
        ...span(i.firstChapter, i.lastChapter),
        children: chapters
          .filter((c) => c.iyal === i.n)
          .map((c) => ({ n: c.n, title: title(c), first: c.first, last: c.last })),
      })),
  }));
  const units: Unit[] = kurals.map((k) => ({
    n: k.n,
    lines: [
      { text: k.l1, tr: k.tr1 },
      { text: k.l2, tr: k.tr2 },
    ],
  }));
  return { groups, units };
}

/** Groups must cover first..last in order with no gap or overlap, at every level. */
function checkTiling(groups: Group[], first: number, last: number, depth: number, at: string) {
  const errors: string[] = [];
  let next = first;
  for (const g of groups) {
    const here = `${at}/${g.n}`;
    if (g.first !== next || g.last < g.first)
      errors.push(`${here}: covers ${g.first}–${g.last}, expected to start at ${next}`);
    next = g.last + 1;
    if (depth > 1 !== Boolean(g.children)) errors.push(`${here}: wrong depth for the levels`);
    else if (g.children) errors.push(...checkTiling(g.children, g.first, g.last, depth - 1, here));
  }
  if (next !== last + 1) errors.push(`${at}: ends at ${next - 1}, expected ${last}`);
  return errors;
}

export function validateWork(work: Work, groups: Group[], units: Unit[]): Report {
  const errors = checkTiling(groups, 1, work.unit.count, work.levels.length, work.id);
  if (units.length !== work.unit.count)
    errors.push(`${work.id}: ${units.length} units, expected ${work.unit.count}`);
  units.forEach((u, i) => {
    const here = `${work.id} ${work.unit.en} ${u.n}`;
    if (u.n !== i + 1) errors.push(`${here}: out of order at position ${i + 1}`);
    for (const line of u.lines) {
      const problems = [...findTextProblems(line.text), ...findTextProblems(line.tr)];
      if (problems.length) errors.push(`${here}: ${problems.join(", ")}`);
      if (line.text !== line.text.normalize("NFC")) errors.push(`${here}: not NFC`);
      if (scriptShare(line.text, work.script) !== 1)
        errors.push(`${here}: letters outside ${work.script}`);
    }
  });
  return { errors, warnings: [] };
}

/** Rules across works: folder names, and URLs that cannot collide with the app or each other. */
export function validateWorkSet(works: { dir: string; work: Work }[], appRoutes: string[]): Report {
  const errors: string[] = [];
  const routes = new Set<string>();
  for (const { dir, work } of works) {
    if (dir !== work.id) errors.push(`${dir}: folder name differs from id "${work.id}"`);
    const own = work.format === "thirukkural" ? "/" : `/${work.id}`;
    if (work.route !== own) errors.push(`${work.id}: route must be ${own}`);
    if (appRoutes.includes(work.route.slice(1)))
      errors.push(`${work.id}: ${work.route} is already a page of the app`);
    if (routes.has(work.route)) errors.push(`${work.id}: ${work.route} is used twice`);
    routes.add(work.route);
  }
  return { errors, warnings: [] };
}
