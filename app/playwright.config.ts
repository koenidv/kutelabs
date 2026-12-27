import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { defineConfig, devices } from "@playwright/test"

/** Both are separate from the servers used for development, and built into the app by `test:e2e` */
const app = "http://localhost:4331"
const api = "http://localhost:3331"
// use an installed browser with e.g. E2E_CHANNEL=chrome
const channel = process.env["E2E_CHANNEL"]

/**
 * Runs against a production build and a real API with an empty database.
 * Lessons in Kotlin are only finished with E2E_KOTLIN=1, as they need the public Kotlin Playground.
 */
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env["CI"],
  retries: process.env["CI"] ? 1 : 0,
  reporter: "list",
  timeout: 45_000,
  outputDir: "node_modules/.cache/e2e",
  use: { baseURL: app, channel, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel }, testIgnore: "phone.e2e.ts" },
    { name: "phone", use: { ...devices["Pixel 7"], channel }, testMatch: "phone.e2e.ts" },
  ],
  webServer: [
    { command: "bun e2e/serve.ts", url: app, reuseExistingServer: false },
    {
      command: "bun e2e/api.ts",
      url: api,
      reuseExistingServer: false,
      env: {
        PORT: "3331",
        ENV: "development",
        API_ORIGIN: api,
        APP_ORIGIN: app,
        DB_EMBEDDED: "true",
        GOOGLE_CLIENT_ID: "e2e",
        GOOGLE_CLIENT_SECRET: "e2e",
        DATA_DIR: mkdtempSync(join(tmpdir(), "kutelabs-e2e-")),
        TRANSPILATION_BACKEND: "PLAYGROUND",
        TRANSPILE_REQUIRE_AUTH: "true",
        POSTHOG_API_KEY: "",
        SENTRY_DSN: "",
      },
    },
  ],
})
