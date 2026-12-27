import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import type { Database } from "../db/drizzle"
import * as schema from "../db/schema"

export type AuthConfig = {
  db: Database
  secret: string
  /** Public address of this server */
  apiOrigin: string
  /** Address of the app, the only one that may use the api */
  appOrigin: string
  /** The only way to sign in */
  google?: { clientId: string; clientSecret: string }
  /** Should only be turned off for development */
  rateLimit?: boolean
}

const MAX_NAME_LENGTH = 50
const DAY = 60 * 60 * 24

export function createAuth(config: AuthConfig) {
  const { google } = config
  return betterAuth({
    appName: "kutelabs",
    baseURL: config.apiOrigin,
    basePath: "/auth",
    secret: config.secret,
    trustedOrigins: [config.appOrigin],
    database: drizzleAdapter(config.db, { provider: "pg", schema }),
    socialProviders: google && {
      google: {
        ...google,
        // devices are often shared, don't just continue with the last person's account
        prompt: "select_account",
        mapProfileToUser: profile => ({ name: profile.given_name || profile.name, image: undefined }),
      },
    },
    // Google confirms the address, so accounts from before there was only Google can be continued
    account: { accountLinking: { requireLocalEmailVerified: false } },
    // without freshAge, accounts could only be deleted on the day of signing in
    session: { expiresIn: 60 * DAY, updateAge: DAY, freshAge: 0 },
    onAPIError: { errorURL: `${config.appOrigin}/learn` },
    user: { deleteUser: { enabled: true } },
    databaseHooks: {
      user: {
        create: { before: async user => ({ data: { ...user, name: validName(user.name) } }) },
        update: {
          before: async user => ({
            data: user.name === undefined ? user : { ...user, name: validName(user.name) },
          }),
        },
      },
    },
    advanced: { disableOriginCheck: false, disableCSRFCheck: false }, // off by default during tests
    rateLimit: { enabled: config.rateLimit ?? true },
    telemetry: { enabled: false },
  })
}

export type Auth = ReturnType<typeof createAuth>

/** Names come from Google, a strange one shouldn't keep anyone from signing in */
function validName(name: string | undefined): string {
  const trimmed = (name ?? "").replace(/\s+/g, " ").trim()
  return [...trimmed].slice(0, MAX_NAME_LENGTH).join("").trim() || "Friend"
}
