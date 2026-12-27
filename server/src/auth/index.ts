import type { Context } from "hono"
import { createMiddleware } from "hono/factory"
import { randomBytes } from "node:crypto"
import { db } from "../db/drizzle"
import { env } from "../env"
import { createAuth } from "./createAuth"

const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env
const google = clientId && clientSecret ? { clientId, clientSecret } : undefined
if (!google) console.warn("WARN: GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is not set. Nobody can sign in.")

export const auth = createAuth({
  db,
  secret: env.AUTH_SECRET || temporarySecret(),
  apiOrigin: env.API_ORIGIN,
  appOrigin: env.APP_ORIGIN,
  google,
  rateLimit: !env.DB_EMBEDDED,
})

/** Tells the app if signing in is possible */
export const authOptions = {
  providers: google ? ["google"] : [],
}

export async function getUserId(c: Context): Promise<string | null> {
  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  return session?.user.id ?? null
}

/** Rejects requests without a session, and provides the user's id */
export const requireUser = createMiddleware<{ Variables: { userId: string } }>(async (c, next) => {
  const userId = await getUserId(c)
  if (!userId) return c.json({ error: "Unauthorized" }, 401)
  c.set("userId", userId)
  await next()
})

/** There is no default on purpose: with a known secret, anyone could sign in as anyone */
function temporarySecret(): string {
  const shared = globalThis as { kutelabsAuthSecret?: string }
  if (!shared.kutelabsAuthSecret) {
    console.warn("WARN: AUTH_SECRET is not set. Everyone will be signed out when the server restarts.")
    shared.kutelabsAuthSecret = randomBytes(32).toString("base64")
  }
  return shared.kutelabsAuthSecret
}
