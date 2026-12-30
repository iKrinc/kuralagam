import { expect, test, type Page } from "@playwright/test";

// Stubbed requests must reach the page, not be answered by the worker (offline.spec.ts covers it).
test.use({ serviceWorkers: "block" });

/** Behaviour that a review found broken and unit tests cannot see. */
async function tamilAndFrenchVoices(page: Page) {
  await page.addInitScript(() => {
    const voices = ["ta-IN", "fr-FR", "en-US"].map((lang) => ({
      lang,
      name: lang,
      localService: true,
      default: false,
      voiceURI: lang,
    }));
    const spoken: string[] = [];
    (window as unknown as { __spoken: string[] }).__spoken = spoken;
    class U {
      lang = "";
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      constructor(public text: string) {}
    }
    const synth = Object.assign(new EventTarget(), {
      getVoices: () => voices,
      cancel: () => undefined,
      speak: (u: U) => {
        spoken.push(u.lang);
        setTimeout(() => (u.onstart?.(), u.onend?.()), 5);
      },
    });
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: U, configurable: true });
  });
}

test("AI meanings are labelled on home, chapter and study pages", async ({ page }) => {
  for (const [path, count] of [
    ["/", 1],
    ["/chapter/1", 10],
  ] as const) {
    await page.goto(path);
    await expect(page.getByText("Written with AI", { exact: true })).toHaveCount(count);
  }
  await page.goto("/study");
  await page.getByRole("button", { name: "Reveal" }).click();
  await expect(page.getByText("Written with AI", { exact: true })).toHaveCount(1);
});

test("Read all speaks the meaning on screen, not always English", async ({ page }) => {
  await tamilAndFrenchVoices(page);
  await page.goto("/kural/1?lang=fr");
  await page.getByRole("button", { name: "Read all" }).click();
  const spoken = () => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
  await expect.poll(spoken).toContain("fr-FR");
  expect(await spoken()).not.toContain("en-US");
});

test("the poem and chapter title survive printing with a Tamil voice", async ({ page }) => {
  await tamilAndFrenchVoices(page);
  await page.goto("/chapter/1");
  const word = page.locator("button.poem-word").first();
  await expect(word).toBeVisible();
  expect((await word.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.emulateMedia({ media: "print" });
  await expect(word).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("typing in the middle of a search keeps the caret there", async ({ page }) => {
  await page.goto("/search?q=virte");
  const box = page.locator("[data-search-input]");
  await expect(box).toHaveValue("virte");
  await expect(page.getByRole("status").first()).not.toContainText("Preparing");
  await box.focus();
  await box.press("End");
  await box.press("ArrowLeft");
  await box.pressSequentially("u", { delay: 150 });
  await expect(page).toHaveURL(/q=virtue/u);
  await box.pressSequentially("x", { delay: 150 });
  await expect(box).toHaveValue("virtuxe");
});

test("a language opened from a ?lang= link can be removed", async ({ page }) => {
  await page.goto("/kural/1?lang=fr");
  const opener = page.getByRole("button", { name: /Meaning language/u });
  await expect(opener).toContainText("Français");
  await opener.click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("Español").first().click();
  await dialog.getByText("Français").first().click();
  await expect(page).not.toHaveURL(/lang=/u);
  await expect(opener).toContainText("Español");
  await expect(opener).not.toContainText("+");
});

test("a failed load offers a retry that works", async ({ page }) => {
  await page.route("**/data/ta/1.json", (route) => route.abort());
  await page.goto("/study");
  const retry = page.getByRole("button", { name: "Retry" });
  await expect(retry).toBeVisible();
  await page.unroute("**/data/ta/1.json");
  await retry.click();
  await expect(page.getByRole("button", { name: "Reveal" })).toBeVisible();
});

test("study choices show keyboard focus, and dialogs keep the arrow keys", async ({ page }) => {
  await page.goto("/study");
  await page.locator('input[name="mode"]:checked').focus();
  await page.keyboard.press("ArrowRight");
  const label = page.locator("label", { has: page.locator('input[name="mode"]:checked') });
  await expect(label).toHaveCSS("outline-style", "solid");

  await page.goto("/kural/5");
  await page.getByRole("button", { name: "More options" }).click();
  await page.getByRole("dialog").getByRole("button").last().focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(300);
  await expect(page).toHaveURL(/\/kural\/5$/u);
});
