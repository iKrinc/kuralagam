import { chromium } from "@playwright/test";
const b = await chromium.launch();
const shots = [
  ["home-mobile", "/", { width: 390, height: 844 }],
  ["kural-desktop", "/kural/1", { width: 1440, height: 900 }],
  ["browse-mobile", "/browse", { width: 390, height: 844 }],
  ["kural-sepia-mobile", "/kural/391", { width: 390, height: 844 }, "sepia"],
  ["chapter-dusk-desktop", "/chapter/111", { width: 1280, height: 800 }, "dusk"],
];
for (const [name, path, viewport, theme] of shots) {
  const ctx = await b.newContext({ viewport, deviceScaleFactor: 1 });
  if (theme)
    await ctx.addInitScript(
      (t) => localStorage.setItem("kuralagam:prefs", JSON.stringify({ theme: t })),
      theme,
    );
  const p = await ctx.newPage();
  await p.goto(`http://localhost:4173${path}`);
  await p.waitForLoadState("networkidle");
  await p.screenshot({ path: `docs/screenshots/${name}.png` });
  await ctx.close();
}
await b.close();
console.log("done");
