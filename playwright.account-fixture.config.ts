import { defineConfig } from "@playwright/test";

// This second server is built with a non-routable test origin and no provider
// credentials. Its Playwright fixture intercepts all requests to that origin.
export default defineConfig({
  testDir: "./tests/account-fixture",
  reporter: "line",
  webServer: {
    command:
      "NITRO_PRESET=node_server npm run build && HOST=127.0.0.1 PORT=4174 node .output/server/index.mjs",
    url: "http://127.0.0.1:4174",
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      VITE_SUPABASE_URL: "https://exact-match-fixture.invalid",
      VITE_SUPABASE_PUBLISHABLE_KEY: "fixture-publishable-key-not-a-secret",
    },
  },
  use: {
    baseURL: "http://127.0.0.1:4174",
  },
  projects: [
    {
      name: "desktop-fixture",
      use: { browserName: "chromium", viewport: { width: 1440, height: 1000 } },
    },
    {
      name: "mobile-fixture",
      use: { browserName: "chromium", viewport: { width: 390, height: 844 } },
    },
  ],
});
