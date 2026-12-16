import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/browse",
  "/chapter/1",
  "/kural/1",
  "/kural/1330",
  "/search?q=அறம்",
  "/favourites",
  "/study",
  "/play",
  "/play/lesson?bundle=1",
  "/quiz",
  "/about",
  "/privacy",
  "/more",
  "/offline",
  "/kural/9999",
];
const VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];

for (const vp of VIEWPORTS) {
  test.describe(`${vp.width}×${vp.height}`, () => {
    test.use({ viewport: vp });
    for (const path of PAGES) {
      test(`${path}: no serious a11y violations, no horizontal scroll, no foreign requests`, async ({
        page,
        baseURL,
      }) => {
        const foreign: string[] = [];
        const cspErrors: string[] = [];
        page.on(
          "console",
          (m) =>
            /Content Security Policy|Refused to (execute|load)/iu.test(m.text()) &&
            cspErrors.push(m.text()),
        );
        page.on("request", (r) => {
          const url = new URL(r.url());
          if (!["data:", "blob:"].includes(url.protocol) && url.origin !== new URL(baseURL!).origin)
            foreign.push(r.url());
        });
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        const serious = results.violations.filter((v) =>
          ["serious", "critical"].includes(v.impact ?? ""),
        );
        expect(
          serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`),
        ).toEqual([]);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
        ).toBe(true);
        expect(foreign).toEqual([]);
        expect(cspErrors).toEqual([]);
      });
    }
  });
}

test("kural page pre-renders Tamil, transliteration and English meaning without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/kural/1");
  await expect(page.locator('[lang="ta"]').filter({ hasText: "அகர முதல" }).first()).toBeVisible();
  await expect(page.getByText("Akara Mudhala")).toBeVisible();
  await expect(page.getByText("Primal Being")).toBeVisible();
  await context.close();
});

test("Pope's 1886 verse is in the static page, in his lines, labelled as a human translation", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/kural/11");
  const verse = page.getByRole("region", { name: /G\. U\. Pope, 1886/u });
  const quote = verse.locator('blockquote[lang="en"]');
  await expect(quote.locator("span")).toHaveText([
    "The world its course maintains through life that rain unfailing gives;",
    "Thus rain is known the true ambrosial food of all that lives.",
  ]);
  await expect(verse.getByText("Public domain")).toBeVisible();
  await expect(verse.getByText("Written with AI")).toHaveCount(0);
  await context.close();
});

test("arrow keys move between kurals", async ({ page }) => {
  await page.goto("/kural/5");
  await page.locator("body").press("ArrowRight");
  await expect(page).toHaveURL(/\/kural\/6$/u);
  await page.locator("body").press("ArrowLeft");
  await expect(page).toHaveURL(/\/kural\/5$/u);
});

test("search finds a kural by Tamil word and by number", async ({ page }) => {
  await page.goto("/search");
  await page.waitForLoadState("networkidle"); // hydrated, index fetched
  await page.getByRole("searchbox").fill("அகர");
  await expect(page.getByRole("link", { name: /Kural 1\b/u }).first()).toBeVisible();
  await page.getByRole("searchbox").fill("42");
  await expect(page.getByRole("link", { name: "Go to kural 42" })).toBeVisible();
});

test("favourites persist and corrupt storage is ignored", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("kuralagam:favourites", "{not json"));
  await page.goto("/kural/7");
  await page.waitForLoadState("networkidle");
  const save = page.getByRole("button", { name: /favourites/u });
  // A click before hydration does nothing; retry until the toggle reports it is pressed.
  await expect(async () => {
    if ((await save.getAttribute("aria-pressed")) !== "true") await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass();
  await page.goto("/favourites");
  await expect(page.getByText("Kural 7")).toBeVisible();
});

test("invalid ?lang= is ignored", async ({ page }) => {
  await page.goto("/kural/1?lang=<script>");
  await expect(page.getByText("Primal Being")).toBeVisible();
});
