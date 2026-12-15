import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SCRIPTS, transliterate } from "@/lib/script/transliterate";

describe("Tamil → other scripts, letter for letter", () => {
  it("Devanagari keeps Tamil-only letters with their Unicode partners", () => {
    expect(transliterate("அகர முதல", "deva")).toBe("अकर मुतल");
    expect(transliterate("தமிழ்", "deva")).toBe("तमिऴ्");
    expect(transliterate("கொல்லாமை", "deva")).toBe("कॊल्लामै");
    expect(transliterate("அறம்", "deva")).toBe("अऱम्");
  });

  it("Telugu, Kannada and Malayalam", () => {
    expect(transliterate("வள்ளுவர்", "telu")).toBe("వళ్ళువర్");
    expect(transliterate("தமிழ்", "knda")).toBe("ತಮಿೞ್");
    // Letter for letter: ப is "p" (Tamil does not mark the voiced "b" sound).
    expect(transliterate("அன்பு", "knda")).toBe("ಅನ್ಪು");
    expect(transliterate("அன்பு", "mlym")).toBe("അഩ്പു");
    expect(transliterate("கொல்லாமை", "mlym")).toBe("കൊല്ലാമൈ");
  });

  it("ISO 15919 Latin", () => {
    expect(transliterate("அகர முதல எழுத்தெல்லாம் ஆதி", "latn")).toBe("akara mutala eḻuttellām āti");
    expect(transliterate("பகவன் முதற்றே உலகு.", "latn")).toBe("pakavaṉ mutaṟṟē ulaku.");
    expect(transliterate("அஃது", "latn")).toBe("aḵtu");
  });

  it("leaves no Tamil letters behind for any kural, in any script", () => {
    const kurals = JSON.parse(
      readFileSync(join(process.cwd(), "data/canonical/kurals.ta.json"), "utf8"),
    ) as { l1: string; l2: string }[];
    for (const s of SCRIPTS) {
      for (const k of kurals) {
        const out = transliterate(`${k.l1} ${k.l2}`, s.id);
        expect(out, `${s.id}: ${k.l1}`).not.toMatch(/[஀-௿]/u);
      }
    }
  });
});
