import { readFileSync } from "node:fs";
import { join } from "node:path";

// WCAG 2.2 contrast for every text token on every surface it is used on, in every theme.
const css = readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8");

function themeTokens(selector: string): Record<string, string> {
  const block = css.split(selector)[1]?.split("}")[0] ?? "";
  return Object.fromEntries(
    [...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1]!, m[2]!]),
  );
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const SURFACES = ["bg", "surface", "sky", "periwinkle", "lavender", "blush", "leaf"] as const;
const themes = {
  light: '[data-theme="light"]',
  sepia: '[data-theme="sepia"]',
  dusk: '[data-theme="dusk"]',
};

describe.each(Object.entries(themes))("%s theme", (_name, selector) => {
  const t = themeTokens(selector);

  it.each(SURFACES)("ink and muted text meet 4.5:1 on %s", (surface) => {
    expect(contrast(t.ink!, t[surface]!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t["ink-muted"]!, t[surface]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["bg", "surface", "leaf"] as const)("ring/link colour meets 4.5:1 on %s", (surface) => {
    expect(contrast(t.ring!, t[surface]!)).toBeGreaterThanOrEqual(4.5);
  });
});
