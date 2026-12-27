import { PUBLIC_API_BASE_URL } from "astro:env/client"
import { atom } from "nanostores"
import { createAuthClient, describeSignInError, type User } from "./authClient"

export const authClient = createAuthClient(PUBLIC_API_BASE_URL, (input, init) => fetch(input, init))

/** The signed in user, null when signed out, or undefined while it's not known yet */
export const currentUser = atom<User | null | undefined>(undefined)

let loading: Promise<User | null> | null = null

/** Asks the server once per page. If it can't be reached, everything works as if signed out. */
export function loadUser(): Promise<User | null> {
  return (loading ??= authClient
    .getUser()
    .catch(e => {
      console.warn("Accounts are not available", e)
      return null
    })
    .then(user => {
      currentUser.set(user)
      return user
    }))
}

let signInError: string | null = null

/** Why signing in didn't work, if this page was just opened by returning from Google */
export function getSignInError(): string | null {
  const url = new URL(location.href)
  const code = url.searchParams.get("error")
  if (code) {
    signInError = describeSignInError(code)
    url.searchParams.delete("error")
    url.searchParams.delete("error_description")
    history.replaceState(history.state, "", url)
  }
  return signInError
}

export const isSignedIn = async () => (await loadUser()) !== null
