import { Hono } from "hono"
import { getConnInfo } from "hono/bun"
import { posthog } from "../../analytics/PostHogClient"
import {
  existsInCache,
  readTranspiledCache,
  shouldCache,
  writeTranspiledCache,
} from "../../cache/cacheUtils"
import { env } from "../../env"
import { restoreBlockIds, standardizeBlockIds } from "../../transpile/standardizeBlockIds"
import { RequestError, TranspilationStatus } from "./Status"
import { transpile } from "../../transpile/transpile"
import { transpileOnPlayground } from "../../transpile/transpileOnPlayground"
import { ResultDTO } from "./ResultDTO"
import { getAuth } from "@hono/clerk-auth"

const app = new Hono()

app.post("/kt/js", async c => {
  const startTime = Date.now()
  const body = await c.req.json().catch(() => null)
  const auth = getAuth(c)

  if (env.TRANSPILE_REQUIRE_AUTH && !auth?.userId) {
    c.status(401)
    return c.json(ResultDTO.error(RequestError.Unauthorized))
  }

  if (!body || typeof body.kotlinCode !== "string" || !body.kotlinCode) {
    c.status(400)
    return c.json(ResultDTO.error(TranspilationStatus.EmptyInput))
  }
  const { code, ids: standardizedBlockIds } = standardizeBlockIds(body.kotlinCode)
  const includeCoroutineLib = body.includeCoroutineLib !== false
  const generateSourceMap = body.generateSourceMap === true
  const entrypoint =
    typeof body.entrypoint === "string" && body.entrypoint ? body.entrypoint : "main"

  const ipHash = Bun.hash(getConnInfo(c).remote.address ?? "").toString() ?? "anynomous"
  // todo use same session id / user id in frontend and here https://posthog.com/questions/getting-current-session-id-or-recording-link
  const inputID = [code, generateSourceMap ? "sourcemap" : "", entrypoint, includeCoroutineLib]

  const cached =
    env.CACHE_ENABLED && (await existsInCache(inputID)) ? await readTranspiledCache(inputID) : null
  // a cache entry can vanish between the check and the read (pruning), then transpile normally
  if (cached && cached.status !== TranspilationStatus.CacheError) {
    posthog.capture({
      distinctId: ipHash,
      event: "transpile_request",
      properties: {
        result: "cached",
        code: code,
        time: Date.now() - startTime,
        server: env.POSTHOG_IDENTIFIER,
      },
    })

    return c.json(cached.postProcess(code => restoreBlockIds(code, standardizedBlockIds)))
  }

  const dto = ResultDTO.fromTranspilationResult(
    env.TRANSPILATION_BACKEND === "KUTE"
      ? await transpile(code, entrypoint, includeCoroutineLib, generateSourceMap)
      : await transpileOnPlayground(code, entrypoint)
  )
  if (shouldCache(dto.status)) await writeTranspiledCache(inputID, dto)

  posthog.capture({
    distinctId: ipHash,
    event: "transpile_request",
    properties: {
      result: dto.status,
      code: code,
      message: dto.message,
      time: Date.now() - startTime,
      server: env.POSTHOG_IDENTIFIER,
    },
  })

  dto.postProcess(code => restoreBlockIds(code, standardizedBlockIds))
  return c.json(dto)
})

export default app
