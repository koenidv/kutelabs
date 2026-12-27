import type { ResultDtoInterface } from "@kutelabs/server/src/routes/transpile/ResultDtoInterface"
import { PUBLIC_API_BASE_URL, PUBLIC_TRANSPILE_REQUIRE_AUTH } from "astro:env/client"
import { isSignedIn } from "../state/auth"

export async function transpileKtJs(
  abortController: AbortController,
  code: string,
  entrypoint: string,
  coroutineLib = true,
  generateSourceMap = false
): Promise<ResultDtoInterface | null> {
  if (PUBLIC_TRANSPILE_REQUIRE_AUTH && !(await isSignedIn()))
    throw new Error("Unauthorized: Transpilation is only allowed when authenticated")

  const res = await fetch(`${PUBLIC_API_BASE_URL}/transpile/kt/js`, {
    method: "post",
    credentials: PUBLIC_TRANSPILE_REQUIRE_AUTH ? "include" : "omit",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      kotlinCode: code,
      includeCoroutineLib: coroutineLib,
      generateSourceMap: generateSourceMap,
      entrypoint: entrypoint,
    }),
    signal: abortController.signal,
  })
  if (abortController.signal.aborted) throw abortController.signal.reason
  if (!res.ok) return null
  const json = await res.json()
  return json as ResultDtoInterface
}
