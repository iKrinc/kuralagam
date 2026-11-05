import { expect, test } from "@playwright/test";

test("home shows the brand, the tagline and the kural of the day", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Kuralagam, home" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Thirukkural for everyone");
  await expect(page.getByRole("heading", { name: /Kural of the day/u })).toBeVisible();
});
