import { defineConfig, devices } from "@playwright/test";

import { checkoutPort } from "./scripts/checkout-port.mjs";

const port = checkoutPort(new URL(".", import.meta.url));

export default defineConfig({
  testDir: "./tests",
  testMatch: ["**/browser.e2e.mjs", "**/relief.e2e.mjs"],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    headless: true,
    locale: "ko-KR",
  },
  projects: [
    { name: "desktop-chromium", use: { browserName: "chromium", viewport: { width: 1440, height: 900 } } },
    { name: "desktop-firefox", use: { browserName: "firefox", viewport: { width: 1440, height: 900 } } },
    { name: "desktop-webkit", use: { browserName: "webkit", viewport: { width: 1440, height: 900 } } },
    { name: "android-chromium", use: { ...devices["Pixel 7"], browserName: "chromium" } },
    { name: "ios-webkit", use: { ...devices["iPhone 13"], browserName: "webkit" } },
  ],
  webServer: {
    command: `python3 -m http.server ${port} --directory dist`,
    url: `http://127.0.0.1:${port}/index.html`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
