import { beforeEach, describe, expect, mock, test } from "bun:test"

let userId: string | null = "user_1"
mock.module("@hono/clerk-auth", () => ({ getAuth: () => ({ userId }) }))

const repo = {
  markCompleted: mock(async (_u: string, _ids: string[]) => {}),
  listCompleted: mock(async (_u: string) => ["a", "b"]),
  isCompleted: mock(async (_u: string, _id: string) => true),
  setNickname: mock(async (_u: string, _n: string) => {}),
  getNickname: mock(async (_u: string) => "Ada" as string | null),
  ensureUser: mock(async () => {}),
  deleteUser: mock(async () => {}),
}
mock.module("../../../../src/db/userRepo", () => repo)

const { default: app } = await import("../../../../src/routes/user")

const post = (path: string, body: unknown) =>
  app.request(path, {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
  })

describe("route:user", () => {
  beforeEach(() => {
    userId = "user_1"
    for (const m of Object.values(repo)) m.mockClear()
  })

  test("requires auth everywhere", async () => {
    userId = null
    expect((await post("/challenge/completed", { challengeId: "a" })).status).toBe(401)
    expect((await post("/challenge/completed/bulk", { challengeIds: [] })).status).toBe(401)
    expect((await post("/name", { name: "x" })).status).toBe(401)
    expect((await app.request("/challenge/completed")).status).toBe(401)
    expect((await app.request("/challenge/completed/a")).status).toBe(401)
    expect((await app.request("/name")).status).toBe(401)
  })

  test("complete a challenge returns completedIds", async () => {
    const res = await post("/challenge/completed", { challengeId: "a" })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ completedIds: ["a", "b"] })
    expect(repo.markCompleted).toHaveBeenCalledWith("user_1", ["a"])
  })

  test("complete a challenge validates input", async () => {
    expect((await post("/challenge/completed", {})).status).toBe(400)
    expect((await post("/challenge/completed", { challengeId: 4 })).status).toBe(400)
    expect((await post("/challenge/completed", "{broken")).status).toBe(400)
    expect(repo.markCompleted).not.toHaveBeenCalled()
  })

  test("bulk accepts an empty list", async () => {
    const res = await post("/challenge/completed/bulk", { challengeIds: [] })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ completedIds: ["a", "b"] })
    expect(repo.markCompleted).toHaveBeenCalledWith("user_1", [])
  })

  test("bulk validates input", async () => {
    expect((await post("/challenge/completed/bulk", {})).status).toBe(400)
    expect((await post("/challenge/completed/bulk", { challengeIds: "a" })).status).toBe(400)
    expect((await post("/challenge/completed/bulk", { challengeIds: ["a", 1] })).status).toBe(400)
    expect((await post("/challenge/completed/bulk", "")).status).toBe(400)
    expect(repo.markCompleted).not.toHaveBeenCalled()
  })

  test("bulk marks deduplicated ids", async () => {
    await post("/challenge/completed/bulk", { challengeIds: ["x", "x", "y"] })
    expect(repo.markCompleted).toHaveBeenCalledWith("user_1", ["x", "y"])
  })

  test("get completed", async () => {
    expect(await (await app.request("/challenge/completed")).json()).toEqual({
      completedIds: ["a", "b"],
    })
    expect(await (await app.request("/challenge/completed/intro/1")).json()).toEqual({
      completed: true,
    })
    expect(repo.isCompleted).toHaveBeenCalledWith("user_1", "intro/1")
  })

  test("POST /name responds and stores the trimmed name", async () => {
    const res = await post("/name", { name: " Ada " })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ nickname: "Ada" })
    expect(repo.setNickname).toHaveBeenCalledWith("user_1", "Ada")
  })

  test("POST /name validates input", async () => {
    expect((await post("/name", {})).status).toBe(400)
    expect((await post("/name", { name: "x".repeat(60) })).status).toBe(400)
    expect((await post("/name", "nope")).status).toBe(400)
    expect(repo.setNickname).not.toHaveBeenCalled()
  })

  test("GET /name", async () => {
    expect(await (await app.request("/name")).json()).toEqual({ nickname: "Ada" })
    repo.getNickname.mockImplementationOnce(async () => null)
    expect(await (await app.request("/name")).json()).toEqual({ nickname: null })
  })
})
