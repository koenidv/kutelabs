import type { EditorState } from "@kutelabs/editor-mixed"
import type { StorageLike } from "./progress"

type Config = { initialBlocks?: unknown; initialDrawerBlocks?: unknown }

const key = (challengeId: string) => `editor-blocks-${challengeId}`

/** Changes when the lesson's blocks are updated: a saved program might not fit to the lesson anymore */
function version({ initialBlocks, initialDrawerBlocks }: Config): string {
  const text = JSON.stringify([initialBlocks, initialDrawerBlocks])
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0
  return hash.toString(36)
}

export function readSavedBlocks(
  challengeId: string,
  config: Config,
  storage: StorageLike = localStorage
): EditorState | null {
  try {
    const saved = JSON.parse(storage.getItem(key(challengeId)) ?? "null")
    return saved?.version === version(config) && Array.isArray(saved.state?.initialBlocks)
      ? saved.state
      : null
  } catch {
    return null
  }
}

export function saveBlocks(
  challengeId: string,
  config: Config,
  state: EditorState,
  storage: StorageLike = localStorage
) {
  try {
    storage.setItem(key(challengeId), JSON.stringify({ version: version(config), state }))
  } catch (e) {
    console.warn("Could not save the blocks on this device", e)
  }
}

export function clearSavedBlocks(challengeId: string) {
  try {
    localStorage.removeItem(key(challengeId))
  } catch {
    // nothing was saved either
  }
}
