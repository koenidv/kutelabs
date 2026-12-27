/**
 * Pure logic of the lesson progress: what was completed locally and remotely, and how both sides
 * are merged. Nothing in here may throw because of the network or the storage: progress made on
 * this device must always work, even when the API or the login does not.
 */

export type StorageLike = Pick<Storage, "getItem" | "setItem">

export type ProgressDeps = {
  storage: StorageLike
  fetch: (input: string, init?: RequestInit) => Promise<Response>
  /** Resolves the auth token, or null when signed out or the login is not available */
  getToken: () => Promise<string | null>
  apiBaseUrl: string
}

export const LOCAL_KEY = "completedChallenges"

/** Merges lists of ids without duplicates, keeping the order of first appearance */
export function mergeProgress(...lists: (readonly unknown[] | null | undefined)[]): string[] {
  const merged = new Set<string>()
  for (const list of lists)
    for (const id of list ?? []) if (typeof id === "string" && id.length > 0) merged.add(id)
  return [...merged]
}

/** Reads the ids from an API response: `{completedIds: string[]}` (and the older list of objects) */
export function parseCompletedIds(json: unknown): string[] {
  if (Array.isArray(json))
    return mergeProgress(
      json.map(it => (typeof it === "string" ? it : (it as { challengeId?: unknown })?.challengeId))
    )
  const ids = (json as { completedIds?: unknown } | null)?.completedIds
  return Array.isArray(ids) ? mergeProgress(ids) : []
}

export function readLocalProgress(storage: StorageLike): string[] {
  try {
    return mergeProgress(JSON.parse(storage.getItem(LOCAL_KEY) || "[]"))
  } catch {
    return []
  }
}

export function writeLocalProgress(storage: StorageLike, ...lists: string[][]): string[] {
  const merged = mergeProgress(readLocalProgress(storage), ...lists)
  try {
    storage.setItem(LOCAL_KEY, JSON.stringify(merged))
  } catch (e) {
    console.warn("Could not save progress on this device", e)
  }
  return merged
}

export function createProgress(deps: ProgressDeps) {
  const headers = (token: string) => ({
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  })

  /** Sends all given ids and returns everything the server knows afterwards, or null on failure */
  async function push(token: string, ids: string[]): Promise<string[] | null> {
    try {
      const res = await deps.fetch(`${deps.apiBaseUrl}/user/challenge/completed/bulk`, {
        method: "post",
        headers: headers(token),
        body: JSON.stringify({ challengeIds: ids }),
      })
      if (!res.ok) return null
      return parseCompletedIds(await res.json())
    } catch (e) {
      console.warn("Could not sync progress", e)
      return null
    }
  }

  async function pull(token: string): Promise<string[] | null> {
    try {
      const res = await deps.fetch(`${deps.apiBaseUrl}/user/challenge/completed`, {
        method: "get",
        headers: headers(token),
      })
      if (!res.ok) return null
      return parseCompletedIds(await res.json())
    } catch (e) {
      console.warn("Could not load progress", e)
      return null
    }
  }

  async function token(): Promise<string | null> {
    try {
      return await deps.getToken()
    } catch {
      return null
    }
  }

  /**
   * Everything completed, locally and remotely, merged. Whatever is only known on one side is
   * handed to the other. Falls back to the local list if the remote side fails.
   */
  async function getCompleted(): Promise<string[]> {
    const local = readLocalProgress(deps.storage)
    const t = await token()
    if (!t) return local
    const remote = await pull(t)
    if (!remote) return local
    const merged = mergeProgress(local, remote)
    writeLocalProgress(deps.storage, merged)
    if (local.some(id => !remote.includes(id))) await push(t, merged)
    return merged
  }

  async function isCompleted(id: string): Promise<boolean> {
    if (readLocalProgress(deps.storage).includes(id)) return true
    return (await getCompleted()).includes(id)
  }

  /** Always saves locally first; then syncs when signed in. Never throws. */
  async function markCompleted(id: string): Promise<void> {
    const local = writeLocalProgress(deps.storage, [id])
    const t = await token()
    if (!t) return
    const remote = await push(t, local)
    if (remote) writeLocalProgress(deps.storage, remote)
  }

  return { getCompleted, isCompleted, markCompleted }
}
