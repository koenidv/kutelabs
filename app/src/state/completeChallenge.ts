import { storeChallengeCompleted } from "./completedChallenges"
import { celebrating, challengeCompleted, confettiRef } from "./state"

/** Loads the confetti so it's available without delay when it's needed */
export async function prepareConfetti() {
  if (confettiRef.get() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  try {
    const { default: JSConfetti } = await import("js-confetti")
    confettiRef.set(new JSConfetti())
  } catch (e) {
    console.warn("Confetti not available", e)
  }
}

/** Saves the progress and celebrates, unless this challenge was completed before */
export function completeChallenge(id: string, { confetti = true, celebrate = true } = {}) {
  const isFirstTime = !challengeCompleted.get()
  storeChallengeCompleted(id)
  challengeCompleted.set(true)
  if (celebrate) celebrating.set(true)
  if (confetti && isFirstTime)
    confettiRef.get()?.addConfetti({
      emojis: ["⚡️", "✨", "💫", "🌸", "🚀", "☘️", "⭐", "💚"],
    })
}
