import { defineConfig, devices } from "@playwright/test";

const externalURL = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = externalURL ?? "http://localhost:3100";
const webkitConnect = process.env.PLAYWRIGHT_WEBKIT_WS_ENDPOINT
  ? { wsEndpoint: process.env.PLAYWRIGHT_WEBKIT_WS_ENDPOINT } : undefined;

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL, trace: "retain-on-failure" },
  webServer: externalURL ? undefined : {
    command: "pnpm dev --port 3100",
    url: `${baseURL}/api/v1/health`,
    env: { NEXT_PUBLIC_SUPPORT_TIP_ENABLED: "true" },
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 844 },
      launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 },
      launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } } },
    { name: "webkit-mobile", use: { ...devices["iPhone SE"], viewport: { width: 375, height: 844 },
      connectOptions: webkitConnect } },
    { name: "webkit-desktop", use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 },
      connectOptions: webkitConnect } },
  ],
});
