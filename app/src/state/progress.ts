/**
 * What a learner has done, saved in one place on this device.
 *
 * Without an account, nothing ever leaves the device. When signing in, everything done as a guest moves to the account
 * and this record becomes a copy of it. It always knows whom it belongs to, so people sharing a device never get
 * the progress of someone else.
 * Nothing in here throws: lessons have to work, even if the storage or the network don't.
 */
export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">

export type LearnerRecord = {
  /** Id of the account, null for a guest */
  owner: string | null
  /** How Boozle calls the learner */
  name: string | null
  completed: string[]
}

export type ProgressDeps = {
  storage: () => StorageLike
  /** Resolves the signed in account, or null for guests */
  getUser: () => Promise<{ id: string; name: string } | null>
  /** Adds lessons to the account and returns all of its completed lessons */
  sync: (completed: string[]) => Promise<string[]>
}

export const STORAGE_KEY = "kutelabs-learner"
const guest = (): LearnerRecord => ({ owner: null, name: null, completed: [] })

export function createProgress(deps: ProgressDeps) {
  function read(): LearnerRecord {
    try {
      const { owner, name, completed } = JSON.parse(deps.storage().getItem(STORAGE_KEY) ?? "{}")
      return {
        owner: typeof owner === "string" ? owner : null,
        name: typeof name === "string" ? name : null,
        completed: Array.isArray(completed) ? completed.filter(it => typeof it === "string") : [],
      }
    } catch {
      return guest()
    }
  }

  function write(record: LearnerRecord) {
    try {
      deps.storage().setItem(STORAGE_KEY, JSON.stringify(record))
    } catch (e) {
      console.warn("Could not save progress on this device", e)
    }
  }

  function add(completed: string[]) {
    const record = read()
    write({ ...record, completed: [...new Set([...record.completed, ...completed])] })
  }

  /** Brings the record and the account together. The record stays as it is if the account can't be reached. */
  async function synchronize(): Promise<string[]> {
    const startedBy = session
    try {
      const user = await deps.getUser()
      if (startedBy !== session) return []
      const record = read()
      if (!user) {
        // signed out elsewhere, or the session has ended: this belongs to the account, not to a guest.
        // It's kept, as the server might just not be available
        return record.completed
      }
      if (record.owner !== user.id) {
        const isGuest = record.owner === null
        write({ owner: user.id, name: user.name, completed: isGuest ? record.completed : [] })
      }
      const synced = await deps.sync(read().completed)
      if (startedBy === session) add(synced)
    } catch (e) {
      console.warn("Could not sync progress", e)
    }
    return read().completed
  }

  /** Changes when signing out, running requests don't matter anymore then */
  let session = 0
  let pending: Promise<string[]> | null = null

  return {
    /** What is known on this device, without waiting for the account */
    getLocal: (): string[] => read().completed,
    /** Everything completed, including on other devices */
    getCompleted: (): Promise<string[]> => (pending ??= synchronize()),
    isCompleted: async (id: string): Promise<boolean> =>
      read().completed.includes(id) || (await (pending ??= synchronize())).includes(id),
    markCompleted(id: string): Promise<string[]> {
      add([id])
      return (pending = synchronize())
    },
    getName: (): string | null => read().name,
    setName: (name: string) => write({ ...read(), name: name.trim() || null }),
    /** Leaves nothing behind for the next person, called when signing out */
    forget() {
      session++
      pending = null
      try {
        deps.storage().removeItem(STORAGE_KEY)
      } catch {
        // nothing was stored either
      }
    },
  }
}
