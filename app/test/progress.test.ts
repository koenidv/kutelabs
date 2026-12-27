import { describe, expect, test } from "bun:test"
import { createProgress, STORAGE_KEY, type StorageLike } from "../src/state/progress"

type User = { id: string; name: string }
const ada: User = { id: "ada", name: "Ada" }
const bob: User = { id: "bob", name: "Bob" }

/** A device that can be used by several people, and a server with their accounts */
function world() {
  const stored = new Map<string, string>()
  const storage: StorageLike = {
    getItem: key => stored.get(key) ?? null,
    setItem: (key, value) => void stored.set(key, value),
    removeItem: key => void stored.delete(key),
  }
  const state = {
    user: null as User | null,
    accounts: {} as Record<string, string[]>,
    online: true,
    requests: 0,
    names: {} as Record<string, string>,
    stored,
  }
  /** Each page load starts from what is stored */
  const openPage = () =>
    createProgress({
      storage: () => storage,
      getUser: async () =>
        state.user && { ...state.user, name: state.names[state.user.id] ?? state.user.name },
      saveName: async name => {
        if (!state.online) throw new TypeError("Failed to fetch")
        state.names[state.user!.id] = name
      },
      sync: async completed => {
        state.requests++
        if (!state.online) throw new TypeError("Failed to fetch")
        const { id } = state.user!
        return (state.accounts[id] = [...new Set([...(state.accounts[id] ?? []), ...completed])])
      },
    })
  return { state, storage, openPage }
}

describe("guests", () => {
  test("keep their progress and name on the device, without any request", async () => {
    const { state, openPage } = world()
    openPage().setName(" Kit ")
    await openPage().markCompleted("a")
    await openPage().markCompleted("a")
    expect(await openPage().getCompleted()).toEqual(["a"])
    expect(await openPage().isCompleted("a")).toBe(true)
    expect(await openPage().isCompleted("b")).toBe(false)
    expect(openPage().getName()).toBe("Kit")
    expect(state.requests).toBe(0)
  })

  test("take their progress along when they sign up", async () => {
    const { state, openPage } = world()
    await openPage().markCompleted("a")
    state.user = ada
    expect(await openPage().getCompleted()).toEqual(["a"])
    expect(state.accounts["ada"]).toEqual(["a"])
    expect(openPage().getName()).toBe("Ada")
  })
})

describe("accounts", () => {
  test("bring progress from other devices", async () => {
    const { state, openPage } = world()
    state.accounts["ada"] = ["x"]
    state.user = ada
    const page = openPage()
    expect(page.getLocal()).toEqual([])
    expect(await page.isCompleted("x")).toBe(true)
    expect(openPage().getLocal()).toEqual(["x"])
  })

  test("use the name chosen in the first lesson, on all devices", async () => {
    const { state, openPage } = world()
    openPage().setName("Kit")
    state.user = ada
    expect(openPage().nameFor(ada)).toBe("Kit")
    await openPage().getCompleted()
    expect(state.names["ada"]).toBe("Kit")
    expect(openPage().getName()).toBe("Kit")

    // changed on another device
    state.names["ada"] = "Kitty"
    await openPage().getCompleted()
    expect(openPage().getName()).toBe("Kitty")

    // and here, without a connection at first
    state.online = false
    openPage().setName("Flo")
    await openPage().getCompleted()
    expect(openPage().getName()).toBe("Flo")
    state.online = true
    await openPage().getCompleted()
    expect(state.names["ada"]).toBe("Flo")
  })

  test("don't get a name chosen by someone else", async () => {
    const { state, openPage } = world()
    state.user = ada
    await openPage().getCompleted()
    openPage().setName("Kit")
    state.user = bob
    expect(openPage().nameFor(bob)).toBe("Bob")
    await openPage().getCompleted()
    expect(openPage().getName()).toBe("Bob")
    expect(state.names).toEqual({})
  })

  test("catch up after being offline", async () => {
    const { state, openPage } = world()
    state.user = ada
    state.online = false
    await openPage().markCompleted("a")
    expect(await openPage().getCompleted()).toEqual(["a"])
    state.online = true
    await openPage().getCompleted()
    expect(state.accounts["ada"]).toEqual(["a"])
  })

  test("are never mixed when a device is shared", async () => {
    const { state, openPage } = world()
    state.user = ada
    await openPage().markCompleted("a")

    // without signing out, e.g. because the session has expired
    state.user = bob
    expect(await openPage().getCompleted()).toEqual([])
    expect(state.accounts).toEqual({ ada: ["a"], bob: [] })
    expect(openPage().getName()).toBe("Bob")

    openPage().forget()
    state.user = null
    expect(await openPage().getCompleted()).toEqual([])
    expect(openPage().getName()).toBeNull()
  })

  test("don't write to the device anymore after signing out during a request", async () => {
    const { state, openPage } = world()
    state.user = ada
    const page = openPage()
    const request = page.markCompleted("a")
    page.forget()
    await request
    state.user = null
    expect(openPage().getName()).toBeNull()
  })
})

describe("robustness", () => {
  test("broken data starts fresh", async () => {
    for (const broken of ["{", "null", "[]", '{"completed":3,"owner":4,"name":{}}']) {
      const { state, openPage } = world()
      state.stored.set(STORAGE_KEY, broken)
      expect(await openPage().getCompleted()).toEqual([])
      expect(await openPage().markCompleted("a")).toEqual(["a"])
    }
  })

  test("blocked storage and failing accounts don't throw", async () => {
    const page = createProgress({
      storage: () => {
        throw new Error("SecurityError")
      },
      getUser: async () => {
        throw new Error("offline")
      },
      sync: async it => it,
      saveName: async () => {},
    })
    await page.markCompleted("a")
    page.setName("Kit")
    page.forget()
    expect(await page.getCompleted()).toEqual([])
  })
})
