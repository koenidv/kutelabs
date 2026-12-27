import { $authStore, $isLoadedStore } from "@clerk/astro/client"

/**
 * Resolves the session token, or null when signed out, when Clerk is not configured or when it did
 * not load within the timeout. Right after page load the auth store is not initialised yet, so
 * reading it directly would claim the user is signed out.
 */
export async function getAuthToken(timeoutMs = 4000): Promise<string | null> {
  try {
    await new Promise<void>(resolve => {
      let unsubscribe = () => {}
      const timer = setTimeout(done, timeoutMs)
      function done() {
        clearTimeout(timer)
        queueMicrotask(() => unsubscribe())
        resolve()
      }
      unsubscribe = $isLoadedStore.subscribe(loaded => {
        if (loaded) done()
      })
    })
    return (await $authStore.get().session?.getToken()) ?? null
  } catch {
    return null
  }
}
