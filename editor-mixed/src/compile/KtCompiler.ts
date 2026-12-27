import type { SandboxCallbacks } from "@kutelabs/client-runner/src"
import type { AnyBlock, Block } from "../blocks/Block"
import { BlockType } from "../blocks/configuration/BlockType"
import { DataType, isArrayType, kotlinType } from "../blocks/configuration/DataType"
import {
  DefinedExpression,
  DefinedExpressionData,
  fillTemplate,
} from "../blocks/configuration/DefinedExpression"
import { ConnectorRole } from "../connections/ConnectorRole"
import { LogicJunctionMode } from "../blocks/configuration/BlockData"
import { DefaultConnectors } from "../connections/DefaultConnectors"
import { BaseCompiler } from "./BaseCompiler"
import { kotlinReturnType, kotlinValue } from "./kotlinUtils"

/**
 * Compiles blocks to Kotlin code that will be transpiled to JavaScript and executed.
 * This includes highlighting and delays, see {@link KotlinWriter} for code that is meant to be read.
 *
 * To be able to wait for delays, functions are compiled to suspend functions. This only uses the coroutine support
 * built into Kotlin's standard library, so there is no need to include the coroutines library for transpilation.
 * JavaScript calls the entry function through an exported wrapper that returns a promise.
 */
export class KtCompiler extends BaseCompiler {
  declareImports(callbacks: SandboxCallbacks): string {
    const environment = Object.keys(callbacks.flattenedCallbacks())
      .filter(name => !name.startsWith("console."))
      .map(name => `@JsName("${name}")\nexternal fun ${name}(vararg args: Any?)`)
    return [
      "import kotlin.js.Promise",
      "import kotlin.coroutines.*",
      "import kotlin.math.roundToInt",
      '@JsName("requestWait")\nexternal fun requestWait(): Promise<Unit>',
      ...environment,
      "suspend fun nextStep() { suspendCoroutine<Unit> { next -> requestWait().then({ next.resume(Unit) }) } }",
      "fun <T> asPromise(block: suspend () -> T): Promise<T> = Promise { resolve, reject ->",
      "block.startCoroutine(Continuation(EmptyCoroutineContext) { it.fold(resolve, reject) })",
      "}",
    ].join("\n")
  }

  protected requestWait(): string {
    return "nextStep();"
  }

  addCode(codeByLang: Record<string, string>): string {
    return codeByLang["kt"] ?? ""
  }

  protected compileFunction(block: Block<BlockType.Function>): string {
    const { name, params } = block.data
    const isMain = block.data.isMain || name == "main"
    const returnType = kotlinReturnType(block, this.mutableLists)
    const declaredParams = params.map(it => `${it.name}: ${this.type(it.type)}`).join(", ")
    const ret = block.output
      ? `${this.step(block.output)}return ${this.compile(block.output)};\n`
      : ""

    // functions called from other blocks keep their name, so they can also be called from custom code
    const internalName = isMain ? `${name}Blocks` : name
    const compiled = `suspend fun ${internalName}(${declaredParams}): ${returnType} {\n${this.step(block)}${this.compile(block.inners[0] ?? null)}${ret}}`
    if (!isMain) return compiled

    // Kotlin's lists are not JavaScript arrays
    const args = params.map(it =>
      isArrayType(it.type)
        ? `(${it.name}.unsafeCast<Array<Any?>>().${this.mutableLists ? "toMutableList" : "toList"}() as ${this.type(it.type)})`
        : `${it.name}.unsafeCast<${this.type(it.type)}>()`
    )
    const toJs = returnType.includes("List<") ? ".toTypedArray()" : ""
    return `${compiled}
@JsExport
fun ${name}(${params.map(it => `${it.name}: dynamic`).join(", ")}): Promise<Any?> = asPromise { ${internalName}(${args.join(", ")})${toJs} }`
  }

  protected compileFunctionInvoke(block: Block<BlockType.FunctionInvoke>): string {
    return `${block.data.name}(${block.inputs.map(it => this.compile(it)).join(", ")})`
  }

