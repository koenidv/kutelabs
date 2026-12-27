import type { SandboxCallbacks } from "@kutelabs/client-runner/src"
import type { AnyBlock, Block } from "../blocks/Block"
import type { BlockDataExpression } from "../blocks/configuration/BlockData"
import { BlockType } from "../blocks/configuration/BlockType"
import { DefinedExpression } from "../blocks/configuration/DefinedExpression"
import type { RootBlock } from "../blocks/RootBlock"
import { changesLists } from "../blocks/changesLists"
import { ConnectorRole } from "../connections/ConnectorRole"

export type CompilationResult = {
  code: string
  entrypoint: string
  argNames: string[]
}

export abstract class BaseCompiler {
  /** Kotlin needs a different type for lists that are changed anywhere in the program */
  protected mutableLists = false

  compileFromRoot(
    root: RootBlock,
    entrypoint: string,
    callbacks: SandboxCallbacks,
    invisibleCode: Record<string, string>
  ): CompilationResult | null {
    const functionBlocks = root.blocks.filter(({ block }) => block.type == BlockType.Function)
    if (functionBlocks.length == 0) return null
    this.mutableLists = changesLists(functionBlocks.map(it => it.block))

    let code =
      this.declareImports(callbacks) +
      "\n" +
      functionBlocks.map(it => this.compile(it.block)).join("\n") +
      "\n" +
      this.addCode(invisibleCode)

    const argNames = this.getArgNames(
      functionBlocks.map(it => it.block as Block<BlockType.Function>),
      entrypoint
    )
    
    return { code, entrypoint, argNames }
  }

  compile(block: AnyBlock | null): string {
    if (block == null) return ""
    const compiled = this.compileByBlockType(block)
    const isStatement = block.connectors.before?.role == ConnectorRole.Default
    return isStatement ? this.step(block) + compiled : compiled
  }

  protected getArgNames(functionBlocks: Block<BlockType.Function>[], entrypoint: string): string[] {
    const entrypointBlock = functionBlocks.find(it => it.data.name == entrypoint)
    if (!entrypointBlock) {
      console.error(`No block for entrypoint ${entrypoint} found; argnames will be empty`)
      return []
    }
    return entrypointBlock.data.params.map(it => it.name)
  }

  protected compileByBlockType(block: AnyBlock): string {
    switch (block.type) {
      case BlockType.Expression:
        return (block.data as BlockDataExpression).expression == DefinedExpression.Custom
          ? this.compileCustomExpression(block as Block<BlockType.Expression>)
          : this.compileDefinedExpression(block as Block<BlockType.Expression>)
      case BlockType.Function:
        return this.compileFunction(block as Block<BlockType.Function>)
      case BlockType.FunctionInvoke:
        return this.compileFunctionInvoke(block as Block<BlockType.FunctionInvoke>)
      case BlockType.Value:
        return this.compileValue(block as Block<BlockType.Value>)
      case BlockType.Variable:
        return this.compileVariable(block as Block<BlockType.Variable>)
      case BlockType.VarInit:
        return this.compileVariableInit(block as Block<BlockType.VarInit>)
      case BlockType.VarSet:
        return this.compileVariableSet(block as Block<BlockType.VarSet>)
      case BlockType.Loop:
        return this.compileLoop(block as Block<BlockType.Loop>)
      case BlockType.Repeat:
        return this.compileRepeat(block as Block<BlockType.Repeat>)
      case BlockType.ForRange:
        return this.compileForRange(block as Block<BlockType.ForRange>)
      case BlockType.ForEach:
        return this.compileForEach(block as Block<BlockType.ForEach>)
      case BlockType.Conditional:
        return this.compileConditional(block as Block<BlockType.Conditional>)
      case BlockType.LogicNot:
        return this.compileLogicNot(block as Block<BlockType.LogicNot>)
      case BlockType.LogicJunction:
        return this.compileLogicJunction(block as Block<BlockType.LogicJunction>)
      case BlockType.LogicComparison:
        return this.compileLogicComparison(block as Block<BlockType.LogicComparison>)
      case BlockType.MathOperation:
        return this.compileMathOperation(block as Block<BlockType.MathOperation>)
      default:
        throw new Error(`Block type ${block.type} is not implemented in base compiler`)
    }
  }

  /** Body of a loop. The loop itself is highlighted again after each round. */
  protected loopBody(block: AnyBlock): string {
    return `{\n${this.compile(block.inners[0] ?? null)}${this.step(block)}}\n${this.compile(block.after)}`
  }

  /** Highlight a block and wait for the execution delay */
  protected step(block: AnyBlock): string {
    return `markBlock("${block.id}");\n${this.requestWait()}\n`
  }

  /** Pause until the runner allows the next step */
  protected abstract requestWait(): string
  /** Declare any initial setup needed to run the remaining code */
  abstract declareImports(callbacks: SandboxCallbacks): string
  /** Add arbitrary code by language */
  abstract addCode(codeByLang: Record<string, string>): string
  protected abstract compileFunction(block: Block<BlockType.Function>): string
  protected abstract compileFunctionInvoke(block: Block<BlockType.FunctionInvoke>): string
  protected abstract compileDefinedExpression(block: Block<BlockType.Expression>): string
  protected abstract compileCustomExpression(block: Block<BlockType.Expression>): string
  protected abstract compileValue(block: Block<BlockType.Value>): string
  protected abstract compileVariable(block: Block<BlockType.Variable>): string
  protected abstract compileVariableInit(block: Block<BlockType.VarInit>): string
  protected abstract compileVariableSet(block: Block<BlockType.VarSet>): string
  protected abstract compileLoop(block: Block<BlockType.Loop>): string
  protected abstract compileRepeat(block: Block<BlockType.Repeat>): string
  protected abstract compileForRange(block: Block<BlockType.ForRange>): string
  protected abstract compileForEach(block: Block<BlockType.ForEach>): string
  protected abstract compileConditional(block: Block<BlockType.Conditional>): string
  protected abstract compileLogicNot(block: Block<BlockType.LogicNot>): string
  protected abstract compileLogicJunction(block: Block<BlockType.LogicJunction>): string
  protected abstract compileLogicComparison(block: Block<BlockType.LogicComparison>): string
  protected abstract compileMathOperation(block: Block<BlockType.MathOperation>): string
}
