import { SandboxCallbacks, SandboxTestRunner, TestResult } from "@kutelabs/client-runner/src"
import type { BaseCompiler } from "@kutelabs/editor-mixed/src/compile/BaseCompiler"
import { JsCompiler } from "@kutelabs/editor-mixed/src/compile/JsCompiler"
import { KtCompiler } from "@kutelabs/editor-mixed/src/compile/KtCompiler"
import { BlockType } from "@kutelabs/editor-mixed/src/blocks/configuration/BlockType"
import { DataType } from "@kutelabs/editor-mixed/src/blocks/configuration/DataType"
import { DefinedExpression } from "@kutelabs/editor-mixed/src/blocks/configuration/DefinedExpression"
import { BlockRegistry } from "@kutelabs/editor-mixed/src/registries/BlockRegistry"
import { ConnectorRegistry } from "@kutelabs/editor-mixed/src/registries/ConnectorRegistry"
import { applyData } from "@kutelabs/editor-mixed/src/schema/schemaParser"
import { FunctionHelper } from "@kutelabs/editor-mixed/src/sideeffects/FunctionHelper"
import { VariableHelper } from "@kutelabs/editor-mixed/src/sideeffects/VariableHelper"
import { transpileOnPlayground } from "@kutelabs/server/src/transpile/transpileOnPlayground"
import { mkdirSync, rmdirSync } from "node:fs"
import { join } from "node:path"
import { tmpdir } from "node:os"

export type Challenge = any

export type Outcome = {
  /** All tests passed and nothing went wrong */
  passed: boolean
  /** Per test id: result and message, as the learner would see them */
  tests: Record<string, { result: string; message?: string; description: string }>
  logs: string[]
  /** Compile or runtime error, if any */
  error?: string
  /** Whether the Kotlin compiler was needed */
  usedKotlin: boolean
}

/** Same checks as Editor.hasCustomCode */
function hasCustomCode(blockRegistry: BlockRegistry): boolean {
  return [...blockRegistry._blocks.keys()].some(
    block =>
      !block.isInDrawer &&
      ((block.type == BlockType.Expression &&
        (block.data as any).expression == DefinedExpression.Custom) ||
        (block.type == BlockType.Value && (block.data as any).type == DataType.Dynamic))
  )
}

/** Loads blocks like the editor does, just without rendering them */
async function loadEditor(editor: { initialBlocks: any[]; initialDrawerBlocks?: any[] }) {
  ;(globalThis as any).window ??= { location: { hostname: "test" } }
  const connectorRegistry = new ConnectorRegistry()
  const blockRegistry = new BlockRegistry(connectorRegistry, () => {})
  const variables = new VariableHelper(blockRegistry, connectorRegistry, () => {})
  new FunctionHelper(blockRegistry, connectorRegistry, () => {}, variables)
  blockRegistry.clear()
  connectorRegistry.clear()
  applyData({ type: "mixed", ...editor } as any, blockRegistry, connectorRegistry)
  await new Promise(resolve => setTimeout(resolve, 5)) // registry events are asynchronous
  return blockRegistry
}

/** At most one request to the Kotlin Playground at a time, across all test processes */
async function withPlaygroundLock<T>(fn: () => Promise<T>): Promise<T> {
  const lock = join(tmpdir(), "kutelabs-playground.lock")
  const started = Date.now()
  for (;;) {
    try {
      mkdirSync(lock)
      break
    } catch {
      if (Date.now() - started > 10 * 60_000) throw new Error("Waited too long for the Playground lock")
      await new Promise(resolve => setTimeout(resolve, 300))
    }
  }
  try {
    return await fn()
  } finally {
    rmdirSync(lock)
  }
}

async function transpile(code: string, entrypoint: string) {
  return withPlaygroundLock(async () => {
    let result: any
    for (let attempt = 0; attempt < 3; attempt++) {
      result = await transpileOnPlayground(code, entrypoint)
      if (result.transpiled || result.status === "COMPILATION_ERROR" || result.transpilerHints) break
      await new Promise(resolve => setTimeout(resolve, 1500))
    }
    return result
  })
}

/** Parses tests like the app does */
function parseTests(tests: Challenge["tests"]) {
  return (tests ?? []).map((set: any) => ({
    ...set,
    run: Object.fromEntries(
      Object.entries(set.run).map(([id, test]: [string, any]) => [
        id,
        { ...test, function: eval(test.function) },
      ])
    ),
  }))
}

type Execution = { code: string; argNames: string[]; entrypoint: string }