  protected compileDefinedExpression(block: Block<BlockType.Expression>): string {
    const { kind, kt: template } = DefinedExpressionData[block.data.expression]
    if (block.data.expression === DefinedExpression.Join) return this.compileJoin(block)
    const compiled = fillTemplate(template, (index, simple) => {
      const input = this.compile(block.inputs[index])
      return simple ? `(${input})` : input
    })
    return kind === "value" ? compiled : `${compiled};\n${this.compile(block.after)}`
  }

  private compileJoin(block: AnyBlock): string {
    return `"${block.inputs.map(it => `\${${this.compile(it)}}`).join("")}"`
  }

  protected compileCustomExpression(block: Block<BlockType.Expression>): string {
    return `${block.data.customExpression?.get?.("kt") ?? ""}\n${this.compile(block.after)}`
  }

  protected compileValue(block: Block<BlockType.Value, any>): string {
    return kotlinValue(block.data.type, block.data.value, this.mutableLists)
  }

  protected compileVariable(block: Block<BlockType.Variable>): string {
    return block.data.name
  }

  protected compileVariableInit(block: Block<BlockType.VarInit, any>): string {
    const { name, type, mutable } = block.data
    const declaredType = type === DataType.Dynamic ? "" : `: ${this.type(type as DataType)}`
    return `${mutable ? "var" : "val"} ${name}${declaredType} = ${this.compile(block.inputs[0])};\n${this.compile(block.after)}`
  }

  protected compileVariableSet(block: Block<BlockType.VarSet>): string {
    const value = block.connectedBlocks.byConnector(block.connectors.inputExtensions[0])
    return `${this.compile(block.inners[0] ?? null)} ${block.data.mode} ${this.compile(value)};\n${this.compile(block.after)}`
  }

  protected compileLoop(block: Block<BlockType.Loop>): string {
    return `while (${this.compile(block.conditional)}) ${this.loopBody(block)}`
  }

  protected compileRepeat(block: Block<BlockType.Repeat>): string {
    // unlike in repeat, break and continue can be used in a for loop
    return `for (kuteRound in 1..${this.compile(block.inputs[0])}) ${this.loopBody(block)}`
  }

  protected compileForRange(block: Block<BlockType.ForRange>): string {
    const [from, to] = block.inputs.map(it => this.compile(it))
    return `for (${block.data.name} in ${from}..${to}) ${this.loopBody(block)}`
  }

  protected compileForEach(block: Block<BlockType.ForEach>): string {
    return `for (${block.data.name} in ${this.compile(block.inputs[0])}) ${this.loopBody(block)}`
  }

  protected compileConditional(block: Block<BlockType.Conditional>): string {
    const branch = (role: ConnectorRole) =>
      this.compile(
        block.connectedBlocks.byConnector(block.connectors.byRole(role).firstOrNull())
      )
    const otherwise = branch(ConnectorRole.If_False)
    return (
      `if (${this.compile(block.conditional)}) {\n${branch(ConnectorRole.If_True)}}` +
      (otherwise ? ` else {\n${otherwise}}` : "") +
      `\n${this.compile(block.after)}`
    )
  }

  protected compileLogicNot(block: Block<BlockType.LogicNot>): string {
    return `!(${this.compile(block.conditional)})`
  }

  protected compileLogicJunction(block: Block<BlockType.LogicJunction>): string {
    const operator = block.data.mode == LogicJunctionMode.And ? "&&" : "||"
    return `(${block.inputs.map(it => this.compile(it)).join(` ${operator} `)})`
  }

  protected compileLogicComparison(block: Block<BlockType.LogicComparison>): string {
    return `(${block.inputs.map(it => this.compile(it)).join(` ${block.data.mode} `)})`
  }

  protected compileMathOperation(block: Block<BlockType.MathOperation>): string {
    if (DefaultConnectors.getValueOrVariableType(block) === DataType.String)
      return this.compileJoin(block)
    return `(${block.inputs.map(it => this.compile(it)).join(` ${block.data.mode} `)})`
  }

  private type(type: DataType): string {
    return kotlinType(type, this.mutableLists)
  }
}
