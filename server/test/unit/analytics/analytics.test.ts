import { describe, expect, mock, test } from "bun:test"

mock.module("../../../src/env", () => ({ env: {} }))
const { createAnalytics } = await import("../../../src/analytics/PostHogClient")

describe("analytics", () => {
  test("without api key it is a no-op instead of throwing", () => {
    const analytics = createAnalytics(undefined, "https://example.invalid")
    expect(() => analytics.capture({ distinctId: "x", event: "e" })).not.toThrow()
    expect(() => createAnalytics("", "https://example.invalid")).not.toThrow()
  })
})
