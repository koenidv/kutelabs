import { beforeEach, describe, expect, mock, test } from "bun:test"
import type { Context, Next } from "hono"

let userId: string | null = "user_1"
mock.module("../../../../src/auth", () => ({
  requireUser: async (c: Context, next: Next) => {
    if (!userId) return c.json({ error: "Unauthorized" }, 401)
    c.set("userId", userId)
    await next()
  },
}))

const repo = {
  markCompleted: mock(async (_u: string, _ids: string[]) => {}),
  listCompleted: mock(async (_u: string) => ["a", "b"]),
}
mock.module("../../../../src/db/userRepo", () => repo)

const { default: app } = await import("../../../../src/routes/user")

const post = (body: unknown) =>
  app.request("/progress", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  })

describe("route:user", () => {
  beforeEach(() => {
    userId = "user_1"
    for (const m of Object.values(repo)) m.mockClear()
  })

  test("requires an account", async () => {
    userId = null
    expect((await post({ completed: [] })).status).toBe(401)
    expect(repo.markCompleted).not.toHaveBeenCalled()
  })

  test("saves without duplicates and returns everything", async () => {
    const res = await post({ completed: ["x", "x", "y"] })
    expect(await res.json()).toEqual({ completed: ["a", "b"] })
    expect(repo.markCompleted).toHaveBeenCalledWith("user_1", ["x", "y"])
  })

  test("validates input", async () => {
    for (const bad of [{}, { completed: "a" }, { completed: [4] }, "{broken"])
      expect((await post(bad)).status).toBe(400)
    expect(repo.markCompleted).not.toHaveBeenCalled()
  })
})
