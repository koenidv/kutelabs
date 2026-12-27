import { beforeEach, describe, expect, mock, test } from "bun:test"
import { createHmac } from "node:crypto"

const mockEnv: Record<string, any> = {}
mock.module("../../../../src/env", () => ({ env: mockEnv }))
const ensureUser = mock(async (_id: string) => {})
const deleteUser = mock(async (_id: string) => {})
mock.module("../../../../src/db/userRepo", () => ({ ensureUser, deleteUser }))

const { default: app } = await import("../../../../src/routes/webhook")

const key = Buffer.from("webhook test key")
const secret = `whsec_${key.toString("base64")}`

function signedRequest(body: string, opts: { ts?: number; secretKey?: Buffer } = {}) {
  const ts = String(opts.ts ?? Math.floor(Date.now() / 1000))
  const sig = createHmac("sha256", new Uint8Array(opts.secretKey ?? key))
    .update(`msg_1.${ts}.${body}`)
    .digest("base64")
  return new Request("http://localhost/clerk", {
    method: "POST",
    body,
    headers: { "svix-id": "msg_1", "svix-timestamp": ts, "svix-signature": `v1,${sig}` },
  })
}

const deleteEvent = JSON.stringify({
  object: "event",
  type: "user.deleted",
  data: { id: "user_1" },
})
const createEvent = JSON.stringify({
  object: "event",
  type: "user.created",
  data: { id: "user_2" },
})

describe("route:webhook POST /clerk", () => {
  beforeEach(() => {
    mockEnv["CLERK_WEBHOOK_SECRET"] = secret
    ensureUser.mockClear()
    deleteUser.mockClear()
  })

  test("fails closed without a configured secret", async () => {
    delete mockEnv["CLERK_WEBHOOK_SECRET"]
    const res = await app.request(signedRequest(deleteEvent))
    expect(res.status).toBe(503)
    expect(deleteUser).not.toHaveBeenCalled()
  })

  test("rejects unsigned requests", async () => {
    const res = await app.request("/clerk", { method: "POST", body: deleteEvent })
    expect(res.status).toBe(401)
    expect(deleteUser).not.toHaveBeenCalled()
  })

  test("rejects a wrong signature", async () => {
    const res = await app.request(signedRequest(deleteEvent, { secretKey: Buffer.from("nope") }))
    expect(res.status).toBe(401)
    expect(deleteUser).not.toHaveBeenCalled()
  })

  test("rejects replayed old requests", async () => {
    const old = Math.floor(Date.now() / 1000) - 3600
    const res = await app.request(signedRequest(deleteEvent, { ts: old }))
    expect(res.status).toBe(401)
    expect(deleteUser).not.toHaveBeenCalled()
  })

  test("deletes the user on user.deleted", async () => {
    const res = await app.request(signedRequest(deleteEvent))
    expect(res.status).toBe(200)
    expect(deleteUser).toHaveBeenCalledWith("user_1")
  })

  test("creates the user on user.created", async () => {
    const res = await app.request(signedRequest(createEvent))
    expect(res.status).toBe(200)
    expect(ensureUser).toHaveBeenCalledWith("user_2")
  })

  test("acknowledges unrelated signed events", async () => {
    const res = await app.request(
      signedRequest(JSON.stringify({ object: "event", type: "session.created" }))
    )
    expect(res.status).toBe(200)
    expect(deleteUser).not.toHaveBeenCalled()
  })

  test("rejects signed but invalid payloads", async () => {
    expect((await app.request(signedRequest("not json"))).status).toBe(400)
    expect(
      (await app.request(signedRequest(JSON.stringify({ type: "user.deleted" })))).status
    ).toBe(400)
    const noId = JSON.stringify({ object: "event", type: "user.deleted", data: {} })
    expect((await app.request(signedRequest(noId))).status).toBe(400)
    expect(deleteUser).not.toHaveBeenCalled()
  })
})
