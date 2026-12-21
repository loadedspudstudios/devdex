import { defineConfig, devices } from "@playwright/test";

// Local runs read Supabase keys from .env.local; CI sets them in the environment.
try {
  process.loadEnvFile(".env.local");
} catch {
  /* no .env.local */
}

const PORT = Number(process.env.PORT ?? 3000);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Use an installed Chrome when PLAYWRIGHT_CHANNEL=chrome (no browser download needed).
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Dev server in CI too: the localhost webhook receiver only works outside production mode
      // (assertSafeOutboundUrl ignores DEVDEX_ALLOW_LOCAL_WEBHOOKS when NODE_ENV=production).
      command: "npm run dev",
      url: `http://localhost:${PORT}/api/v1/health`,
      reuseExistingServer: true,
      timeout: 180_000,
      env: { DEVDEX_ALLOW_LOCAL_WEBHOOKS: "1", INNGEST_DEV: "1" },
    },
    {
      command: `npx --yes inngest-cli@latest dev --no-discovery -u http://localhost:${PORT}/api/inngest`,
      url: "http://localhost:8288",
      reuseExistingServer: true,
      timeout: 180_000,
      env: { DO_NOT_TRACK: "1" },
    },
  ],
});
