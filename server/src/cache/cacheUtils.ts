import { createHash } from "node:crypto"
import fs from "node:fs/promises"
import { join } from "node:path"
import { env } from "../env"
import { joinAndCreate } from "../fsUtils"
import { ResultDTO } from "../routes/transpile/ResultDTO"
import { RequestError, TranspilationStatus } from "../routes/transpile/Status"

const PRUNE_INTERVAL_MS = 10 * 60 * 1000
let lastPrune = 0

async function baseCacheDir() {
  return joinAndCreate(env.DATA_DIR, "cache", true)
}

function ttlMs() {
  return env.CACHE_TTL_HOURS * 60 * 60 * 1000
}

/** Inputs are code, so they are hashed. Cryptographic hash, because a collision would serve foreign code. */
export function cacheKey(inputOptions: unknown[]): string {
  return createHash("sha256").update(JSON.stringify(inputOptions)).digest("hex")
}

export function shouldCache(status: TranspilationStatus | RequestError) {
  if (!env.CACHE_ENABLED) return false
  return status === TranspilationStatus.Success || status === TranspilationStatus.CompilationError
}

/**
 * Write the transpiled code to cache
 * @param inputOptions this should include all relevant inputs that led to this output, i.e. code, sourcemap
 * @param output the transpiled code dto
 */
export async function writeTranspiledCache(inputOptions: unknown[], output: ResultDTO) {
  try {
    const dir = await baseCacheDir()
    const path = join(dir, cacheKey(inputOptions))
    // write and rename, so that readers never see half-written files
    const tmpPath = `${path}.${crypto.randomUUID()}.tmp`
    await fs.writeFile(tmpPath, output.cloneCached().toString(), { encoding: "utf-8" })
    await fs.rename(tmpPath, path)
    void pruneIfDue(dir)
  } catch (e) {
    console.error(e)
  }
}

/**
 * Check if the input is already in cache
 * @param inputOptions includes all options that would be used to write the code to cache
 */
export async function existsInCache(inputOptions: unknown[]) {
  try {
    const path = join(await baseCacheDir(), cacheKey(inputOptions))
    const stat = await fs.stat(path).catch(() => null)
    if (!stat) return false
    if (isExpired(stat.mtimeMs, Date.now(), ttlMs())) {
      await fs.rm(path, { force: true })
      return false
    }
    return true
  } catch (e) {
    console.error(e)
    return false
  }
}

/**
 * Read the transpiled code from cache
 * @param inputOptions includes all options that would be used to write the code to cache
 */
export async function readTranspiledCache(inputOptions: unknown[]): Promise<ResultDTO> {
  try {
    const cached = await fs.readFile(join(await baseCacheDir(), cacheKey(inputOptions)), {
      encoding: "utf-8",
    })
    return ResultDTO.fromJSON(cached)
  } catch (e) {
    console.error(e)
    return ResultDTO.error(TranspilationStatus.CacheError)
  }
}

export function isExpired(mtimeMs: number, now: number, ttl: number) {
  return now - mtimeMs > ttl
}

async function pruneIfDue(dir: string) {
  const now = Date.now()
  if (now - lastPrune < PRUNE_INTERVAL_MS) return
  lastPrune = now
  try {
    await pruneCache(dir, ttlMs(), env.CACHE_MAX_ENTRIES, now)
  } catch (e) {
    console.error("Failed to prune cache", e)
  }
}

/**
 * Deletes expired entries, then the oldest ones until at most maxEntries remain.
 * Leftover temp files from crashed writes are treated like entries, so they age out as well.
 * @returns the number of deleted files
 */
export async function pruneCache(
  dir: string,
  ttl: number,
  maxEntries: number,
  now = Date.now()
): Promise<number> {
  const entries: { path: string; mtimeMs: number }[] = []
  for (const name of await fs.readdir(dir)) {
    const path = join(dir, name)
    const stat = await fs.stat(path).catch(() => null)
    if (stat?.isFile()) entries.push({ path, mtimeMs: stat.mtimeMs })
  }

  const expired = entries.filter(it => isExpired(it.mtimeMs, now, ttl))
  const remaining = entries
    .filter(it => !isExpired(it.mtimeMs, now, ttl))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
  const overflow = remaining.slice(Math.max(0, maxEntries))

  const toDelete = [...expired, ...overflow]
  await Promise.all(toDelete.map(it => fs.rm(it.path, { force: true })))
  return toDelete.length
}
