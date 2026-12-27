import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test"
import fs from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

const mockEnv: Record<string, any> = {
  CACHE_ENABLED: true,
  CACHE_TTL_HOURS: 1,
  CACHE_MAX_ENTRIES: 100,
}
mock.module("../../../src/env", () => ({ env: mockEnv }))
const cache = await import("../../../src/cache/cacheUtils")
const { ResultDTO } = await import("../../../src/routes/transpile/ResultDTO")
const { TranspilationStatus } = await import("../../../src/routes/transpile/Status")

const HOUR = 60 * 60 * 1000
let dir: string

async function touch(name: string, ageMs: number) {
  const path = join(dir, name)
  await fs.writeFile(path, "x")
  const t = new Date(Date.now() - ageMs)
  await fs.utimes(path, t, t)
}

beforeEach(async () => {
  dir = await fs.mkdtemp(join(tmpdir(), "kute-cache-test-"))
  mockEnv["DATA_DIR"] = dir
})
afterEach(() => fs.rm(dir, { recursive: true, force: true }))

describe("cacheKey", () => {
  test("is stable and distinguishes inputs", () => {
    expect(cache.cacheKey(["a", "b"])).toBe(cache.cacheKey(["a", "b"]))
    expect(cache.cacheKey(["a", "b"])).not.toBe(cache.cacheKey(["a", "c"]))
    // joining with a separator would make these equal
    expect(cache.cacheKey(["a,b", "c"])).not.toBe(cache.cacheKey(["a", "b,c"]))
  })
})

describe("pruneCache", () => {
  test("removes expired entries", async () => {
    await touch("old", 2 * HOUR)
    await touch("fresh", 1000)
    expect(await cache.pruneCache(dir, HOUR, 10)).toBe(1)
    expect(await fs.readdir(dir)).toEqual(["fresh"])
  })

  test("keeps the newest entries within the size bound", async () => {
    await touch("e1", 4000)
    await touch("e2", 3000)
    await touch("e3", 2000)
    await touch("e4", 1000)
    expect(await cache.pruneCache(dir, HOUR, 2)).toBe(2)
    expect((await fs.readdir(dir)).sort()).toEqual(["e3", "e4"])
  })

  test("empty directory", async () => {
    expect(await cache.pruneCache(dir, HOUR, 2)).toBe(0)
  })
})

describe("transpile cache", () => {
  const dto = () => ResultDTO.error(TranspilationStatus.CompilationError, "msg")

  test("write then read", async () => {
    await cache.writeTranspiledCache(["code", 1], dto())
    expect(await cache.existsInCache(["code", 1])).toBe(true)
    const read = await cache.readTranspiledCache(["code", 1])
    expect(read.status).toBe(TranspilationStatus.CompilationError)
    expect(read.cached).toBe(true)
    expect(await cache.existsInCache(["other"])).toBe(false)
  })

  test("expired entries are misses and get deleted", async () => {
    await cache.writeTranspiledCache(["code"], dto())
    const path = join(dir, "cache", cache.cacheKey(["code"]))
    const old = new Date(Date.now() - 2 * HOUR)
    await fs.utimes(path, old, old)
    expect(await cache.existsInCache(["code"])).toBe(false)
    expect(await fs.exists(path)).toBe(false)
  })

  test("only caches deterministic results", () => {
    expect(cache.shouldCache(TranspilationStatus.Success)).toBe(true)
    expect(cache.shouldCache(TranspilationStatus.Timeout)).toBe(false)
    expect(cache.shouldCache(TranspilationStatus.UnknownError)).toBe(false)
  })
})
