import type { AnyBlock } from "./Block"
import { BlockType, createsVariable } from "./configuration/BlockType"

export function blocksAreSimiliar(a: AnyBlock, b: AnyBlock): boolean {
  if (a.type != b.type) return false
  const aData = a.data as Record<string, unknown>
  const bData = b.data as Record<string, unknown>
  if (aData["name"] != bData["name"] && !createsVariable(a.type)) return false
  if (aData["type"] != bData["type"] && !createsVariable(a.type)) return false
  if (aData["expression"] != bData["expression"]) return false
  if (aData["customExpression"] != bData["customExpression"]) return false
  if (aData["editable"] != bData["editable"]) return false
  if (aData["editable"] === false && aData["value"] != bData["value"]) return false
  // the mode can be changed after a block was added, but e.g. = and += are offered separately if both are given
  if (aData["mode"] != bData["mode"]) return false
  // e.g. conditionals with and without else branch
  if (a.type == BlockType.Conditional && a.connectors.inners.length != b.connectors.inners.length)
    return false
  return true
}
