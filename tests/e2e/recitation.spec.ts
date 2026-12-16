import { expect, test } from "@playwright/test";

// Human recitation is capability-gated (CLAUDE.md §3.3): no verified clip → no control at all.
const BUTTON = { name: /Hear the recitation/u };

test("no recitation control when the kural has no verified clip", async ({ page }) => {
  await page.route("**/audio/ta.json", (r) =>
    r.fulfill({
      json: { reader: "Jothi Tharavant", license: "PD", url: "https://archive.org/x", kurals: [] },
    }),
  );
  await page.goto("/kural/1");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", BUTTON)).toHaveCount(0);
});

test("recitation control with credit when the clip is verified and Opus plays", async ({
  page,
  browserName,
}) => {
  await page.route("**/audio/ta.json", (r) =>
    r.fulfill({
      json: { reader: "Jothi Tharavant", license: "PD", url: "https://archive.org/x", kurals: [1] },
    }),
  );
  await page.goto("/kural/1");
  const canPlay = await page.evaluate(
    () => new Audio().canPlayType('audio/ogg; codecs="opus"') !== "",
  );
  test.skip(!canPlay, `${browserName} cannot play Ogg Opus, so the control is rightly absent`);
  await expect(page.getByRole("button", BUTTON)).toBeVisible();
  await expect(page.getByText(/Read by Jothi Tharavant/u)).toBeVisible();
});
