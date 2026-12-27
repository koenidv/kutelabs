import { PUBLIC_API_BASE_URL } from "astro:env/client"
import { atom } from "nanostores"
import { createAuthClient, type User } from "./authClient"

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

export function setUser(user: User | null) {
  loading = Promise.resolve(user)
  currentUser.set(user)
}

export const isSignedIn = async () => (await loadUser()) !== null
