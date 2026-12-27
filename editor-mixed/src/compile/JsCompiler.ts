import type { AnyBlock, Block } from "../blocks/Block"
import { LogicJunctionMode, MathOperation } from "../blocks/configuration/BlockData"
import { BlockType } from "../blocks/configuration/BlockType"
import { DataType } from "../blocks/configuration/DataType"
import { DefinedExpressionData, fillTemplate } from "../blocks/configuration/DefinedExpression"
import { ConnectorRole } from "../connections/ConnectorRole"
import { DefaultConnectors } from "../connections/DefaultConnectors"
import { BaseCompiler } from "./BaseCompiler"
import { JS_RUNTIME } from "./jsRuntime"

/**
 * Compiles blocks to JavaScript that behaves like the equivalent Kotlin code.
 */
export class JsCompiler extends BaseCompiler {
  declareImports(): string {
    return JS_RUNTIME
  }

  protected requestWait(): string {
    return "await requestWait();"
  }

  addCode(codeByLang: Record<string, string>): string {
    return codeByLang["js"] ?? ""
  }

  protected compileFunction(block: Block<BlockType.Function>): string {
    const params = block.data.params.map(it => it.name).join(", ")
    const ret = block.output
      ? `${this.step(block.output)}return ${this.compile(block.output)};\n`
      : ""
    return `async function ${block.data.name}(${params}) {\n${this.step(block)}${this.compile(block.inners[0] ?? null)}${ret}}`
  }

  protected compileFunctionInvoke(block: Block<BlockType.FunctionInvoke>): string {
    return `(await ${block.data.name}(${block.inputs.map(it => this.compile(it)).join(", ")}))`
  }

  protected compileDefinedExpression(block: Block<BlockType.Expression>): string {
    const { kind, js: template } = DefinedExpressionData[block.data.expression]
    const compiled = fillTemplate(template, (index, simple) => {
      const input = this.compile(block.inputs[index])
      return simple ? `(${input})` : input
    })
    return kind === "value" ? compiled : `${compiled};\n${this.compile(block.after)}`
  }

  protected compileCustomExpression(block: Block<BlockType.Expression>): string {
    return `${block.data.customExpression?.get?.("js") ?? ""}\n${this.compile(block.after)}`
  }

  protected compileValue(block: Block<BlockType.Value, any>): string {
    const { type, value } = block.data
    switch (type) {
      case DataType.Dynamic:
        return String(value ?? "")
      case DataType.Int:
      case DataType.Float:
        return (Number(value) || 0).toString()
      case DataType.String:
        return JSON.stringify(value ?? "")
      case DataType.Boolean:
        return value == true ? "true" : "false"
      case DataType.IntArray:
      case DataType.FloatArray:
      case DataType.StringArray:
      case DataType.BooleanArray:
        return JSON.stringify(value ?? [])
      default:
        throw new Error(`Value type ${type} can't be compiled`)
    }
  }

  protected compileVariable(block: Block<BlockType.Variable>): string {
    return block.data.name
  }

  protected compileVariableInit(block: Block<BlockType.VarInit>): string {
    return `${block.data.mutable ? "let" : "const"} ${block.data.name} = ${this.compile(block.inputs[0])};\n${this.compile(block.after)}`
  }

  protected compileVariableSet(block: Block<BlockType.VarSet>): string {
    const value = block.connectedBlocks.byConnector(block.connectors.inputExtensions[0])
    return `${this.compile(block.inners[0] ?? null)} ${block.data.mode} ${this.compile(value)};\n${this.compile(block.after)}`
  }

  protected compileLoop(block: Block<BlockType.Loop>): string {
    return `while (${this.compile(block.conditional)}) ${this.loopBody(block)}`
  }

  protected compileRepeat(block: Block<BlockType.Repeat>): string {
    return this.countingLoop(block, "kute_round", "1", this.compile(block.inputs[0]))
  }

  protected compileForRange(block: Block<BlockType.ForRange>): string {
    const [from, to] = block.inputs.map(it => this.compile(it))
    return this.countingLoop(block, block.data.name, from, to)
  }

  private countingLoop(block: AnyBlock, name: string, from: string, to: string): string {
    // the end is only evaluated once, like for ranges in Kotlin
    return `for (let ${name} = ${from}, kute_end = ${to}; ${name} <= kute_end; ${name}++) ${this.loopBody(block)}`
  }

  protected compileForEach(block: Block<BlockType.ForEach>): string {
    return `for (const ${block.data.name} of kute.each(${this.compile(block.inputs[0])})) ${this.loopBody(block)}`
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
    const operator = { "==": "===", "!=": "!==" }[block.data.mode as string] ?? block.data.mode
    return `(${block.inputs.map(it => this.compile(it)).join(` ${operator} `)})`
  }

  protected compileMathOperation(block: Block<BlockType.MathOperation>): string {
    const [a, b] = block.inputs.map(it => this.compile(it))
    const type = DefaultConnectors.getValueOrVariableType(block)
    if (type === DataType.String) return `(kute.text(${a}) + kute.text(${b}))`
    if (type === DataType.Int && block.data.mode === MathOperation.Divide)
      return `kute.divide(${a}, ${b})`
    if (type === DataType.Int && block.data.mode === MathOperation.Modulo)
      return `kute.remainder(${a}, ${b})`
    return `(${a} ${block.data.mode} ${b})`
  }
}
