import { betterAuth } from "better-auth"
import { APIError } from "better-auth/api"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import type { Database } from "../db/drizzle"
import * as schema from "../db/schema"

type OAuthClient = { clientId: string; clientSecret: string }
export type Mail = { to: string; subject: string; text: string }

export type AuthConfig = {
  db: Database
  secret: string
  /** Public address of this server */
  apiOrigin: string
  /** Address of the app, the only one that may use the api */
  appOrigin: string
  github?: OAuthClient
  google?: OAuthClient
  /** Passwords can't be reset if there is no way to send mails */
  sendMail?: (mail: Mail) => Promise<void>
  /** Slows down guessing passwords, should only be turned off for development */
  rateLimit?: boolean
}

export const MIN_PASSWORD_LENGTH = 8
const MAX_NAME_LENGTH = 50
const DAY = 60 * 60 * 24

export function createAuth(config: AuthConfig) {
  const { github, google, sendMail } = config
  return betterAuth({
    appName: "kutelabs",
    baseURL: config.apiOrigin,
    basePath: "/auth",
    secret: config.secret,
    trustedOrigins: [config.appOrigin],
    database: drizzleAdapter(config.db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: MIN_PASSWORD_LENGTH,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: sendMail
        ? async ({ user, url }) => {
            // not awaited, the response time would tell if there is an account
            sendMail({
              to: user.email,
              subject: "Your new kutelabs password",
              text: `Hey ${user.name},\n\nuse this link to choose a new password:\n${url}\n\nIt works for one hour. If you didn't ask for it, you can ignore this mail.\n\nBoozle`,
            }).catch(e => console.error("Could not send mail", e))
          }
        : undefined,
    },
    socialProviders: { ...(github && { github }), ...(google && { google }) },
    session: { expiresIn: 60 * DAY, updateAge: DAY },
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

function validName(name: string): string {
  const trimmed = name.replace(/\s+/g, " ").trim()
  if (trimmed.length === 0 || trimmed.length > MAX_NAME_LENGTH)
    throw new APIError("BAD_REQUEST", {
      code: "INVALID_NAME",
      message: `Names need between 1 and ${MAX_NAME_LENGTH} characters`,
    })
  return trimmed
}
