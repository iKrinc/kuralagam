import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Kural, Structure } from "../../src/lib/data/schema";
import {
  GroupSchema,
  UnitSchema,
  WorkSchema,
  fromThirukkural,
  validateWork,
  validateWorkSet,
  type Group,
} from "./works";

const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const kural = WorkSchema.parse(read("data/works/thirukkural/work.json"));

/** A made-up two-poem work in the generic format; not a real text. */
const small = WorkSchema.parse({
  id: "sample",
  title: { native: "மாதிரி", en: "Sample" },
  lang: "ta",
  script: "Taml",
  license: "CC0",
  route: "/sample",
  unit: { native: "பாடல்", en: "poem", count: 2 },
  levels: [{ key: "part", native: "பகுதி", en: "part" }],
  format: "work",
  files: { structure: "data/works/sample/structure.json", units: "data/works/sample/units.json" },
});
const group: Group = GroupSchema.parse({
  n: 1,
  title: { native: "ஒன்று", en: "One" },
  first: 1,
  last: 2,
});
const units = [1, 2].map((n) =>
  UnitSchema.parse({ n, lines: [{ text: "ஒரு வரி", tr: "oru vari" }] }),
);

describe("works", () => {
  it("reads the Thirukkural through the generic shape without changing its text", () => {
    const kurals = read(kural.files.units) as Kural[];
    const { groups, units: all } = fromThirukkural(
      read(kural.files.structure) as Structure,
      kurals,
    );
    expect(validateWork(kural, groups, all).errors).toEqual([]);
    expect(groups.map((g) => [g.first, g.last])).toEqual([
      [1, 380],
      [381, 1080],
      [1081, 1330],
    ]);
    expect(all[41]!.lines.map((l) => l.text)).toEqual([kurals[41]!.l1, kurals[41]!.l2]);
  });

  it("accepts a work of another size, depth and line count as data alone", () => {
    expect(validateWork(small, [group], units).errors).toEqual([]);
  });

  it("reports gaps, wrong depth, missing units and stray text", () => {
    expect(validateWork(small, [{ ...group, first: 2 }], units).errors[0]).toContain(
      "expected to start at 1",
    );
    expect(validateWork(small, [{ ...group, children: [group] }], units).errors[0]).toContain(
      "wrong depth",
    );
    expect(validateWork(small, [group], units.slice(0, 1)).errors[0]).toContain("expected 2");
    const latin = [{ n: 1, lines: [{ text: "ஒரு line", tr: "oru" }] }, units[1]!];
    expect(validateWork(small, [group], latin).errors[0]).toContain("letters outside Taml");
  });

  it("keeps routes and file paths safe", () => {
    const set = (work: typeof small, dir = work.id) => validateWorkSet([{ dir, work }], ["about"]);
    expect(set(small).errors).toEqual([]);
    expect(set(small, "other").errors[0]).toContain("folder name");
    expect(set({ ...small, id: "about", route: "/about" }).errors[0]).toContain("already a page");
    const outside = { ...small, files: { ...small.files, units: "data/../secret.json" } };
    expect(WorkSchema.safeParse(outside).success).toBe(false);
  });
});
