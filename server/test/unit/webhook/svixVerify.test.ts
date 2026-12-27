import { describe, expect, test } from "bun:test"
import { createHmac } from "node:crypto"
import { verifySvixSignature } from "../../../src/webhook/svixVerify"

const key = Buffer.from("super secret test key 0123456789")
const secret = `whsec_${key.toString("base64")}`
const now = 1_700_000_000_000
const ts = String(now / 1000)
const body = JSON.stringify({ object: "event", type: "user.deleted", data: { id: "user_1" } })

function sign(id: string, timestamp: string, payload: string, k = key) {
  return createHmac("sha256", new Uint8Array(k)).update(`${id}.${timestamp}.${payload}`).digest("base64")
}

const valid = { id: "msg_1", timestamp: ts, signature: `v1,${sign("msg_1", ts, body)}` }

describe("verifySvixSignature", () => {
  test("accepts a valid signature", () => {
    expect(verifySvixSignature(secret, valid, body, now)).toBe(true)
  })

  test("accepts if any of several signatures matches", () => {
    const signature = `v1,${sign("msg_1", ts, "other")} v2,abc v1,${sign("msg_1", ts, body)}`
    expect(verifySvixSignature(secret, { ...valid, signature }, body, now)).toBe(true)
  })

  test("rejects a modified body", () => {
    expect(verifySvixSignature(secret, valid, body + " ", now)).toBe(false)
  })

  test("rejects a different id or timestamp", () => {
    expect(verifySvixSignature(secret, { ...valid, id: "msg_2" }, body, now)).toBe(false)
    expect(
      verifySvixSignature(secret, { ...valid, timestamp: String(now / 1000 + 1) }, body, now)
    ).toBe(false)
  })

  test("rejects a signature made with another secret", () => {
    const signature = `v1,${sign("msg_1", ts, body, Buffer.from("another"))}`
    expect(verifySvixSignature(secret, { ...valid, signature }, body, now)).toBe(false)
  })

  test("rejects missing headers", () => {
    expect(verifySvixSignature(secret, { ...valid, id: null }, body, now)).toBe(false)
    expect(verifySvixSignature(secret, { ...valid, timestamp: undefined }, body, now)).toBe(false)
    expect(verifySvixSignature(secret, { ...valid, signature: "" }, body, now)).toBe(false)
  })

  test("rejects malformed signatures without throwing", () => {
    for (const signature of ["v1", "v1,", "v1,!!!", "v1,AAAA", "garbage", "v2,x", ","]) {
      expect(verifySvixSignature(secret, { ...valid, signature }, body, now)).toBe(false)
    }
  })

  test("enforces the 5 minute tolerance in both directions", () => {
    const at = (offsetSeconds: number) => {
      const t = String(now / 1000 + offsetSeconds)
      return { id: "msg_1", timestamp: t, signature: `v1,${sign("msg_1", t, body)}` }
    }
    expect(verifySvixSignature(secret, at(-299), body, now)).toBe(true)
    expect(verifySvixSignature(secret, at(299), body, now)).toBe(true)
    expect(verifySvixSignature(secret, at(-301), body, now)).toBe(false)
    expect(verifySvixSignature(secret, at(301), body, now)).toBe(false)
  })

  test("rejects non numeric timestamps", () => {
    for (const timestamp of ["abc", "", "1e9", "-5"]) {
      expect(verifySvixSignature(secret, { ...valid, timestamp }, body, now)).toBe(false)
    }
  })
})
