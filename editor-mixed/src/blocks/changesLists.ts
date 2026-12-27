import type { AnyBlock } from "./Block"
import type { BlockDataExpression } from "./configuration/BlockData"
import { BlockType } from "./configuration/BlockType"
import { ListMutations } from "./configuration/DefinedExpression"

/** Checks if any list is changed within the blocks */
export function changesLists(blocks: AnyBlock[]): boolean {
  return blocks
    .flatMap(it => it.allConnectedRecursive)
    .some(
      it =>
        it.type === BlockType.Expression &&
        ListMutations.includes((it.data as BlockDataExpression).expression)
    )
}
