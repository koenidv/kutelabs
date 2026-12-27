import connectedSound from "../assets/sounds/connected.mp3"
import disconnectedSound from "../assets/sounds/disconnected.mp3"

const STORAGE_KEY = "kutelabs-muted"

export function isMuted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true"
  } catch {
    return false // storage might be disabled
  }
}

export function setMuted(muted: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, String(muted))
  } catch {
    // the setting just won't be remembered
  }
}

function play(source: string) {
  if (isMuted()) return
  const sound = new Audio(source)
  sound.volume = 0.7
  sound.play().catch(() => {}) // browsers may block sounds
}

export const playConnected = () => play(connectedSound)
export const playDisconnected = () => play(disconnectedSound)