async function execute(challenge: Challenge, execution: Execution): Promise<Outcome> {
  const logs: string[] = []
  const tests: Outcome["tests"] = {}
  const descriptions = Object.fromEntries(
    (challenge.tests ?? []).flatMap((set: any) =>
      Object.entries(set.run).map(([id, test]: [string, any]) => [id, test.description])
    )
  )
  let error: string | undefined
  const runner = new SandboxTestRunner(
    parseTests(challenge.tests),
    (id, result, message) => {
      tests[id] = { result, message, description: descriptions[id] }
    },
    (_, message) => (error ??= message),
    it => (error ??= it.message)
  )
  const callbacks = new SandboxCallbacks({
    markBlock: () => {},
    console: { log: (...it: any[]) => logs.push(it.map(String).join(" ")) },
    setUsername: () => {},
    confetti: () => {},
  } as any)
  await runner.execute(execution.code, {
    argNames: execution.argNames,
    entrypoint: execution.entrypoint,
    timeout: 5000,
    executionDelay: 0,
    callbacks,
  })
  const ids = Object.keys(descriptions)
  const passed =
    !error && ids.every(id => tests[id]?.result === TestResult.Passed) && ids.length > 0
  return { passed: passed || (!error && ids.length === 0), tests, logs, error, usedKotlin: false }
}

/** Mirrors MixedExecutionWrapper.run */
function pickLanguage(challenge: Challenge, customCode: boolean): "js" | "kt" {
  const language = challenge.environment?.language
  if (language === "js") return "js"
  if (language === "kt") return "kt"
  return customCode ? "kt" : "js"
}

export function languageOf(challenge: Challenge, blocks: any[]): Promise<"js" | "kt"> {
  return loadEditor({ initialBlocks: blocks }).then(it => pickLanguage(challenge, hasCustomCode(it)))
}

/**
 * Runs the blocks of a mixed lesson against its tests, the way the app does.
 * @param blocks the blocks in the workspace: the initial ones, or those of the solution
 * @param kotlin allow compiling Kotlin with the public Playground (needs a network)
 */
export async function runMixed(
  challenge: Challenge,
  blocks: any[],
  kotlin: boolean
): Promise<Outcome | "needs-kotlin"> {
  const editor = challenge.editor
  const registry = await loadEditor({
    initialBlocks: blocks,
    initialDrawerBlocks: blocks === editor.initialBlocks ? editor.initialDrawerBlocks : undefined,
  })
  const language = pickLanguage(challenge, hasCustomCode(registry))
  const compiler: BaseCompiler = language === "js" ? new JsCompiler() : new KtCompiler()
  if (language === "kt" && !kotlin) return "needs-kotlin"

  const callbacks = new SandboxCallbacks({
    markBlock: () => {},
    console: { log: () => {} },
    setUsername: () => {},
    confetti: () => {},
  } as any)
  const compiled = compiler.compileFromRoot(
    registry.root!,
    editor.mainFunction ?? "main",
    callbacks,
    editor.invisibleCode ?? {}
  )
  if (!compiled)
    return { passed: false, tests: {}, logs: [], error: "No function block", usedKotlin: false }
  if (language === "js") return execute(challenge, compiled)

  const transpiled: any = await transpile(compiled.code, compiled.entrypoint)
  if (!transpiled.transpiled) {
    return {
      passed: false,
      tests: {},
      logs: [],
      error: `Kotlin did not compile: ${transpiled.message ?? ""} ${JSON.stringify(transpiled.transpilerHints?.filter((it: any) => it.severity === "ERROR").map((it: any) => it.message))}`,
      usedKotlin: true,
    }
  }
  const outcome = await execute(challenge, {
    code: transpiled.transpiled,
    argNames: compiled.argNames,
    entrypoint: transpiled.entrypoint,
  })
  return { ...outcome, usedKotlin: true }
}

/** Runs a Kotlin code lesson. Always needs the compiler. */
export async function runCode(challenge: Challenge, code: string): Promise<Outcome> {
  const editor = challenge.editor
  const entrypoint = editor.entrypoint ?? "main"
  const transpiled: any = await transpile(
    `${editor.invisibleCode ?? ""}\n${code.replace(/^(\s*)fun /gm, "$1@JsExport\nfun ")}`,
    entrypoint
  )
  if (!transpiled.transpiled) {
    return {
      passed: false,
      tests: {},
      logs: [],
      error: `Kotlin did not compile: ${transpiled.message ?? ""} ${JSON.stringify(transpiled.transpilerHints?.filter((it: any) => it.severity === "ERROR").map((it: any) => it.message))}`,
      usedKotlin: true,
    }
  }
  const outcome = await execute(challenge, {
    code: transpiled.transpiled,
    argNames: editor.argnames ?? [],
    entrypoint: transpiled.entrypoint,
  })
  return { ...outcome, usedKotlin: true }
}
