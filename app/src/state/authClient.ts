export type User = { id: string; name: string; email: string }

/** Something the user can act on, the message can be shown to them */
export class AuthError extends Error {}

/** @param code reason why Google sent someone back without being signed in */
export function describeSignInError(code: string): string {
  if (code === "access_denied") return "You weren't signed in. Want to try again?"
  return "Signing in didn't work. Please try again."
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
    throw new AuthError("Something went wrong. Please try again.")
  }

  return {
    getUser: async (): Promise<User | null> => (await request("/get-session"))?.user ?? null,
    canSignIn: async (): Promise<boolean> =>
      (await request("/options")).providers.includes("google"),
    /** @returns where to continue */
    signIn: async (callbackURL: string): Promise<string> =>
      (
        await request("/sign-in/social", {
          provider: "google",
          callbackURL,
          errorCallbackURL: callbackURL,
        })
      ).url,
    setName: (name: string): Promise<unknown> => request("/update-user", { name }),
    signOut: (): Promise<unknown> => request("/sign-out", {}),
    deleteAccount: (): Promise<unknown> => request("/delete-user", {}),
  }
}
