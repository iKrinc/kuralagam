import { expect, test, type Page } from "@playwright/test";

// Phase B part 2 in the browser: the Kural-of-the-day ritual, Echo with a (stubbed) Tamil voice,
// First letters, and library export/import. Progress is seeded through localStorage.

const game = (leaves: Record<string, unknown> = {}, ink = 0) => ({
  v: 1,
  leaves,
  ink,
  lamp: { lastDay: 0, streak: 0, restWeek: -1 },
  flowers: [],
  achievements: {},
  stats: { lessons: 0, perfectEcho: 0, languagesRead: [], lateLessons: 0 },
});

async function seed(page: Page, state: unknown) {
  await page.addInitScript((s: string) => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("kuralagam:game", s);
      sessionStorage.setItem("seeded", "1");
    }
  }, JSON.stringify(state));
}

async function tamilVoice(page: Page) {
  await page.addInitScript(() => {
    const define = (name: string, value: unknown) => {
      try {
        delete (Window.prototype as unknown as Record<string, unknown>)[name];
      } catch {
        /* not configurable */
      }
      Object.defineProperty(window, name, { value, configurable: true, writable: true });
    };
    const spoken: string[] = [];
    (window as unknown as { __spoken: string[] }).__spoken = spoken;
    class U {
      lang = "";
      voice = null;
      rate = 1;
      pitch = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror = null;
      onboundary = null;
      constructor(public text: string) {}
    }
    const voice = {
      lang: "ta-IN",
      name: "Tamil test",
      localService: true,
      default: false,
      voiceURI: "ta",
    };
    define("SpeechSynthesisUtterance", U);
    define("speechSynthesis", {
      getVoices: () => [voice],
      speak: (u: U) => {
        spoken.push(`${u.lang}:${u.text}`);
        setTimeout(() => (u.onstart?.(), u.onend?.()), 10);
      },
      cancel: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    });
  });
}

/** Tap the word each blank slot on the leaf is waiting for, until none are left. */
async function solveInOrder(page: Page) {
  for (let i = 0; i < 12; i++) {
    const slot = page.locator(".olai .word-slot").first();
    if ((await slot.count()) === 0) return;
    // Whole words only: one word of a couplet can be part of another.
    const word = ((await slot.textContent()) ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    await page
      .locator(`button[lang="ta"]:not([data-used="true"])`, { hasText: new RegExp(`^${word}$`) })
      .first()
      .click();
  }
}

test("the Kural-of-the-day ritual: open, then etch, then a once-a-day bonus", async ({ page }) => {
  await page.goto("/play/lesson?daily=1");
  await expect(page.getByRole("heading", { name: "Kural of the day" })).toBeVisible();
  await page.getByRole("button", { name: "Now etch it" }).click();
  await solveInOrder(page);
  await page.getByRole("button", { name: "Next leaf" }).click();
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page.getByText("Ritual bonus +20 ink")).toBeVisible();
  await page.goto("/play");
  await expect(page.getByText("Done today. A new leaf tomorrow.")).toBeVisible();
});

test("Echo speaks each word in Tamil and moves on as you tap it", async ({ page }) => {
  await tamilVoice(page);
  // Kural 2 is etched and due, so it comes first, and its rotation lands on Echo.
  await seed(page, game({ "2": { tier: 2, step: 0, due: 0, last: 0 } }));
  await page.goto("/play/lesson?bundle=1");
  await expect(page.getByText("Echo the leaf")).toBeVisible();
  await page.getByRole("button", { name: "Listen" }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken))
    .toEqual(["ta-IN:கற்றதனால்"]);
  await page.locator('button[lang="ta"]', { hasText: "கற்றதனால்" }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken.length))
    .toBe(2);
  await solveInOrder(page);
  await expect(page.getByRole("button", { name: "Next leaf" })).toBeVisible();
});

test("First letters shows only first letters, reveals words, and asks honestly", async ({
  page,
}) => {
  // Kural 2 is mended and due; with no Tamil voice its rotation (mend, catch, first) lands on first.
  await seed(page, game({ "2": { tier: 3, step: 1, due: 0, last: 0 } }));
  await page.goto("/play/lesson?bundle=1");
  await expect(page.getByText("Leaf 1 of 3 · First letters")).toBeVisible();
  const reveal = page.getByRole("button", { name: /reveal word/ });
  const count = await reveal.count();
  expect(count).toBeGreaterThan(5);
  for (let i = 0; i < count; i++) await reveal.first().click();
  await page.getByRole("button", { name: "I knew it" }).click();
  await expect(page.getByRole("button", { name: "Next leaf" })).toBeVisible();
});

test("the library saves to a file and loads back after asking", async ({ page }) => {
  await seed(page, game({}, 77));
  await page.goto("/play");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Save library to a file" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^kuralagam-library-\d{4}-\d{2}-\d{2}\.json$/u);

  const input = page.locator('input[type="file"]');
  await input.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByText("That file isn't a Kuralagam library.")).toBeVisible();

  const library = { kind: "kuralagam-library", exported: "2026-12-16", game: game({}, 500) };
  await input.setInputFiles({
    name: "lib.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(library)),
  });
  await expect(page.getByText("(77 ink) with the one in the file (500 ink)")).toBeVisible();
  await page.getByRole("button", { name: "Replace" }).click();
  await expect(page.getByText("Library loaded.")).toBeVisible();
  await expect(page.getByText("500 ink").first()).toBeVisible();
});
