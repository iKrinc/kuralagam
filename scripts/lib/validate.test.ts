import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Kural, Structure } from "../../src/lib/data/schema";
import { findTextProblems, isTamilLine, scriptShare } from "../../src/lib/data/text";
import { majority, extractCouplets, normaliseLine } from "./parse-sources";
import {
  validateKurals,
  validateMeanings,
  validateStructure,
  validateTranslation,
} from "./validate";

const root = process.cwd();
const kurals = JSON.parse(
  readFileSync(join(root, "data/canonical/kurals.ta.json"), "utf8"),
) as Kural[];
const structure = JSON.parse(
  readFileSync(join(root, "data/canonical/structure.json"), "utf8"),
) as Structure;
const clone = <T>(x: T): T => structuredClone(x);
const cp = (n: number) => String.fromCodePoint(n);

describe("canonical data", () => {
  it("passes all structure assertions", () => {
    expect(validateStructure(structure).errors).toEqual([]);
  });

  it("passes all kural assertions", () => {
    expect(validateKurals(kurals).errors).toEqual([]);
  });
});

describe("validateKurals failing cases", () => {
  it("reports a missing kural", () => {
    const data = clone(kurals).filter((k) => k.n !== 500);
    const { errors } = validateKurals(data);
    expect(errors).toContain("missing kural 500");
    expect(errors.some((e) => e.startsWith("expected 1330 kurals"))).toBe(true);
  });

  it("rejects HTML in a line", () => {
    const data = clone(kurals);
    data[0]!.l1 = "<b>அகர</b> முதல";
    expect(validateKurals(data).errors).toContain("kural 1 l1: html");
  });

  it("rejects a bidi control character", () => {
    const data = clone(kurals);
    data[9]!.l2 = `${data[9]!.l2}${cp(0x202e)}`;
    expect(validateKurals(data).errors).toContain("kural 10 l2: bidi");
  });

  it("rejects unassigned code points in the Tamil block (encoding damage)", () => {
    const data = clone(kurals);
    data[598]!.l2 = `${cp(0xba6)}வ்ருஉம் புலிதாக் குறின்.`;
    expect(validateKurals(data).errors.some((e) => e.startsWith("kural 599: Tamil line"))).toBe(
      true,
    );
  });

  it("rejects a kural in the wrong chapter", () => {
    const data = clone(kurals);
    data[10]!.ch = 1;
    expect(validateKurals(data).errors).toContain("kural 11 in chapter 1, expected 2");
  });
});

describe("validateStructure failing cases", () => {
  it("rejects a chapter with the wrong size", () => {
    const s = clone(structure);
    s.chapters[4]!.last = 51;
    expect(validateStructure(s).errors).toContain("chapter 5 covers 41-51, expected 41-50");
  });

  it("rejects iyals that leave a gap", () => {
    const s = clone(structure);
    s.iyals[1]!.firstChapter += 1;
    expect(validateStructure(s).errors.some((e) => e.includes("iyal 2 starts at chapter"))).toBe(
      true,
    );
  });

  it("rejects a wrong paal boundary", () => {
    const s = clone(structure);
    s.chapters[37]!.paal = 2;
    expect(validateStructure(s).errors.some((e) => e.startsWith("paal 1"))).toBe(true);
  });
});

describe("validateMeanings", () => {
  const ids = new Set(["kuralagam-plain-en"]);
  const ok = Array.from({ length: 10 }, (_, i) => ({
    n: i + 1,
    text: "A plain meaning.",
    src: "kuralagam-plain-en",
  }));
  const expected = ok.map((m) => m.n);

  it("accepts a valid chapter", () => {
    expect(validateMeanings(ok, ids, expected, "en/1").errors).toEqual([]);
  });

  it("rejects HTML in a meaning", () => {
    const bad = clone(ok);
    bad[2]!.text = "Read <script>x</script> this.";
    expect(validateMeanings(bad, ids, expected, "en/1").errors).toContain("en/1: kural 3: html");
  });

  it("rejects an unknown source and a missing kural", () => {
    const bad = clone(ok).slice(0, 9);
    bad[0]!.src = "made-up";
    const { errors } = validateMeanings(bad, ids, expected, "en/1");
    expect(errors).toContain('en/1: kural 1 has unknown src "made-up"');
    expect(errors).toContain("en/1: missing kural 10");
  });

  it("rejects invisible characters but keeps ZWJ/ZWNJ", () => {
    const zwsp = clone(ok);
    zwsp[0]!.text = `A${cp(0x200b)}B`;
    expect(validateMeanings(zwsp, ids, expected, "en/1").errors).toContain(
      "en/1: kural 1: invisible",
    );
    const zwj = clone(ok);
    zwj[0]!.text = `क्${cp(0x200d)}ष`;
    expect(validateMeanings(zwj, ids, expected, "en/1").errors).toEqual([]);
  });
});

