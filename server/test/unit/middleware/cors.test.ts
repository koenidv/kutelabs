import { describe, expect, test } from "bun:test"
import { Hono } from "hono"
import { useCORS } from "../../../src/middleware/honoMiddleware"

describe("cors", () => {
  const app = new Hono()
  useCORS(app, "https://app.example")
  app.post("/x", c => c.text("ok"))

  test("preflight allows what the app sends", async () => {
    const res = await app.request("/x", {
      method: "OPTIONS",
      headers: {
        Origin: "https://app.example",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,content-type,accept",
      },
    })
    const allowed = (res.headers.get("Access-Control-Allow-Headers") ?? "").toLowerCase()
    for (const header of ["authorization", "content-type", "accept"])
      expect(allowed).toContain(header)
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("https://app.example")
    expect(res.headers.get("Access-Control-Allow-Credentials")).toBe("true")
  })
})
