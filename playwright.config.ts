import { defineConfig, devices } from "@playwright/test";

// E2E_PORT lets a second checkout run its own build instead of reusing this one's server.
const PORT = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  expect: { timeout: 10_000 },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        // Linux runners have no Speech Dispatcher, and Firefox says so in a bar that pushes the page
        // down: anything at the bottom edge leaves the window and clicks on it are lost.
        launchOptions: {
          firefoxUserPrefs: { "media.webspeech.synth.dont_notify_on_error": true },
        },
      },
    },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `node scripts/serve-static.mjs out ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
