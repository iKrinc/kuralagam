import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isAiMeaning, meaningLang } from "@/lib/data/meaning";
import type { Source } from "@/lib/data/schema";
import { kuralAsText } from "@/lib/share/clipboard";

const sources = Object.values(
  JSON.parse(readFileSync(join(process.cwd(), "data/meanings/sources.json"), "utf8")) as Source[],
);

describe("AI labelling (CLAUDE.md §3.2)", () => {
  it("agrees with every source's recorded method", () => {
    expect(sources.length).toBeGreaterThan(20);
    for (const s of sources)
      expect([s.id, isAiMeaning({ src: s.id })]).toEqual([s.id, s.method !== "human"]);
  });

  it("travels with copied text", () => {
    const text = kuralAsText({ n: 1, l1: "a", l2: "b" }, { text: "M.", lang: "en", note: "AI" });
    expect(text).toContain("M. (AI)");
  });

  it("knows an English fallback from the language that was asked for", () => {
    expect(meaningLang({ n: 1, text: "x", src: "kuralagam-plain-en" }, "ur")).toBe("en");
    expect(meaningLang({ n: 1, text: "x", src: "kuralagam-mt-ur" }, "ur")).toBe("ur");
  });
});
