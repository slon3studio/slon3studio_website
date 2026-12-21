import { defineConfig, devices } from "@playwright/test";

// Development-only test setup for the static slon3studio site.
// Runs against tests/server.mjs, which mimics Cloudflare Pages (clean URLs, 404.html).

const PORT = Number(process.env.PORT || 4173);
const BASE = process.env.BASE_URL || `https://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./specs",
  outputDir: "./test-results",
  timeout: 60_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ["list"],
    ["html", { outputFolder: "reports/html", open: "never" }],
    ["json", { outputFile: "reports/results.json" }],
  ],
  use: {
    baseURL: BASE,
    trace: "off",
    screenshot: "only-on-failure",
    // The site uses Google Fonts; keep tests deterministic in a fixed locale/timezone.
    locale: "en-GB",
    timezoneId: "Europe/Ljubljana",
    // tests/server.mjs uses a local self-signed certificate
    ignoreHTTPSErrors: true,
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `node server.mjs ${PORT}`,
        url: `${BASE}/`,
        reuseExistingServer: true,
        ignoreHTTPSErrors: true,
        timeout: 15_000,
      },
  projects: [
    // Functional tests: desktop engines
    { name: "chromium-desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, testIgnore: /responsive\.spec/ },
    { name: "firefox-desktop", use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } }, testIgnore: /responsive\.spec|links\.spec|seo\.spec|a11y\.spec/ },
    { name: "webkit-desktop", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } }, testIgnore: /responsive\.spec|links\.spec|seo\.spec|a11y\.spec/ },
    // Functional tests: phones (touch, small viewport, hamburger menu)
    { name: "chromium-mobile", use: { ...devices["Pixel 7"] }, testIgnore: /responsive\.spec|links\.spec|seo\.spec/ },
    { name: "webkit-mobile", use: { ...devices["iPhone 13"] }, testIgnore: /responsive\.spec|links\.spec|seo\.spec|a11y\.spec/ },
    // Responsive sweep + screenshots (8 widths). Run on its own: npm run test:visual
    { name: "visual", testMatch: /responsive\.spec/, use: { browserName: "chromium" } },
    { name: "visual-webkit", testMatch: /responsive\.spec/, use: { browserName: "webkit" } },
    { name: "visual-firefox", testMatch: /responsive\.spec/, use: { browserName: "firefox" } },
  ],
});
