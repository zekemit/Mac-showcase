import { defineConfig, devices } from "@playwright/test";

// Runs against `wrangler dev`, which serves ./out through the real Workers Static Assets layer,
// so _headers (CSP with script hashes) is enforced exactly as in production.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: "http://127.0.0.1:8787", trace: "off" },
  webServer: {
    command: "npx wrangler dev --port 8787 --ip 127.0.0.1",
    url: "http://127.0.0.1:8787/",
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } } },
    { name: "mobile", use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
});
