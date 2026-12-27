import type { AnyBlock } from "../blocks/Block"
import type { RootBlock } from "../blocks/RootBlock"
import { BlockType } from "../blocks/configuration/BlockType"
import { DefinedExpression } from "../blocks/configuration/DefinedExpression"

export type IncompleteBlock = { blockId: string; message: string }

/** Finds everything that would prevent the program from being compiled, in reading order */
export function findIncomplete(root: RootBlock): IncompleteBlock[] {
  return root.blocks
    .filter(({ block }) => block.type === BlockType.Function)
    .flatMap(({ block }) => check(block))
}

function check(block: AnyBlock): IncompleteBlock[] {
  const message = describeMissing(block)
  const connected = block.connectors.all
    .filter(it => it.isDownstream)
    .map(it => block.connectedBlocks.byConnector(it))
    .filter(it => it != null)
  // inputs and bodies are read before the following block
  const after = block.after
  const ordered = [...connected.filter(it => it !== after), ...(after ? [after] : [])]
  return [...(message ? [{ blockId: block.id, message }] : []), ...ordered.flatMap(check)]
}

function describeMissing(block: AnyBlock): string | null {
  const { connectors, connectedBlocks } = block
  const isEmpty = (connector: (typeof connectors.all)[number]) =>
    connectedBlocks.byConnector(connector) == null
  const name = block.data && "name" in block.data ? block.data.name : undefined

  if (name === "") return "This block needs a name."
  if (block.type === BlockType.VarSet && !block.inners[0])
    return "Which variable should be changed? Put a pink variable block inside."
  if (block.type === BlockType.Function && connectors.outputExtension) {
    if (isEmpty(connectors.outputExtension))
      return `${name} should return something. Connect a value next to "returns".`
    return null
  }
  if (
    [BlockType.Conditional, BlockType.Loop, BlockType.LogicNot].includes(block.type) &&
    !block.conditional
  )
    return "This block needs a condition, something that is true or false."

  // functions without a result can be left using an empty return
  if (
    block.type === BlockType.Expression &&
    (block.data as { expression: DefinedExpression }).expression === DefinedExpression.Return
  )
    return null

  const empty = connectors.inputExtensions.filter(isEmpty).length
  if (empty === 0) return null
  if (block.type === BlockType.VarInit) return `"${name}" is still empty. Connect a value to it.`
  if (empty === 1) return "Something is missing here. Connect a value to the empty spot."
  return `This block needs ${empty} more values.`
}
