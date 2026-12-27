import { SandboxCallbacks, SandboxTestRunner } from "@kutelabs/client-runner/src"
import type { BaseCompiler } from "@kutelabs/editor-mixed/src/compile/BaseCompiler"
import { JsCompiler } from "@kutelabs/editor-mixed/src/compile/JsCompiler"
import { KotlinWriter } from "@kutelabs/editor-mixed/src/compile/KotlinWriter"
import { BlockRegistry } from "@kutelabs/editor-mixed/src/registries/BlockRegistry"
import { ConnectorRegistry } from "@kutelabs/editor-mixed/src/registries/ConnectorRegistry"
import { applyData } from "@kutelabs/editor-mixed/src/schema/schemaParser"
import { FunctionHelper } from "@kutelabs/editor-mixed/src/sideeffects/FunctionHelper"
import { VariableHelper } from "@kutelabs/editor-mixed/src/sideeffects/VariableHelper"

type B = { type: string; [key: string]: any }

const connect = (on: string, block?: B) => ({ on, ...block })
const inputs = (values: B[], on = "input") => values.map(it => connect(on, it))

/** Chains blocks, so each one follows the previous one */
export const steps = (...blocks: B[]): B => {
  const [first, ...rest] = blocks
  if (rest.length === 0) return first
  return {
    ...first,
    connectedBlocks: [...(first["connectedBlocks"] ?? []), connect("after", steps(...rest))],
  }
}

export const value = (it: any, type?: string): B => ({
  type: "value",
  data: {
    type:
      type ??
      (typeof it === "string" ? "string" : typeof it === "boolean" ? "boolean" : Array.isArray(it) ? "array<int>" : "int"),
    value: it,
  },
})
export const variable = (name: string): B => ({ type: "variable", data: { name } })
export const create = (name: string, type: string, it: B, mutable = true): B => ({
  type: "variable_init",
  data: { name, type, mutable },
  connectedBlocks: inputs([it]),
})
export const set = (name: string, it: B, mode?: string): B => ({
  type: "variable_set",
  data: mode ? { mode } : undefined,
  connectedBlocks: [connect("inner", variable(name)), connect("input", it)],
})
export const op = (expression: string, ...values: B[]): B => ({
  type: "expression",
  data: { expression },
  connectedBlocks: inputs(values),
})
export const print = (it: B) => op("Println", it)
export const math = (a: B, operator: string, b: B): B => ({
  type: "math_operation",
  data: { operator },
  connectedBlocks: inputs([a, b]),
})
export const compare = (a: B, mode: string, b: B): B => ({
  type: "logic_comparison",
  data: { mode },
  connectedBlocks: inputs([a, b], "comparisonInput"),
})
export const loopWhile = (condition: B, body: B): B => ({
  type: "loop",
  connectedBlocks: [connect("conditional", condition), connect("inner", body)],
})
export const repeat = (times: B, body: B): B => ({
  type: "repeat",
  connectedBlocks: [connect("input", times), connect("inner", body)],
})
export const forRange = (name: string, from: B, to: B, body: B): B => ({
  type: "for_range",
  data: { name },
  connectedBlocks: [...inputs([from, to]), connect("inner", body)],
})
export const forEach = (name: string, list: B, body: B): B => ({
  type: "for_each",
  data: { name },
  connectedBlocks: [connect("input", list), connect("inner", body)],
})
export const when = (condition: B, then: B, otherwise?: B): B => ({
  type: "conditional",
  elsebranch: otherwise !== undefined,
  connectedBlocks: [
    connect("conditional", condition),
    connect("ifTrue", then),
    ...(otherwise ? [connect("ifFalse", otherwise)] : []),
  ],
})
export const call = (name: string, ...args: B[]): B => ({
  type: "function_invoke",
  data: { name },
  connectedBlocks: inputs(args),
})
export const fun = (
  name: string,
  body: B | null,
  options: { params?: { name: string; type: string }[]; output?: B } = {}
): B => ({
  type: "function",
  data: { name, params: options.params ?? [] },
  connectedBlocks: [
    ...(body ? [connect("inner", body)] : []),
    ...(options.output ? [connect("output", options.output)] : []),
  ],
})

/** Loads blocks like the editor does, just without rendering them */
export async function load(...functions: B[]) {
  ;(globalThis as any).window ??= { location: { hostname: "test" } }
  const connectorRegistry = new ConnectorRegistry()
  const blockRegistry = new BlockRegistry(connectorRegistry, () => {})
  const variables = new VariableHelper(blockRegistry, connectorRegistry, () => {})
  new FunctionHelper(blockRegistry, connectorRegistry, () => {}, variables)
  blockRegistry.clear()
  connectorRegistry.clear()
  applyData(
    {
      type: "mixed",
      initialDrawerBlocks: [],
      initialBlocks: functions.map(block => ({ block, coordinates: { x: 0, y: 0 } })),
    } as any,
    blockRegistry,
    connectorRegistry
  )
  await new Promise(resolve => setTimeout(resolve, 5)) // registry events are asynchronous
  return { blockRegistry, connectorRegistry, variables }
}

export async function compileWith(compiler: BaseCompiler, ...functions: B[]) {
  const { blockRegistry } = await load(...functions)
  return compiler.compileFromRoot(blockRegistry.root!, "main", new SandboxCallbacks({ markBlock: () => {} }), {})!
}

export async function kotlin(...functions: B[]): Promise<string> {
  const { blockRegistry } = await load(...functions)
  return new KotlinWriter()
    .write(blockRegistry.root!)
    .map(it => it.text)
    .join("\n")
}

/** Runs a program and returns everything that was printed */
export async function run(...functions: B[]) {
  const { code, argNames } = await compileWith(new JsCompiler(), ...functions)
  const logs: any[] = []
  let result: any
  let error: string | undefined
  const runner = new SandboxTestRunner(
    [
      {
        args: [[]],
        run: { a: { description: "", function: it => ((result = it.result), true) } },
      },
    ],
    () => {},
    (_, message) => (error = message),
    it => (error = it.message)
  )
  await runner.execute(code, {
    argNames,
    entrypoint: "main",
    timeout: 1000,
    executionDelay: 0,
    callbacks: new SandboxCallbacks({
      markBlock: () => {},
      console: { log: (it: any) => logs.push(it) },
    }),
  })
  return { logs, result, error }
}
