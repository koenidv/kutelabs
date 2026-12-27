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
  /** The name was chosen on this device, and the account doesn't know it yet */
  isNameNew?: boolean
  completed: string[]
}

export type ProgressDeps = {
  storage: () => StorageLike
  /** Resolves the signed in account, or null for guests */
  getUser: () => Promise<{ id: string; name: string } | null>
  /** Adds lessons to the account and returns all of its completed lessons */
  sync: (completed: string[]) => Promise<string[]>
  /** Changes the name of the account */
  saveName: (name: string) => Promise<unknown>
}

export const STORAGE_KEY = "kutelabs-learner"
/** Same as for accounts */
const MAX_NAME_LENGTH = 50
const guest = (): LearnerRecord => ({ owner: null, name: null, completed: [] })

export function createProgress(deps: ProgressDeps) {
  function read(): LearnerRecord {
    try {
      const { owner, name, isNameNew, completed } = JSON.parse(deps.storage().getItem(STORAGE_KEY) ?? "{}")
      return {
        owner: typeof owner === "string" ? owner : null,
        name: typeof name === "string" ? name : null,
        ...(isNameNew === true && { isNameNew }),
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
      const isTheirs = belongsTo(record, user.id)
      const name = nameFor(user)
      write({
        owner: user.id,
        name,
        ...(isTheirs && record.isNameNew && { isNameNew: true }),
        completed: isTheirs ? record.completed : [],
      })
      if (read().isNameNew) await saveName(name, startedBy)
      const synced = await deps.sync(read().completed)
      if (startedBy === session) add(synced)
    } catch (e) {
      console.warn("Could not sync progress", e)
    }
    return read().completed
  }

  async function saveName(name: string, startedBy: number) {
    try {
      await deps.saveName(name)
      const record = read()
      // it might have been changed again in the meantime
      if (startedBy === session && record.name === name) write({ ...record, isNameNew: undefined })
    } catch (e) {
      console.warn("Could not save the name, trying again later", e)
    }
  }

  /** What a guest did belongs to whoever signs in */
  const belongsTo = ({ owner }: LearnerRecord, userId: string) => owner === null || owner === userId

  /** The name someone chose here is more important than the one of their account, which comes from Google at first */
  function nameFor(user: { id: string; name: string }): string {
    const { name, isNameNew, ...record } = read()
    return name && isNameNew && belongsTo({ name, ...record }, user.id) ? name : user.name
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
    nameFor,
    setName(name: string) {
      const chosen = name.trim().slice(0, MAX_NAME_LENGTH).trim()
      const record = read()
      if (chosen && chosen !== record.name) write({ ...record, name: chosen, isNameNew: true })
    },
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
