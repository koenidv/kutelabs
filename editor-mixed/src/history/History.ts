import type { EditorState } from "../schema/serializer"

const MAX_ENTRIES = 100
/** Changes to values within this time are undone together, so undo doesn't go letter by letter */
const MERGE_WITHIN_MS = 1000

type Entry = { state: EditorState; json: string; structure: string; time: number }

/** Keeps track of previous states of the editor */
export class History {
  private past: Entry[] = []
  private current: Entry | null = null
  private future: Entry[] = []

  public get canUndo() {
    return this.past.length > 0
  }
  public get canRedo() {
    return this.future.length > 0
  }

  /**
   * Replaces the current state without an option to undo it.
   * @param clear forget everything else, used when another program is loaded
   */
  public replace(state: EditorState, clear = false) {
    this.current = createEntry(state, 0)
    if (clear) this.past = this.future = []
  }

  /**
   * Adds a new state
   * @returns true if anything changed
   */
  public push(state: EditorState, now = Date.now()): boolean {
    const entry = createEntry(state, now)
    if (!this.current) {
      this.current = entry
      return true
    }
    if (entry.json === this.current.json) return false

    const continuesEditing =
      entry.structure === this.current.structure &&
      this.past.length > 0 &&
      now - this.current.time < MERGE_WITHIN_MS &&
      this.current.structure === this.past[this.past.length - 1].structure
    if (!continuesEditing) this.past = [...this.past, this.current].slice(-MAX_ENTRIES)
    this.current = entry
    this.future = []
    return true
  }

  public undo(): EditorState | null {
    const previous = this.past.pop()
    if (!previous || !this.current) return null
    this.future.push(this.current)
    this.current = previous
    return previous.state
  }

  public redo(): EditorState | null {
    const next = this.future.pop()
    if (!next || !this.current) return null
    this.past.push(this.current)
    this.current = next
    return next.state
  }
}

function createEntry(state: EditorState, time: number): Entry {
  return {
    state,
    time,
    json: JSON.stringify(state),
    // same blocks in the same places, only their data might be different
    structure: JSON.stringify(state, (key, value) => (key === "data" ? undefined : value)),
  }
}
