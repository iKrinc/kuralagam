import { describe, expect, it } from "vitest";
import {
  alignWitness,
  changeId,
  dice,
  isEnglishLine,
  letters,
  reconcile,
  similarity,
  splitLines,
  tokens,
  verdict,
} from "./pope";

describe("Pope verification", () => {
  it("compares letters only and scores similarity", () => {
    expect(letters("The 'Primal Deity'!")).toBe("theprimaldeity");
    expect(similarity("abc", "abc")).toBe(1);
    expect(similarity("kitten", "sitting")).toBeCloseTo(1 - 3 / 7);
    expect(dice("night", "nacht")).toBeCloseTo(0.25);
  });

  it("tells English verse from Tamil read as junk", () => {
    expect(
      isEnglishLine("The world its course maintains through life that rain unfailing gives ;"),
    ).toBe(true);
    expect(isEnglishLine("<oUn~6$<5$r   ^2/(ol)<55i£)    (SULplEjSl")).toBe(false);
    expect(isEnglishLine("12.")).toBe(false);
  });

  it("aligns couplets in order through a noisy scan and splits them into lines", () => {
    const witness = {
      id: "t",
      lines: [
        "CHAPTER II. — THE EXCELLENCE OF RAIN.",
        "<oUn~6$<5$r ^2/(ol)<55i£)",
        "The  world  its  course  maintains  through  life  that  rain  unfailing  gives  ;",
        "Thus  rain  is  known  the  true  ambrosial  food  of  all  that  lives.",
        "12.",
        "The  rain  makes  pleasant  food  for  eaters  rise  ;",
        "As  food  itself,  thirst-quenching  draught  supp1ies.",
      ],
    };
    const cands = [
      "The world its course maintains through life that rain unfailing gives; Thus rain is known the true ambrosial food of all that lives",
      "The rain makes pleasant food for eaters rise; As food itself, thirst-quenching draught supplies",
      "An invented line that the book never printed at all, anywhere in it",
    ];
    const m = alignWitness(cands, witness);
    expect(m[0]!.score).toBeGreaterThan(0.97);
    expect(m[0]!.span).toBe(2);
    expect(m[1]!.score).toBeGreaterThan(0.95);
    expect(m[2]?.score ?? 0).toBeLessThan(0.6);
    expect(verdict([m[0]!.score])).toBe("verified");
    expect(verdict([0.88, 0.86])).toBe("verified");
    expect(verdict([0.88, 0.7])).toBe("unverified");
    expect(splitLines(cands[1]!, m[1]!.text)).toEqual([
      "The rain makes pleasant food for eaters rise;",
      "As food itself, thirst-quenching draught supplies",
    ]);
    expect(splitLines("one two", undefined)).toEqual(["one two"]);
    expect(
      splitLines("Goddess? or peafowl rare? She whose ears rich jewels wear, Is she a maid?", [
        "Goddess ? or peafowl rare ?",
        "She whose ears rich jewels wear,",
        "Is she a maid ?",
      ]),
    ).toEqual(["Goddess? or peafowl rare?", "She whose ears rich jewels wear,", "Is she a maid?"]);
  });
});

describe("reconciling the transcription with the scans", () => {
  const vocab = new Set([
    "though",
    "tis",
    "no",
    "itself",
    "fruit",
    "at",
    "all",
    "by",
    "palm",
    "tree",
  ]);

  it("restores words the scans agree on and ignores OCR noise", () => {
    const r = reconcile(
      "'Tis no reproach unpropitious fate should ban;",
      [
        ["'Tis no reproach though unpropitious fate should ban ;"],
        ["'Tis no reproach though unpropitlous fate shou1d ban ;"],
        ["'Tis no reproaeh thongh unpropitious fate should ban ;"],
      ],
      vocab,
    );
    expect(r.text).toBe("'Tis no reproach though unpropitious fate should ban;");
    expect(r.changes).toEqual([{ kind: "insert", word: "though", at: 3, scans: 2 }]);
  });

  it("leaves a printer's repeated word out, and needs two scans for any change", () => {
    const dup = reconcile(
      "Exists while to itself is true",
      [["Exists while to itself itself is true."], ["Exists while to itself itself is true."]],
      vocab,
    );
    expect(dup.text).toBe("Exists while to itself is true");
    expect(dup.changes[0]!.kind).toBe("duplicate-ignored");
    const one = reconcile(
      "No fruit have men",
      [["No fruit at all have men"], ["No fruit have men"]],
      vocab,
    );
    expect(one.text).toBe("No fruit have men");
    expect(one.changes).toEqual([]);
  });

  it("never writes in OCR junk, spacing variants or split contractions", () => {
    const r = reconcile(
      "Of palm tree height, they've gone",
      [["Of palm-tree height, they 've tbn gone"], ["Of palm-tree height, they 've tbn gone"]],
      vocab,
    );
    expect(r).toEqual({ text: "Of palm tree height, they've gone", changes: [] });
  });

  it("applies only the changes a reviewer accepted", () => {
    const scans = [
      ["'Tis no reproach though fate should ban"],
      ["'Tis no reproach though fate should ban"],
    ];
    const rejected = reconcile(
      "'Tis no reproach fate should ban",
      scans,
      vocab,
      (c) => changeId(c) !== "insert@3:though",
    );
    expect(rejected.text).toBe("'Tis no reproach fate should ban");
    expect(rejected.changes.map(changeId)).toEqual(["insert@3:though"]);
  });

  it("separates lines the transcription ran together and keeps lone punctuation", () => {
    expect(tokens("power of mind'Externe to man — all").map((t) => t.raw)).toEqual([
      "power",
      "of",
      "mind'",
      "Externe",
      "to",
      "man —",
      "all",
    ]);
    expect(tokens("yet gainBy wrong, gain,'Tis say!Unless").map((t) => t.raw)).toEqual([
      "yet",
      "gain",
      "By",
      "wrong,",
      "gain,",
      "'Tis",
      "say!",
      "Unless",
    ]);
  });
});
