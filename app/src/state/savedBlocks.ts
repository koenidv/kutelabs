import type { EditorState } from "@kutelabs/editor-mixed"
import type { StorageLike } from "./progress"

type Config = { initialBlocks?: unknown; initialDrawerBlocks?: unknown }

const key = (challengeId: string) => `editor-blocks-${challengeId}`

/** Increase this to discard all programs saved so far. 2: names could be saved with a wrong number, like main2 */
const FORMAT = 2

/** Changes when the lesson's blocks are updated: a saved program might not fit to the lesson anymore */
function version({ initialBlocks, initialDrawerBlocks }: Config): string {
  const text = JSON.stringify([FORMAT, initialBlocks, initialDrawerBlocks])
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0
  return hash.toString(36)
}

export function readSavedBlocks(
  challengeId: string,
  config: Config,
  storage: Pick<StorageLike, "getItem" | "setItem"> = localStorage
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
  storage: Pick<StorageLike, "getItem" | "setItem"> = localStorage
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
