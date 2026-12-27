import { learner } from "../state/learner"
import { SandboxCallbacks, type NestedFunctions } from "@kutelabs/client-runner"
import { throwConfetti } from "../state/completeChallenge"
import { addLog, displayMessage } from "../state/state"

export const defaultEnabledNames = ["console"]

export function filterCallbacks(
  enabledNames: string[],
  allFunctions: NestedFunctions
): SandboxCallbacks {
  const enabled = [...defaultEnabledNames, ...enabledNames].reduce((acc, name) => {
    if (!allFunctions[name]) throw new Error(`Function ${name} enabled but not found`)
    acc[name] = allFunctions[name]
    return acc
  }, {} as NestedFunctions)
  return new SandboxCallbacks(enabled)
}

const consoleCallbacks = {
  console: {
    log: (...message: any[]) => addLog(message, "log"),
    error: (...message: any[]) => addLog(message, "error"),
    warn: (...message: any[]) => addLog(message, "warn"),
  },
} as NestedFunctions

const setUsername = (name: string) => {
  if (typeof name !== "string") return
  const chosen = name.trim()
  // the lesson doesn't accept these either
  if (["", "boozle", "your name here"].includes(chosen.toLowerCase())) return
  displayMessage(`Welcome ${chosen}!`, "success")
  learner.setName(chosen)
}
const setUsernameKotlinSignature = `(name: String)`

const confetti = () => throwConfetti()

export const appFeatures = {
  ...consoleCallbacks,
  setUsername,
  confetti,
} as const satisfies NestedFunctions

export type AppFeatureKeysWithSignatures = {
  [K in keyof NestedFunctions]: string
}

export const appFeatureKotlinSignatures = {
  setUsername: setUsernameKotlinSignature,
  __lineExecutingCallback: "(line: Int)",
  // e.g. confetti using default signature: (): Unit
} as const

export function getKotlinSignatures(featureKeys: string[]): AppFeatureKeysWithSignatures {
  const signatures: Record<keyof NestedFunctions, string> = {}
  featureKeys.forEach(key => {
    signatures[key as keyof NestedFunctions] =
      appFeatureKotlinSignatures[key as keyof typeof appFeatureKotlinSignatures] || "()"
  })
  return signatures
}
