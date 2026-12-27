import { PUBLIC_API_BASE_URL } from "astro:env/client"
import { authClient, currentUser, loadUser } from "./auth"
import { createProgress } from "./progress"

/** The person using this device, a guest or signed in */
export const learner = createProgress({
  storage: () => localStorage,
  getUser: loadUser,
  sync: async completed => {
    const res = await fetch(`${PUBLIC_API_BASE_URL}/user/progress`, {
      method: "post",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ completed }),
    })
    if (!res.ok) throw new Error(`Progress was not saved (${res.status})`)
    return (await res.json()).completed
  },
  saveName: async name => {
    await authClient.setName(name)
    const user = currentUser.get()
    if (user) currentUser.set({ ...user, name })
  },
})

/** Saves what is not in the account yet, then removes it from this device */
export async function signOut() {
  await learner.getCompleted()
  await authClient.signOut()
  learner.forget()
}

export async function deleteAccount() {
  await authClient.deleteAccount()
  learner.forget()
}
