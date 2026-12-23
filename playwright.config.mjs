import { defineConfig, devices } from "@playwright/test";

import { checkoutPort } from "./scripts/checkout-port.mjs";

const port = checkoutPort(new URL(".", import.meta.url));
const baseURL = `http://127.0.0.1:${port}`;
/** The stored choice of a visitor who prefers one of the two maps. @param {"flat" | "relief"} view */
const prefers = (view) => ({ cookies: [], origins: [{ origin: baseURL, localStorage: [{ name: "map-view", value: view }] }] });

export default defineConfig({
  testDir: "./tests",
  testMatch: ["**/browser.e2e.mjs", "**/relief.e2e.mjs"],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [["dot"], ["./scripts/scenario-reporter.mjs"]],
  use: {
    baseURL,
    headless: true,
    locale: "ko-KR",
    // Whether a browser has a graphics processor must not decide which map these scenarios run on.
    storageState: prefers("flat"),
  },
  projects: [
    { name: "desktop-chromium", use: { browserName: "chromium", viewport: { width: 1440, height: 900 } } },
    { name: "desktop-firefox", use: { browserName: "firefox", viewport: { width: 1440, height: 900 } } },
    { name: "desktop-webkit", use: { browserName: "webkit", viewport: { width: 1440, height: 900 } } },
    { name: "android-chromium", use: { ...devices["Pixel 7"], browserName: "chromium" } },
    { name: "ios-webkit", use: { ...devices["iPhone 13"], browserName: "webkit" } },
    // Every scenario once more, over the relief map.
    { name: "relief-chromium", testMatch: "**/browser.e2e.mjs", use: { browserName: "chromium", viewport: { width: 1440, height: 900 }, storageState: prefers("relief") } },
  ],
  webServer: {
    command: `python3 -m http.server ${port} --directory dist`,
    url: `${baseURL}/index.html`,
    reuseExistingServer: false,
    timeout: 30_000,
    // One line per request, thousands in all. The release runner cannot drop them once they share a line with a result.
    stderr: "ignore",
  },
});
