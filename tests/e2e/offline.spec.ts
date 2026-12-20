import { expect, test } from "@playwright/test";

test("the service worker installs and serves a visited kural offline", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit in Playwright does not run service workers");
  await page.goto("/");
  const state = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    return (reg.active ?? reg.waiting ?? reg.installing)?.state ?? "none";
  });
  expect(["activating", "activated"]).toContain(state);
  await page.reload();
  await page.goto("/kural/1");
  await expect(page.locator('[lang="ta"]').first()).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('[lang="ta"]').first()).toBeVisible();
  await context.setOffline(false);
});
