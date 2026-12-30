import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Right-to-left, East Asian and Cyrillic meanings (CLAUDE.md §7, §12): the meaning carries its own
 * lang and dir, the poem and the page stay as they are, nothing overflows, and a language the
 * device cannot speak gets no audio button even though Tamil has one.
 */
const CASES = [
  { lang: "ur", dir: "rtl", script: /\p{Script=Arabic}/u },
  { lang: "ja", dir: "ltr", script: /[\p{Script=Hiragana}\p{Script=Han}]/u },
  { lang: "ru", dir: "ltr", script: /\p{Script=Cyrillic}/u },
];

for (const { lang, dir, script } of CASES) {
  for (const width of [320, 1280]) {
    test(`${lang} meaning at ${width}px: direction, layout, a11y and no unusable audio`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.addInitScript(() => {
        const voice = { lang: "ta-IN", name: "Tamil", localService: true, voiceURI: "ta" };
        const target = new EventTarget();
        const value = {
          getVoices: () => [voice],
          speak: () => undefined,
          cancel: () => undefined,
          addEventListener: target.addEventListener.bind(target),
          removeEventListener: target.removeEventListener.bind(target),
        };
        try {
          delete (Window.prototype as unknown as Record<string, unknown>).speechSynthesis;
        } catch {
          /* not configurable in this engine */
        }
        Object.defineProperty(window, "speechSynthesis", { value, configurable: true });
        // WebKit on Windows has no speech at all, so the utterance class needs a stand-in too.
        Object.defineProperty(window, "SpeechSynthesisUtterance", {
          value: class {},
          configurable: true,
        });
      });
      await page.goto(`/kural/1?lang=${lang}`);

      const meaning = page.locator(`p[lang="${lang}"]`).filter({ hasText: script }).first();
      await expect(meaning).toBeVisible();
      await expect(meaning).toHaveAttribute("dir", dir);
      await expect(page.locator("html")).not.toHaveAttribute("dir", "rtl");
      const poem = page.locator('[lang="ta"]').filter({ hasText: "அகர" }).first();
      expect(await poem.evaluate((el) => getComputedStyle(el).direction)).toBe("ltr");

      await expect(page.getByRole("button", { name: "Play kural" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Listen to the meaning" })).toHaveCount(0);

      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      ).toBe(true);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations
          .filter((v) => ["serious", "critical"].includes(v.impact ?? ""))
          .map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(" ")}`),
      ).toEqual([]);
    });
  }
}

test("the language button is named by the text it shows, with one language or several", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("kuralagam:prefs", JSON.stringify({ langs: ["ja", "ur"] })),
  );
  await page.goto("/kural/1");
  await expect(
    page.getByRole("button", { name: "Meaning language: 日本語 +1 (Japanese, Urdu)" }),
  ).toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withRules(["label-content-name-mismatch"])
    .analyze();
  expect(violations).toEqual([]);
});
