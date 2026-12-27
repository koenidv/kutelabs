import { describe, expect, test } from "bun:test"
import {
  createProgress,
  LOCAL_KEY,
  mergeProgress,
  parseCompletedIds,
  readLocalProgress,
  type StorageLike,
} from "../src/state/progress"

function memoryStorage(initial: Record<string, string> = {}): StorageLike & {
  data: Record<string, string>
} {
  const data = { ...initial }
  return {
    data,
    getItem: key => data[key] ?? null,
    setItem: (key, value) => void (data[key] = value),
  }
}

function fakeApi(remoteIds: string[], opts: { fail?: boolean } = {}) {
  const calls: { url: string; method?: string; body?: any }[] = []
  const api = {
    remote: [...remoteIds],
    calls,
    fetch: async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(init.body as string) : undefined
      calls.push({ url, method: init?.method, body })
      if (opts.fail) throw new TypeError("Failed to fetch")
      if (url.endsWith("/bulk")) api.remote = [...new Set([...api.remote, ...body.challengeIds])]
      return new Response(JSON.stringify({ completedIds: api.remote }))
    },
  }
  return api
}

const setup = (
  local: string[],
  api: ReturnType<typeof fakeApi>,
  token: string | null = "token"
) => {
  const storage = memoryStorage(local.length ? { [LOCAL_KEY]: JSON.stringify(local) } : {})
  const progress = createProgress({
    storage,
    fetch: api.fetch,
    getToken: async () => token,
    apiBaseUrl: "http://api",
  })
  return { storage, progress }
}

describe("mergeProgress", () => {
  test("keeps both sides without duplicates", () => {
    expect(mergeProgress(["a", "b"], ["b", "c"])).toEqual(["a", "b", "c"])
  })
  test("ignores garbage", () => {
    expect(mergeProgress(["a", 3, null, "", undefined] as any, null, undefined)).toEqual(["a"])
  })
})

describe("parseCompletedIds", () => {
  test("reads the server response", () => {
    expect(parseCompletedIds({ completedIds: ["a", "b"] })).toEqual(["a", "b"])
  })
  test("tolerates the old list format and broken responses", () => {
    expect(parseCompletedIds([{ challengeId: "a" }, "b"])).toEqual(["a", "b"])
    expect(parseCompletedIds({ error: "Unauthorized" })).toEqual([])
    expect(parseCompletedIds(null)).toEqual([])
  })
})

describe("local progress", () => {
  test("survives corrupt storage", () => {
    expect(readLocalProgress(memoryStorage({ [LOCAL_KEY]: "{oops" }))).toEqual([])
  })
})

describe("progress sync", () => {
  test("merges local and remote without losing either", async () => {
    const api = fakeApi(["remote-1", "both"])
    const { progress, storage } = setup(["local-1", "both"], api)
    expect((await progress.getCompleted()).sort()).toEqual(["both", "local-1", "remote-1"])
    // local now knows the remote ones, and the remote got the local ones
    expect(readLocalProgress(storage).sort()).toEqual(["both", "local-1", "remote-1"])
    expect(api.remote.sort()).toEqual(["both", "local-1", "remote-1"])
  })

  test("does not push when the remote already has everything", async () => {
    const api = fakeApi(["a", "b"])
    const { progress } = setup(["a"], api)
    await progress.getCompleted()
    expect(api.calls.map(c => c.method)).toEqual(["get"])
  })

  test("is local only when signed out", async () => {
    const api = fakeApi(["remote"])
    const { progress } = setup(["local"], api, null)
    expect(await progress.getCompleted()).toEqual(["local"])
    await progress.markCompleted("new")
    expect(api.calls).toEqual([])
    expect(await progress.isCompleted("new")).toBe(true)
  })

  test("completing a challenge is saved locally and remotely", async () => {
    const api = fakeApi(["remote"])
    const { progress, storage } = setup(["local"], api)
    await progress.markCompleted("new")
    expect(api.remote.sort()).toEqual(["local", "new", "remote"])
    expect(readLocalProgress(storage).sort()).toEqual(["local", "new", "remote"])
  })

  test("API failures never break local progress", async () => {
    const api = fakeApi([], { fail: true })
    const { progress, storage } = setup(["local"], api)
    await progress.markCompleted("new")
    expect(readLocalProgress(storage)).toEqual(["local", "new"])
    expect(await progress.getCompleted()).toEqual(["local", "new"])
    expect(await progress.isCompleted("new")).toBe(true)
    expect(await progress.isCompleted("other")).toBe(false)
  })

  test("a rejected response is treated like a failure", async () => {
    const storage = memoryStorage({ [LOCAL_KEY]: '["a"]' })
    const progress = createProgress({
      storage,
      fetch: async () => new Response("nope", { status: 500 }),
      getToken: async () => "t",
      apiBaseUrl: "http://api",
    })
    expect(await progress.getCompleted()).toEqual(["a"])
    await progress.markCompleted("b")
    expect(readLocalProgress(storage)).toEqual(["a", "b"])
  })

  test("a failing token lookup means signed out", async () => {
    const storage = memoryStorage()
    const progress = createProgress({
      storage,
      fetch: async () => {
        throw new Error("must not be called")
      },
      getToken: async () => {
        throw new Error("clerk broke")
      },
      apiBaseUrl: "http://api",
    })
    await progress.markCompleted("a")
    expect(await progress.getCompleted()).toEqual(["a"])
  })

  test("a full or blocked storage does not throw", async () => {
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceeded")
      },
    }
    const progress = createProgress({
      storage,
      fetch: async () => new Response("{}"),
      getToken: async () => null,
      apiBaseUrl: "http://api",
    })
    await progress.markCompleted("a")
  })
})
