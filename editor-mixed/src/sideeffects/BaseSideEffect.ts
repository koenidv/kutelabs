import type { AnyBlock, Block } from "../blocks/Block"
import type { BlockDataByType } from "../blocks/configuration/BlockData"
import type { BlockType } from "../blocks/configuration/BlockType"
import type { BlockRInterface } from "../registries/BlockRInterface"
import type { ConnectorRInterface } from "../registries/ConnectorRInterface"
import type { DataType } from "../blocks/configuration/DataType"

export type TrackedData<
  Tracked extends Block<BlockType, DataType>,
  Usage extends AnyBlock,
  Additional = {}
> = BlockDataByType<
  Tracked extends Block<infer T, any> ? T : never,
  Tracked extends Block<BlockType.VarInit, infer D extends DataType> ? D : never
> & {
  drawerBlock?: AnyBlock
  usages: Usage[]
} & Additional

/**
 * Side Effects perform additional tasks when specific blocks are added to the workspace
 */
export abstract class BaseSideEffect<
  Tracked extends Block<BlockType, DataType>,
  Usage extends AnyBlock,
  Additional = {}
> {
  protected tracked = new Map<Tracked, TrackedData<Tracked, Usage, Additional>>()
  protected pendingUsages: Usage[] = [] // stores variables that are used before the init block is added to the workspace; this should only happen during block loading

  protected readonly blockRegistry: BlockRInterface
  protected readonly connectorRegistry: ConnectorRInterface
  protected readonly requestUpdate: () => void

  constructor(
    blockRegistry: BlockRInterface,
    connectorRegistry: ConnectorRInterface,
    requestUpdate: () => void
  ) {
    blockRegistry.on("workspaceAdded", ({ block }) => {
      // events arrive later: other blocks might have been loaded since, the old ones must not reserve their names
      if (blockRegistry.isRegistered(block)) this.onBlockAddedToWorkspace(block)
    })
    blockRegistry.on("workspaceRemoved", ({ block }) => this.onBlockRemovedFromWorkspace(block))
    blockRegistry.on("registeredClone", ({ block }) => this.onRegisteredClone(block))

    this.blockRegistry = blockRegistry
    this.connectorRegistry = connectorRegistry
    this.requestUpdate = requestUpdate
  }

  /** Forget everything about the current blocks, called before other blocks are loaded */
  public clear() {
    this.tracked.clear()
    this.pendingUsages = []
  }

  /**
   * Perform side-effect
   * Called when a block was added to the workspace
   * @param block block that was added to the workspace
   */
  protected abstract onBlockAddedToWorkspace(block: AnyBlock): void

  /**
   * Clean-up side-effect
   * Called when a block was removed from th workspace
   * @param block block that was removed from the workspace
   */
  protected abstract onBlockRemovedFromWorkspace(block: AnyBlock): void

  /**
   * Perform side-effect on new clones
   * Called when a block is cloned
   * @param block new clone
   */
  protected abstract onRegisteredClone(block: AnyBlock): void
}
