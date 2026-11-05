import { expect, test, type Page } from "@playwright/test";

/**
 * Browser-level audio gating with a stubbed speechSynthesis (CLAUDE.md §12):
 * (a) voice present → controls visible, speak() with lang ta;  (b) no voice → controls absent from the DOM;
 * (c) voice listed but language-unavailable → controls removed + toast;  (d) late voiceschanged → controls appear;
 * (e) no speechSynthesis → no audio UI, no exceptions.
 */
type Mode = "voice" | "none" | "error" | "late" | "undefined";

async function stub(page: Page, mode: Mode) {
  await page.addInitScript((m: Mode) => {
    const w = window as unknown as Record<string, unknown>;
    // speechSynthesis is an accessor on Window.prototype: plain assignment is ignored, so redefine it.
    const define = (name: string, value: unknown) => {
      try {
        delete (Window.prototype as unknown as Record<string, unknown>)[name];
      } catch {
        /* not configurable in this engine */
      }
      Object.defineProperty(window, name, { value, configurable: true, writable: true });
    };
    if (m === "undefined") {
      define("speechSynthesis", undefined);
      define("SpeechSynthesisUtterance", undefined);
      return;
    }
    const target = new EventTarget();
    const tamil = {
      lang: "ta-IN",
      name: "Tamil test",
      localService: true,
      default: false,
      voiceURI: "ta",
    };
    let voices: unknown[] = m === "none" || m === "late" ? [] : [tamil];
    const spoken: { text: string; lang: string }[] = [];
    w.__spoken = spoken;
    class U {
      lang = "";
      voice = null;
      rate = 1;
      pitch = 1;
      onstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onboundary = null;
      constructor(public text: string) {}
    }
    define("SpeechSynthesisUtterance", U);
    define("speechSynthesis", {
      getVoices: () => voices,
      speak: (u: U) => {
        spoken.push({ text: u.text, lang: u.lang });
        setTimeout(
          () =>
            m === "error"
              ? u.onerror?.({ error: "language-unavailable" })
              : (u.onstart?.(), u.onend?.()),
          20,
        );
      },
      cancel: () => undefined,
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
    });
    if (m === "late") {
      setTimeout(() => {
        voices = [tamil];
        target.dispatchEvent(new Event("voiceschanged"));
      }, 300);
    }
  }, mode);
}

const playButton = (page: Page) => page.getByRole("button", { name: "Play kural" });

test("(a) voice present: controls render and speak Tamil", async ({ page }) => {
  await stub(page, "voice");
  await page.goto("/kural/1");
  await expect(playButton(page)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Hear “அகர”$/u })).toBeVisible();
  await playButton(page).click();
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __spoken: { lang: string }[] }).__spoken.length),
    )
    .toBeGreaterThan(0);
  const spoken = await page.evaluate(
    () => (window as unknown as { __spoken: { text: string; lang: string }[] }).__spoken,
  );
  expect(spoken[0]).toEqual({ text: "அகர முதல எழுத்தெல்லாம் ஆதி", lang: "ta-IN" });
  await page.screenshot({ path: "test-results/audio-a-available.png" });
});

test("(b) no Tamil voice: audio controls are absent from the DOM", async ({ page }) => {
  await stub(page, "none");
  await page.goto("/kural/1");
  await page.waitForTimeout(3000);
  await expect(page.locator("[data-audio]")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Hear/u })).toHaveCount(0);
  await page.screenshot({ path: "test-results/audio-b-no-voice.png" });
});

test("(c) voice listed but fails: controls removed and a toast shown", async ({ page }) => {
  await stub(page, "error");
  await page.goto("/kural/1");
  await playButton(page).click();
  await expect(page.getByText("Audio isn't available for தமிழ் on this device")).toBeVisible();
  await expect(playButton(page)).toHaveCount(0);
  await page.screenshot({ path: "test-results/audio-c-failed.png" });
});

test("(d) late voiceschanged: controls appear without reload", async ({ page }) => {
  await stub(page, "late");
  await page.goto("/kural/1");
  await expect(playButton(page)).toBeVisible();
  await page.screenshot({ path: "test-results/audio-d-late.png" });
});

test("(e) speechSynthesis undefined: no audio UI and no page errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await stub(page, "undefined");
  await page.goto("/kural/1");
  await page.waitForTimeout(1000);
  await expect(page.locator("[data-audio]")).toHaveCount(0);
  expect(errors).toEqual([]);
  await page.screenshot({ path: "test-results/audio-e-unsupported.png" });
});
