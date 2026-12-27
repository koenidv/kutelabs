import type { AnyBlock, Block } from "../blocks/Block"
import type {
  BlockDataExpression,
  BlockDataFunctionReference,
  BlockDataLogicComparison,
  BlockDataLogicJunction,
  BlockDataMathOperation,
  BlockDataValue,
  BlockDataVariable,
  BlockDataVariableInit,
  BlockDataVariableSet,
} from "../blocks/configuration/BlockData"
import { LogicJunctionMode } from "../blocks/configuration/BlockData"
import { BlockType } from "../blocks/configuration/BlockType"
import { DataType, kotlinType } from "../blocks/configuration/DataType"
import {
  DefinedExpression,
  DefinedExpressionData,
  fillTemplate,
} from "../blocks/configuration/DefinedExpression"
import { changesLists } from "../blocks/changesLists"
import { returnedBlock } from "../blocks/returnedBlock"
import type { RootBlock } from "../blocks/RootBlock"
import { ConnectorRole } from "../connections/ConnectorRole"
import { DefaultConnectors } from "../connections/DefaultConnectors"
import { kotlinReturnType, kotlinValue } from "./kotlinUtils"

/** A line of Kotlin code and the block it was written for */
export type KotlinLine = { text: string; blockId: string | null }

/** Shown in place of blocks that still need to be connected */
export const KOTLIN_HOLE = "___"

const INDENT = "    "
/** Binding strength of operators, used to only add parentheses where they are needed */
const PRECEDENCE: Record<string, number> = {
  "||": 1,
  "&&": 2,
  "==": 3,
  "!=": 3,
  "<": 4,
  "<=": 4,
  ">": 4,
  ">=": 4,
  "+": 5,
  "-": 5,
  "*": 6,
  "/": 6,
  "%": 6,
  "!": 7,
}

/** Parts of a range need parentheses if they are comparisons, but not if they are calculations */
const RANGE_PRECEDENCE = 5
/** Anything with an operator needs parentheses */
const SIMPLE_PRECEDENCE = 8

function isJoin(block: AnyBlock): boolean {
  if (block.type === BlockType.Expression)
    return (block.data as BlockDataExpression).expression === DefinedExpression.Join
  return (
    block.type === BlockType.MathOperation &&
    DefaultConnectors.getValueOrVariableType(block) === DataType.String
  )
}

/** Checks for break or continue that belong to the loop around these blocks */
function hasLoopJump(first: AnyBlock | null): boolean {
  for (let block = first; block; block = block.after) {
    if (block.type === BlockType.Expression) {
      const { expression } = block.data as BlockDataExpression
      if (expression === DefinedExpression.Break || expression === DefinedExpression.Continue)
        return true
    }
    if (block.type === BlockType.Conditional && block.inners.some(hasLoopJump)) return true
  }
  return false
}

/**
 * Writes the Kotlin code a person would write for the blocks in the workspace.
 * Unlike the compilers, this works for unfinished programs and is only meant to be read.
 */
export class KotlinWriter {
  private lines: KotlinLine[] = []
  private mutableLists = false

  write(root: RootBlock): KotlinLine[] {
    this.lines = []
    const functions = root.blocks.filter(({ block }) => block.type == BlockType.Function)
    this.mutableLists = changesLists(functions.map(it => it.block))
    functions.forEach(({ block }, index) => {
      if (index > 0) this.lines.push({ text: "", blockId: null })
      this.writeFunction(block as Block<BlockType.Function>)
    })
    return this.lines
  }

  private add(block: AnyBlock, depth: number, text: string) {
    this.lines.push({ text: INDENT.repeat(depth) + text, blockId: block.id })
  }

  private writeFunction(block: Block<BlockType.Function>) {
    const params = block.data.params
      .map(it => `${it.name || KOTLIN_HOLE}: ${kotlinType(it.type, this.mutableLists)}`)
      .join(", ")
    this.add(
      block,
      0,
      `fun ${block.data.name || KOTLIN_HOLE}(${params})${this.returnType(block)} {`
    )
    this.writeStatements(block.inners[0] ?? null, 1)
    if (block.output) this.add(block.output, 1, `return ${this.expression(block.output)}`)
    this.add(block, 0, "}")
  }

  private returnType(block: Block<BlockType.Function>): string {
    const returned = returnedBlock(block)
    if (!returned) return ""
    // e.g. the result of a function that isn't finished
    if (DefaultConnectors.getValueOrVariableType(returned) == null) return `: ${KOTLIN_HOLE}`
    return `: ${kotlinReturnType(block, this.mutableLists)}`
  }

  private writeStatements(first: AnyBlock | null, depth: number) {
    for (let block = first; block; block = block.after) this.writeStatement(block, depth)
  }

