import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3000", browserName: "chromium" },
  webServer: { command: "npm.cmd run dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 60000 },
});
