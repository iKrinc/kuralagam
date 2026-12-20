import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Script } from "node:vm";
import { describe, expect, it } from "vitest";
import { renderServiceWorker } from "../../scripts/postbuild";

const template = readFileSync(join(process.cwd(), "scripts", "sw.template.js"), "utf8");

describe("renderServiceWorker", () => {
  it("fills both placeholders in the code, not in comments", () => {
    const sw = renderServiceWorker(template, "abc123", ["/", "/offline"]);
    expect(sw).not.toContain("__VERSION__");
    expect(sw).not.toContain("__PRECACHE__");
    expect(sw).toContain('const VERSION = "abc123";');
    expect(sw).toContain('const PRECACHE = ["/","/offline"];');
  });

  it("produces a script that compiles", () => {
    const sw = renderServiceWorker(template, "abc123", ["/"]);
    expect(() => new Script(sw)).not.toThrow();
  });

  it("refuses a template whose placeholders are missing or repeated", () => {
    expect(() => renderServiceWorker("const VERSION = 1;", "v", [])).toThrow();
    expect(() =>
      renderServiceWorker('"__VERSION__" "__VERSION__" __PRECACHE__', "v", []),
    ).toThrow();
  });
});
