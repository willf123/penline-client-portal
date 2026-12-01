import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests in a real browser against a production build.
 *   npm run build && npm run test:e2e        (starts `next start` on port 3100)
 *   E2E_BASE_URL=https://… npm run test:e2e  (runs against a deployed site)
 * Global setup creates a throwaway client account in the Supabase project from
 * .env.local; global teardown deletes it and everything it created.
 */
const PORT = 3100;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  workers: 1, // the flows share one account and a shared demo
  timeout: 60_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npx next start -p ${PORT}`, url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