describe("text helpers", () => {
  it("flags control characters and untrimmed text", () => {
    expect(findTextProblems(`a${cp(7)}b`)).toContain("control");
    expect(findTextProblems(" a")).toContain("untrimmed");
    expect(findTextProblems("a  b")).toContain("untrimmed");
  });

  it("accepts a valid Tamil line with a question mark", () => {
    expect(isTamilLine("போஒய்ப் பெறுவ தெவன்?")).toBe(true);
    expect(isTamilLine("abc")).toBe(false);
  });
});

describe("source parsing", () => {
  it("normalises verse numbers, full stops and spacing", () => {
    expect(normaliseLine("  பகவன்  முதற்றே உலகு.   1")).toBe("பகவன் முதற்றே உலகு");
  });

  it("extracts couplets whether the verse number ends the line or stands alone", () => {
    expect(
      extractCouplets([
        "1.1 தலைப்பு",
        "ஒன்று இரண்டு",
        "மூன்று நான்கு 1",
        "ஐந்து ஆறு",
        "ஏழு எட்டு",
        "2",
      ]),
    ).toEqual([
      ["ஒன்று இரண்டு", "மூன்று நான்கு"],
      ["ஐந்து ஆறு", "ஏழு எட்டு"],
    ]);
  });

  it("votes on letters before spacing, and falls back to the tie-breaker", () => {
    const pref = ["wikisource", "tk120404", "projectmadurai"];
    const spacing = majority(
      [
        { id: "tk120404", text: "பகைகொளலிற்" },
        { id: "projectmadurai", text: "பகை கொளலிற்" },
        { id: "wikisource", text: "பகைகொளவிற்" },
      ],
      "wikisource",
      pref,
    );
    expect(spacing).toEqual({
      text: "பகைகொளலிற்",
      agreed: ["tk120404", "projectmadurai"],
      basis: "letters",
    });
    const tie = majority(
      [
        { id: "tk120404", text: "அ" },
        { id: "projectmadurai", text: "ஆ" },
        { id: "wikisource", text: "இ" },
      ],
      "wikisource",
      pref,
    );
    expect(tie?.text).toBe("இ");
  });
});

describe("validateTranslation", () => {
  const ids = new Set(["pope-1886-en"]);
  const file = (kurals: unknown[]) => ({ source: "pope-1886-en", count: kurals.length, kurals });

  it("accepts verse in two or four lines and reports partial coverage", () => {
    const r = validateTranslation(
      file([
        {
          n: 1,
          lines: ["A, as its first of letters, every speech maintains;", "The world's domains"],
        },
        { n: 2, lines: ["one", "two", "three", "four"] },
      ]),
      ids,
      "t",
    );
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual(["t: 2/1330 kurals"]);
  });

  it("rejects unknown sources, bad order, a single line, and hidden characters", () => {
    expect(validateTranslation({ ...file([]), source: "x" }, ids, "t").errors[0]).toMatch(
      /kurals/u,
    );
    const bad = validateTranslation(
      {
        source: "nobody",
        count: 2,
        kurals: [
          { n: 5, lines: ["a", "b"] },
          { n: 3, lines: ["a\u202Eb", "c"] },
        ],
      },
      ids,
      "t",
    );
    expect(bad.errors.join("\n")).toMatch(/unknown source/u);
    expect(bad.errors.join("\n")).toMatch(/out of order/u);
    expect(bad.errors.join("\n")).toMatch(/kural 3/u);
    expect(
      validateTranslation(file([{ n: 1, lines: ["only one"] }]), ids, "t").errors,
    ).toHaveLength(1);
  });
});

describe("scriptShare", () => {
  it("measures how much of a meaning is in the language's own script", () => {
    expect(scriptShare("ગુજરાતી લખાણ.", "Gujr")).toBe(1);
    expect(scriptShare("हिन्दी में लिखा", "Gujr")).toBe(0);
    expect(scriptShare("ಕನ್ನಡ Valluvar", "Knda")).toBeLessThan(0.85);
    expect(scriptShare("اردو میں۔", "Arab")).toBe(1);
    expect(scriptShare("日本語のテキスト", "Jpan")).toBe(1);
    expect(scriptShare("abc", "Zzzz")).toBeNull();
  });

  it("fails meanings written in the wrong script", () => {
    const r = validateMeanings(
      [{ n: 1, text: "Written in English by mistake.", src: "s" }],
      new Set(["s"]),
      [1],
      "gu/1.json",
      "Gujr",
    );
    expect(r.errors).toEqual(["gu/1.json: kural 1: only 0% Gujr letters"]);
  });
});
