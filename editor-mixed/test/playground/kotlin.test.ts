import { SandboxCallbacks, SandboxTestRunner } from "@kutelabs/client-runner/src"
import { KtCompiler } from "@kutelabs/editor-mixed/src/compile/KtCompiler"
import { transpileOnPlayground } from "@kutelabs/server/src/transpile/transpileOnPlayground"
import { describe, expect, test } from "bun:test"
import { compileWith, kotlin } from "../unit/compile/program"
import { programs } from "../unit/compile/programs"

/**
 * Compiles all test programs with the real Kotlin compiler and compares what they print.
 * This needs the public Kotlin Playground, so it only runs with KOTLIN_PLAYGROUND=1
 */
describe.skipIf(!process.env["KOTLIN_PLAYGROUND"])("Kotlin compiler", () => {
  async function runKotlin(code: string) {
    const result: any = await transpileOnPlayground(code, "main")
    if (!result.transpiled) throw new Error(`${JSON.stringify(result)}\n${code}`)
    const logs: string[] = []
    let error: string | undefined
    const runner = new SandboxTestRunner(
      [{ args: [[]], run: {} }],
      () => {},
      (_, message) => (error = message),
      it => (error = it.message)
    )
    await runner.execute(result.transpiled, {
      argNames: [],
      entrypoint: result.entrypoint,
      timeout: 2000,
      executionDelay: 0,
      callbacks: new SandboxCallbacks({
        markBlock: () => {},
        console: { log: (it: any) => logs.push(String(it)) },
      }),
    })
    return { logs, error }
  }

  const printed = (prints: any[]) => prints.map(String)

  programs.forEach(it => {
    test(`executed: ${it.name}`, async () => {
      const { code } = await compileWith(new KtCompiler(), ...it.blocks)
      expect(await runKotlin(code)).toEqual({ logs: printed(it.prints), error: undefined })
    }, 30000)

    test(`readable: ${it.name}`, async () => {
      const code = (await kotlin(...it.blocks)).replace("fun main()", "@JsExport\nfun main()")
      expect(await runKotlin(`import kotlin.math.roundToInt\n${code}`)).toEqual({
        logs: printed(it.prints),
        error: undefined,
      })
    }, 30000)
  })
})
