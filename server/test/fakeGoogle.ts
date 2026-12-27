/**
 * Stands in for Google's servers in tests, so the real sign in can be used without a Google account.
 * Whoever is encoded in the code gets signed in, see `codeFor`.
 */
export type GoogleProfile = { sub: string; email: string; name: string; given_name?: string }

const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url")

/** The code Google would add to the callback url */
export const codeFor = (profile: GoogleProfile) => encode(profile)

export function installFakeGoogle(clientId: string) {
  const realFetch = globalThis.fetch
  const fakeFetch = async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    if (url !== "https://oauth2.googleapis.com/token") return realFetch(input, init)

    const code = new URLSearchParams(await new Response(init?.body).text()).get("code")!
    const profile = JSON.parse(Buffer.from(code, "base64url").toString())
    const now = Math.floor(Date.now() / 1000)
    const claims = {
      iss: "https://accounts.google.com",
      aud: clientId,
      iat: now,
      exp: now + 3600,
      email_verified: true,
      picture: "https://example.com/face.png",
      ...profile,
    }
    return Response.json({
      access_token: "access",
      token_type: "Bearer",
      expires_in: 3600,
      id_token: `${encode({ alg: "RS256", kid: "test" })}.${encode(claims)}.c2lnbmF0dXJl`,
    })
  }
  globalThis.fetch = Object.assign(fakeFetch, { preconnect: realFetch.preconnect })
  return () => void (globalThis.fetch = realFetch)
}