  private writeStatement(block: AnyBlock, depth: number) {
    switch (block.type) {
      case BlockType.VarInit: {
        const { name, type, mutable } = block.data as BlockDataVariableInit<DataType>
        const declaredType =
          type === DataType.Dynamic ? "" : `: ${kotlinType(type, this.mutableLists)}`
        this.add(
          block,
          depth,
          `${mutable ? "var" : "val"} ${name || KOTLIN_HOLE}${declaredType} = ${this.expression(block.inputs[0])}`
        )
        break
      }
      case BlockType.VarSet: {
        const value = block.connectedBlocks.byConnector(block.connectors.inputExtensions[0])
        this.add(
          block,
          depth,
          `${this.expression(block.inners[0] ?? null)} ${(block.data as BlockDataVariableSet).mode} ${this.expression(value)}`
        )
        break
      }
      case BlockType.Loop:
        this.writeLoop(block, depth, `while (${this.expression(block.conditional)})`)
        break
      case BlockType.Repeat: {
        const count = this.expression(block.inputs[0])
        // break and continue can't be used within repeat
        this.writeLoop(
          block,
          depth,
          hasLoopJump(block.inners[0] ?? null)
            ? `for (round in 1..${this.expression(block.inputs[0], RANGE_PRECEDENCE)})`
            : `repeat(${count})`
        )
        break
      }
      case BlockType.ForRange: {
        const [from, to] = block.inputs.map(it => this.expression(it, RANGE_PRECEDENCE))
        const { name } = block.data as BlockDataVariableInit<DataType>
        this.writeLoop(block, depth, `for (${name} in ${from}..${to})`)
        break
      }
      case BlockType.ForEach: {
        const { name } = block.data as BlockDataVariableInit<DataType>
        this.writeLoop(block, depth, `for (${name} in ${this.expression(block.inputs[0])})`)
        break
      }
      case BlockType.Conditional:
        this.writeConditional(block, depth, "if")
        this.add(block, depth, "}")
        break
      case BlockType.Expression: {
        const { expression, customExpression } = block.data as BlockDataExpression
        if (expression == DefinedExpression.Custom) {
          const code = customExpression?.get?.("kt") ?? ""
          code.split("\n").forEach(line => this.add(block, depth, line.replace(/\t/g, INDENT)))
          break
        }
        this.add(block, depth, this.operation(block))
        break
      }
    }
  }

  private writeLoop(block: AnyBlock, depth: number, head: string) {
    this.add(block, depth, `${head} {`)
    this.writeStatements(block.inners[0] ?? null, depth + 1)
    this.add(block, depth, "}")
  }

  /** Writes a condition without the last closing bracket. An else branch with only another condition becomes "else if". */
  private writeConditional(block: AnyBlock, depth: number, keyword: string) {
    const branch = (role: ConnectorRole) =>
      block.connectedBlocks.byConnector(block.connectors.byRole(role).firstOrNull())
    this.add(block, depth, `${keyword} (${this.expression(block.conditional)}) {`)
    this.writeStatements(branch(ConnectorRole.If_True), depth + 1)

    if (block.connectors.byRole(ConnectorRole.If_False).length == 0) return
    const otherwise = branch(ConnectorRole.If_False)
    if (otherwise?.type === BlockType.Conditional && !otherwise.after) {
      this.writeConditional(otherwise, depth, "} else if")
    } else {
      this.add(block, depth, "} else {")
      this.writeStatements(otherwise, depth + 1)
    }
  }

  private operation(block: AnyBlock): string {
    const { expression } = block.data as BlockDataExpression
    if (expression === DefinedExpression.Join) return `"${this.templateParts(block)}"`
    return fillTemplate(DefinedExpressionData[expression].kt, (index, simple) =>
      this.expression(block.inputs[index] ?? null, simple ? SIMPLE_PRECEDENCE : 0)
    )
  }

  /** Content of a string template, text is included directly: "Hello $name!" */
  private templateParts(block: AnyBlock): string {
    const parts = block.inputs.map(it => {
      if (it && isJoin(it)) return this.templateParts(it)
      if (it?.type === BlockType.Value && (it.data as BlockDataValue<any>).type === DataType.String)
        return this.expression(it).slice(1, -1)
      const text = this.expression(it)
      return it?.type === BlockType.Variable ? `$${text}` : `\${${text}}`
    })
    return parts.reduce((text, part) => {
      // $name can't be followed by something that could be a part of the name
      const needsBraces = /\$[a-zA-Z_]\w*$/.test(text) && !/\\\$\w*$/.test(text) && /^\w/.test(part)
      return (needsBraces ? text.replace(/\$(\w+)$/, "\${$1}") : text) + part
    }, "")
  }

  private expression(block: AnyBlock | null, parentPrecedence = 0): string {
    if (!block) return KOTLIN_HOLE
    switch (block.type) {
      case BlockType.Value: {
        const { type, value } = block.data as BlockDataValue<any>
        const text = kotlinValue(type, value, this.mutableLists) || KOTLIN_HOLE
        const isNegative = text.startsWith("-") && parentPrecedence === SIMPLE_PRECEDENCE
        return isNegative ? `(${text})` : text
      }
      case BlockType.Expression:
        return this.operation(block)
      case BlockType.Variable:
        return (block.data as BlockDataVariable).name
      case BlockType.FunctionInvoke: {
        const args = block.inputs.map(it => this.expression(it)).join(", ")
        return `${(block.data as BlockDataFunctionReference).name}(${args})`
      }
      case BlockType.LogicNot:
        return `!${this.expression(block.conditional, PRECEDENCE["!"])}`
      case BlockType.LogicJunction: {
        const { mode } = block.data as BlockDataLogicJunction
        return this.binary(block, mode == LogicJunctionMode.And ? "&&" : "||", parentPrecedence)
      }
      case BlockType.LogicComparison:
        return this.binary(block, (block.data as BlockDataLogicComparison).mode, parentPrecedence)
      case BlockType.MathOperation:
        // text on the right of a number can't be added in Kotlin
        if (
          isJoin(block) &&
          DefaultConnectors.getValueOrVariableType(block.inputs[0]) !== DataType.String
        )
          return `"${this.templateParts(block)}"`
        return this.binary(block, (block.data as BlockDataMathOperation).mode, parentPrecedence)
      default:
        return KOTLIN_HOLE
    }
  }

  private binary(block: AnyBlock, operator: string, parentPrecedence: number): string {
    const precedence = PRECEDENCE[operator]
    // operators are left-associative, so equally strong operators on the right need parentheses
    const text = `${this.expression(block.inputs[0] ?? null, precedence)} ${operator} ${this.expression(block.inputs[1] ?? null, precedence + 1)}`
    return precedence < parentPrecedence ? `(${text})` : text
  }
}
