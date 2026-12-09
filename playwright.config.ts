import { defineConfig, devices } from "@playwright/test";

const externalURL = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = externalURL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL, trace: "retain-on-failure" },
  webServer: externalURL ? undefined : {
    command: "pnpm dev --port 3100",
    url: `${baseURL}/api/v1/health`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 },
      launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 },
      launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } } },
    { name: "webkit-mobile", use: { ...devices["iPhone SE"], viewport: { width: 375, height: 844 },
      connectOptions: process.env.PLAYWRIGHT_WEBKIT_WS_ENDPOINT
        ? { wsEndpoint: process.env.PLAYWRIGHT_WEBKIT_WS_ENDPOINT } : undefined } },
  ],
});
