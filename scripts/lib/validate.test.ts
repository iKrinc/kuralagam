import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Kural, Structure } from "../../src/lib/data/schema";
import { findTextProblems, isTamilLine } from "../../src/lib/data/text";
import { majority, extractCouplets, normaliseLine } from "./parse-sources";
import { validateKurals, validateMeanings, validateStructure } from "./validate";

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
