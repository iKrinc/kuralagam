import { expect, test, type Page } from "@playwright/test";

test.skip(
  ({ browserName }) => browserName === "webkit",
  "WebKit in Playwright does not run service workers",
);

const ready = (page: Page) =>
  page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r));
  });
const stored = (page: Page, path: string) =>
  page.evaluate(async (p) => !!(await caches.match(p)), path);

test("a visited kural works offline", async ({ page, context }) => {
  await page.goto("/");
  await ready(page);
  await page.goto("/kural/1");
  await expect.poll(() => stored(page, "/kural/1")).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("1");
});

test("a kural reached through a link works offline", async ({ page, context }) => {
  await page.goto("/kural/1");
  await ready(page);
  await page.locator('a[rel="next"]').click();
  await expect(page).toHaveURL(/\/kural\/2$/u);
  await expect.poll(() => stored(page, "/kural/2")).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kural 2");
});

test("the kill switch removes the worker and its caches, and it stays removed", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await ready(page);
  await context.route("**/sw-kill.json", (route) => route.fulfill({ json: { kill: true } }));
  const left = () =>
    page.evaluate(async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      const keys = await caches.keys();
      return regs.length + keys.filter((k) => k.startsWith("kuralagam-")).length;
    });
  for (let visit = 0; visit < 2; visit++) {
    await page.goto("/about");
    await expect.poll(left).toBe(0);
  }
});

test("a language counts as downloaded only when the whole pack is stored", async ({ page }) => {
  await page.goto("/kural/1330?lang=fr");
  await ready(page);
  await page.evaluate(async () => {
    const cache = await caches.open("kuralagam-data-v1");
    await cache.put("/data/meaning/fr/133.json", new Response("[]"));
  });
  await page.goto("/more");
  const row = page.getByRole("listitem").filter({ hasText: "Français" });
  await expect(row.getByRole("button")).toBeVisible();
});
