import { beforeAll, describe, expect, test } from "bun:test"
import { eq } from "drizzle-orm"
import { createAuth, type Auth, type Mail } from "../../../src/auth/createAuth"
import { createEmbeddedDb, type Database } from "../../../src/db/drizzle"
import { completedChallenges, user } from "../../../src/db/schema"

const API = "http://localhost:3000"
const APP = "http://localhost:4321"
const ada = { name: " Ada  L ", email: "ada@example.com", password: "correct horse" }

let db: Database
let auth: Auth
const mails: Mail[] = []

beforeAll(async () => {
  db = await createEmbeddedDb()
  auth = createAuth({
    db,
    secret: "test-secret-that-is-long-enough-123",
    apiOrigin: API,
    appOrigin: APP,
    sendMail: async mail => void mails.push(mail),
    rateLimit: false,
  })
})

const post = (path: string, body: unknown, { cookie = "", origin = APP } = {}) =>
  auth.handler(
    new Request(`${API}/auth${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin, ...(cookie && { Cookie: cookie }) },
      body: JSON.stringify(body),
    })
  )
const cookieOf = (res: Response) =>
  res.headers.getSetCookie().map(it => it.split(";")[0]).join("; ")
const sessionOf = (cookie: string) => auth.api.getSession({ headers: new Headers({ Cookie: cookie }) })

describe("auth with a real database", () => {
  let cookie: string

  test("signing up starts a session", async () => {
    const res = await post("/sign-up/email", ada)
    expect(res.status).toBe(200)
    cookie = cookieOf(res)
    expect(res.headers.getSetCookie()[0]).toContain("HttpOnly")
    expect((await sessionOf(cookie))?.user).toMatchObject({ email: ada.email, name: "Ada L" })
  })

  test("invalid sign ups are refused", async () => {
    const other = { ...ada, email: "b@example.com" }
    expect((await post("/sign-up/email", { ...other, password: "short" })).status).toBe(400)
    expect((await post("/sign-up/email", { ...other, name: "x".repeat(51) })).status).toBe(400)
    expect((await post("/sign-up/email", { ...other, name: "  " })).status).toBe(400)
    expect((await post("/sign-up/email", ada)).status).toBe(422)
    expect(await db.select().from(user)).toHaveLength(1)
  })

  test("signing in needs the right password", async () => {
    expect((await post("/sign-in/email", { ...ada, password: "wrong horse" })).status).toBe(401)
    expect((await post("/sign-in/email", ada)).status).toBe(200)
  })

  test("other sites can't use the session, and forged cookies don't work", async () => {
    expect((await post("/sign-out", {}, { cookie, origin: "https://evil.example" })).status).toBe(403)
    expect(await sessionOf(cookie)).not.toBeNull()
    expect(await sessionOf("better-auth.session_token=made-up.signature")).toBeNull()
  })

  test("a password can be reset once, which ends all sessions", async () => {
    const res = await post("/request-password-reset", { email: ada.email, redirectTo: `${APP}/reset-password` })
    expect(res.status).toBe(200)
    expect(mails[0]!.to).toBe(ada.email)
    const token = mails[0]!.text.match(/reset-password\/([^?]+)/)![1]
    const reset = { newPassword: "battery staple", token }
    expect((await post("/reset-password", reset)).status).toBe(200)
    expect((await post("/reset-password", reset)).status).toBe(400)
    expect(await sessionOf(cookie)).toBeNull()
    expect((await post("/sign-in/email", ada)).status).toBe(401)
    cookie = cookieOf(await post("/sign-in/email", { ...ada, password: "battery staple" }))
  })

  test("unknown addresses get the same answer, but no mail", async () => {
    expect((await post("/request-password-reset", { email: "nobody@example.com" })).status).toBe(200)
    expect(mails).toHaveLength(1)
  })

  test("deleting an account deletes the progress", async () => {
    const { id } = (await sessionOf(cookie))!.user
    await db.insert(completedChallenges).values({ userId: id, challengeId: "a" })
    expect((await post("/delete-user", { password: "wrong horse" }, { cookie })).status).toBe(400)
    expect((await post("/delete-user", { password: "battery staple" }, { cookie })).status).toBe(200)
    expect(await db.select().from(user).where(eq(user.id, id))).toHaveLength(0)
    expect(await db.select().from(completedChallenges)).toHaveLength(0)
  })
})
