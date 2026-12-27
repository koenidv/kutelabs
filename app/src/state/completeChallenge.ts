import { learner } from "./learner"
import { celebrating, challengeCompleted, confettiRef } from "./state"

/** Loads the confetti so it's available without delay when it's needed */
export async function prepareConfetti() {
  if (confettiRef.get() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  try {
    const { default: JSConfetti } = await import("js-confetti")
    // behind messages and buttons, so everything stays readable
    const canvas = document.createElement("canvas")
    canvas.setAttribute("aria-hidden", "true")
    canvas.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;z-index:20;pointer-events:none"
    document.body.append(canvas)
    confettiRef.set(new JSConfetti({ canvas }))
  } catch (e) {
    console.warn("Confetti not available", e)
  }
}

/** Saves the progress and celebrates, unless this challenge was completed before */
export function completeChallenge(id: string, { confetti = true, celebrate = true } = {}) {
  const isFirstTime = !challengeCompleted.get()
  learner.markCompleted(id)
  challengeCompleted.set(true)
  if (celebrate) celebrating.set(true)
  if (confetti && isFirstTime)
    throwConfetti()
}

/** Paper in the colors of the blocks */
export function throwConfetti() {
  confettiRef.get()?.addConfetti({
    confettiColors: ["#ffc524", "#7a37ff", "#23de75", "#21d9d6", "#f33a6a", "#ff9b30"],
    confettiNumber: 160,
    confettiRadius: 7,
  })
}
