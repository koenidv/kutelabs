export type User = { id: string; name: string; email: string }
export type Provider = "github" | "google"
export type AuthOptions = { providers: Provider[]; passwordReset: boolean }

/** Something the user can act on, the message can be shown to them */
export class AuthError extends Error {}

const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "That email and password don't match. Try again?",
  USER_ALREADY_EXISTS: "There already is an account with this email. Sign in instead?",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "There already is an account with this email. Sign in instead?",
  INVALID_EMAIL: "This doesn't look like an email address.",
  PASSWORD_TOO_SHORT: "Please use at least 8 characters for your password.",
  PASSWORD_TOO_LONG: "Wow, that's a long password. Please use a shorter one.",
  INVALID_PASSWORD: "That's not your password. Try again?",
  INVALID_TOKEN: "This link doesn't work anymore. Please ask for a new one.",
  INVALID_NAME: "Please choose a name with up to 50 characters.",
}

/** Talks to Better Auth on the server. The session is an http-only cookie, so there is nothing to store here. */
export function createAuthClient(
  apiBaseUrl: string,
  fetch: (input: string, init?: RequestInit) => Promise<Response>
) {
  async function request(path: string, body?: object): Promise<any> {
    let res: Response
    try {
      res = await fetch(`${apiBaseUrl}/auth${path}`, {
        credentials: "include",
        headers: {
          Accept: "application/json",
          ...(body && { "Content-Type": "application/json" }),
        },
        ...(body && { method: "post", body: JSON.stringify(body) }),
      })
    } catch {
      throw new AuthError("Boozle can't reach the server right now. Please try again later.")
    }
    const json = await res.json().catch(() => null)
    if (res.ok) return json
    if (res.status === 429) throw new AuthError("That was a lot of tries. Please wait a moment.")
    throw new AuthError(MESSAGES[json?.code] ?? "Something went wrong. Please try again.")
  }

  return {
    getUser: async (): Promise<User | null> => (await request("/get-session"))?.user ?? null,
    getOptions: (): Promise<AuthOptions> => request("/options"),
    signUp: async (name: string, email: string, password: string): Promise<User> =>
      (await request("/sign-up/email", { name, email, password })).user,
    signIn: async (email: string, password: string): Promise<User> =>
      (await request("/sign-in/email", { email, password })).user,
    /** @returns where to continue */
    signInWith: async (provider: Provider, callbackURL: string): Promise<string> =>
      (await request("/sign-in/social", { provider, callbackURL, errorCallbackURL: callbackURL }))
        .url,
    signOut: (): Promise<unknown> => request("/sign-out", {}),
    requestPasswordReset: (email: string, redirectTo: string): Promise<unknown> =>
      request("/request-password-reset", { email, redirectTo }),
    resetPassword: (token: string, newPassword: string): Promise<unknown> =>
      request("/reset-password", { token, newPassword }),
    /** Accounts without a password have to have signed in recently */
    deleteAccount: (password?: string): Promise<unknown> =>
      request("/delete-user", password ? { password } : {}),
  }
}
