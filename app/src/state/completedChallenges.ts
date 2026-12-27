import { PUBLIC_API_BASE_URL } from "astro:env/client"
import { getAuthToken } from "./auth"
import { createProgress, readLocalProgress } from "./progress"

const progress = createProgress({
  get storage() {
    return localStorage
  },
  fetch: (input, init) => fetch(input, init),
  getToken: () => getAuthToken(),
  apiBaseUrl: PUBLIC_API_BASE_URL,
})

/** Saves the progress locally, and to the account when signed in. Never throws. */
export const storeChallengeCompleted = progress.markCompleted

export const getChallengeCompleted = progress.isCompleted

/** Local and remote progress merged (local only if signed out or the API fails) */
export const getCompletedChallenges = progress.getCompleted

/** What was completed on this device; synchronous, to show something while the rest loads */
export function getLocalCompletedChallenges(): string[] {
  return readLocalProgress(localStorage)
}
