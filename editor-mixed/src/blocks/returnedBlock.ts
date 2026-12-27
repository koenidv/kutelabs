import type { AnyBlock, Block } from "./Block"
import type { BlockDataExpression } from "./configuration/BlockData"
import { BlockType } from "./configuration/BlockType"
import { DefinedExpression } from "./configuration/DefinedExpression"

/** Finds a value that is returned by a function, either at the end or from anywhere within it */
export function returnedBlock(block: Block<BlockType.Function>): AnyBlock | null {
  if (block.output) return block.output
  const earlyReturn = block.allConnectedRecursive.find(
    it =>
      it.type === BlockType.Expression &&
      (it.data as BlockDataExpression).expression === DefinedExpression.Return &&
      it.inputs[0]
  )
  return earlyReturn?.inputs[0] ?? null
}
