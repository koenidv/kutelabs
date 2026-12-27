import { defineConfig, devices } from "@playwright/test"

const port = Number(process.env["E2E_PORT"] ?? 4331)
// use an installed browser with e.g. E2E_CHANNEL=chrome
const channel = process.env["E2E_CHANNEL"]

/**
 * Runs against the production build: `bun run build` first, then `bun run test:e2e`.
 * Lessons in Kotlin are only finished with E2E_API=1. The API has to allow the origin, e.g. with E2E_PORT=4321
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
  use: { baseURL: `http://localhost:${port}`, channel, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel }, testIgnore: "phone.e2e.ts" },
    { name: "phone", use: { ...devices["Pixel 7"], channel }, testMatch: "phone.e2e.ts" },
  ],
  webServer: {
    command: "bun e2e/serve.ts",
    port,
    reuseExistingServer: false,
    env: { E2E_PORT: String(port) },
  },
})
