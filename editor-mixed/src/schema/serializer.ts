import type { AnyBlock } from "../blocks/Block"
import { BlockType } from "../blocks/configuration/BlockType"
import type { Connector } from "../connections/Connector"
import { ConnectorRole } from "../connections/ConnectorRole"
import { ConnectorType } from "../connections/ConnectorType"
import type { BlockRegistry } from "../registries/BlockRegistry"
import type { MixedContentEditorConfiguration } from "./editor"

/** Everything that can be changed by the user. This can be loaded instead of the initial configuration. */
export type EditorState = Pick<
  MixedContentEditorConfiguration,
  "initialBlocks" | "initialDrawerBlocks"
>

/**
 * Describes all blocks in the same format they are configured in
 * @param isGenerated checks for drawer blocks that will be added automatically when the blocks are loaded
 */
export function serialize(
  registry: BlockRegistry,
  isGenerated: (drawerBlock: AnyBlock) => boolean
): EditorState {
  return {
    initialBlocks: (registry.root?.blocks ?? []).map(({ block, position }) => ({
      block: serializeBlock(block),
      coordinates: { x: Math.round(position.x), y: Math.round(position.y) },
    })),
    initialDrawerBlocks: (registry.drawer?.blocks ?? [])
      .filter(({ block }) => !isGenerated(block))
      .map(({ block, count }) => ({ ...serializeBlock(block), count: count < 0 ? -1 : count })),
  } as EditorState
}

function serializeBlock(block: AnyBlock): Record<string, unknown> {
  const connectedBlocks = block.connectors.all
    .filter(connector => connector.isDownstream)
    .map(connector => {
      const connected = block.connectedBlocks.byConnector(connector)
      return { on: connectorName(block, connector), ...(connected && serializeBlock(connected)) }
    })
    // empty connectors are only relevant to keep the order of inputs
    .filter(it => "type" in it || it.on == "output" || /input/i.test(it.on))

  return {
    type: block.type,
    ...(block.data && { data: serializeData(block.data) }),
    ...(block.draggable ? {} : { draggable: false }),
    ...(block.type == BlockType.Conditional && {
      elsebranch: block.connectors.byRole(ConnectorRole.If_False).length > 0,
    }),
    ...(connectedBlocks.length > 0 && { connectedBlocks }),
  }
}

function serializeData(data: Record<string, any>): Record<string, unknown> {
  // references to helpers will be added again when the blocks are loaded
  const { variableHelper: _v, functionHelper: _f, isMain: _m, ...rest } = data
  const { customExpression, params } = rest as {
    customExpression?: Map<string, string>
    params?: { name: string; type: string }[]
  }
  return {
    ...rest,
    ...(customExpression && { customExpression: Object.fromEntries(customExpression) }),
    ...(params && { params: params.map(({ name, type }) => ({ name, type })) }),
  }
}

function connectorName(block: AnyBlock, connector: Connector): string {
  if (connector.type == ConnectorType.After) return "after"
  switch (connector.role) {
    case ConnectorRole.If_True:
      return "ifTrue"
    case ConnectorRole.If_False:
      return "ifFalse"
    case ConnectorRole.Conditional:
      return "conditional"
    case ConnectorRole.Output:
      return "output"
  }
  if (connector.type == ConnectorType.Inner) return "inner"
  if (block.type == BlockType.LogicJunction) return "conditionalInput"
  if (block.type == BlockType.LogicComparison) return "comparisonInput"
  return "input"
}
