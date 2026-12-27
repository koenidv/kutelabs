import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { eq } from "drizzle-orm"
import { createAuth, type Auth } from "../../../src/auth/createAuth"
import { createEmbeddedDb, type Database } from "../../../src/db/drizzle"
import { completedChallenges, session, user } from "../../../src/db/schema"
import { codeFor, installFakeGoogle, type GoogleProfile } from "../../fakeGoogle"

const API = "http://localhost:3000"
const APP = "http://localhost:4321"
const ada = { sub: "1", email: "ada@example.com", name: "Ada Lovelace", given_name: " Ada  L " }

let db: Database
let auth: Auth
let uninstall: () => void

beforeAll(async () => {
  uninstall = installFakeGoogle("client")
  db = await createEmbeddedDb()
  auth = createAuth({
    db,
    secret: "test-secret-that-is-long-enough-123",
    apiOrigin: API,
    appOrigin: APP,
    google: { clientId: "client", clientSecret: "secret" },
    rateLimit: false,
  })
})
afterAll(() => uninstall())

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

/** Goes to Google and comes back */
async function signIn(profile: GoogleProfile, changeState = (state: string) => state) {
  const start = await post("/sign-in/social", { provider: "google", callbackURL: `${APP}/learn` })
  const google = new URL(((await start.json()) as { url: string }).url)
  const query = new URLSearchParams({
    code: codeFor(profile),
    state: changeState(google.searchParams.get("state")!),
  })
  const res = await auth.handler(
    new Request(`${google.searchParams.get("redirect_uri")}?${query}`, {
      headers: { Cookie: cookieOf(start) },
    })
  )
  return { google, res }
}

describe("auth with a real database", () => {
  let cookie: string

  test("signing in with Google for the first time creates an account", async () => {
    const { google, res } = await signIn(ada)
    expect(google.origin).toBe("https://accounts.google.com")
    expect(google.searchParams.get("redirect_uri")).toBe(`${API}/auth/callback/google`)
    expect(google.searchParams.get("prompt")).toBe("select_account")
    expect(res.headers.get("Location")).toBe(`${APP}/learn`)
    expect(res.headers.getSetCookie().find(it => it.includes("session_token"))).toContain("HttpOnly")
    cookie = cookieOf(res)
    expect((await sessionOf(cookie))?.user).toMatchObject({ email: ada.email, name: "Ada L", image: null })
  })

  test("signing in again continues the same account", async () => {
    await signIn(ada)
    expect(await db.select().from(user)).toHaveLength(1)
  })

  test("accounts from before there was only Google can be continued", async () => {
    await db.insert(user).values({ id: "old", name: "Bob", email: "bob@example.com" })
    const { res } = await signIn({ sub: "2", email: "bob@example.com", name: "Bob" })
    expect((await sessionOf(cookieOf(res)))?.user.id).toBe("old")
  })

  test("the name can be changed, and stays when signing in again", async () => {
    expect((await post("/update-user", { name: " Kit " }, { cookie })).status).toBe(200)
    const { res } = await signIn(ada)
    expect((await sessionOf(cookieOf(res)))?.user.name).toBe("Kit")
  })

  test("strange names don't keep anyone from signing in", async () => {
    const nameOf = async (sub: string, name: string) =>
      (await sessionOf(cookieOf((await signIn({ sub, email: `${sub}@example.com`, name })).res)))?.user.name
    expect(await nameOf("3", "x".repeat(80))).toBe("x".repeat(50))
    expect(await nameOf("4", "  ")).toBe("Friend")
  })

  test("there are no passwords", async () => {
    const eve = { name: "Eve", email: "eve@example.com", password: "correct horse" }
    expect((await post("/sign-up/email", eve)).ok).toBe(false)
    expect((await post("/sign-in/email", { ...eve, email: ada.email })).ok).toBe(false)
    expect(await db.select().from(user).where(eq(user.email, eve.email))).toHaveLength(0)
  })

  test("a made-up callback doesn't sign in, and leads back to the app", async () => {
    const { res } = await signIn(ada, () => "made-up")
    expect(res.headers.get("Location")).toStartWith(`${APP}/learn?error=`)
    expect(await sessionOf(cookieOf(res))).toBeNull()
  })

  test("other sites can't use the session, and forged cookies don't work", async () => {
    expect((await post("/sign-out", {}, { cookie, origin: "https://evil.example" })).status).toBe(403)
    expect(await sessionOf(cookie)).not.toBeNull()
    expect(await sessionOf("better-auth.session_token=made-up.signature")).toBeNull()
  })

  test("deleting an account deletes the progress, also long after signing in", async () => {
    const { id } = (await sessionOf(cookie))!.user
    await db.insert(completedChallenges).values({ userId: id, challengeId: "a" })
    await db.update(session).set({ createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 30) })
    expect((await post("/delete-user", {}, { cookie })).status).toBe(200)
    expect(await db.select().from(user).where(eq(user.id, id))).toHaveLength(0)
    expect(await db.select().from(completedChallenges)).toHaveLength(0)
  })
})
