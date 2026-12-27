import type { AnyBlock } from "../../blocks/Block"
import { BlockType } from "../../blocks/configuration/BlockType"
import type { Connector } from "../../connections/Connector"
import type { BlockRegistry } from "../../registries/BlockRegistry"
import type { AnyRegisteredBlock } from "../../registries/RegisteredBlock"
import { Coordinates } from "../../util/Coordinates"
import type { SizeProps } from "../SizeProps"

/** Space between separate stacks, so blocks don't look connected */
const STACK_GAP = 48

/**
 * The Layouter measures and positions blocks
 */
export abstract class BaseLayouter {
  blockRegistry: BlockRegistry

  constructor(blockRegistry: BlockRegistry) {
    this.blockRegistry = blockRegistry
  }

  //#region Measure block sizes

  /**
   * Measures all registered blocks, beginning from each leaf and working upstream
   * A block's size might be dependent on the size of its connected blocks
   */
  public measureSetAll() {
    for (const leaf of this.blockRegistry.leafs) {
      this.blockRegistry.setSize(leaf, this.measureBlock(leaf))
      this.measureSetUpstream(leaf)
    }
  }

  /**
   * Measures the next connected upstream block
   * The upstream block will only be measured if all downstream blocks are
   * already measured and valid, otherwise this will fail silently
   * @param from Measured block with a block connected upstream
   */
  protected measureSetUpstream(from: AnyBlock) {
    const upstream = from.upstream
    if (!upstream) throw new Error("Block has no upstream")
    if (upstream.type == BlockType.Root) return
    if (!this.blockRegistry.downstreamBlocksMeasuredAndValid(upstream)) return
    this.blockRegistry.setSize(upstream, this.measureBlock(upstream))
    this.measureSetUpstream(upstream)
  }

  /**
   * Accumulates the height of all blocks in an after-chain
   * @param block Block to start accumulating from
   * @returns Height of the stack from the block
   */
  protected getMeasuredStackHeight(block: AnyBlock): number {
    let height = this.blockRegistry.getSize(block).fullHeight
    let after = block.after
    while (after != null) {
      height += this.blockRegistry.getSize(after).fullHeight
      after = after.after
    }
    return height
  }

  /**
   * Measures a Block
   * @param block Block to measure
   * @returns Size of the block as @see{SizeProps}
   */
  abstract measureBlock(block: AnyBlock): SizeProps

  //#region Calculate positions

  /**
   * Calculates the global positions of all registered blocks, beginning from the root
   */
  public calculatePositionsFromRoot() {
    this.blockRegistry.root?.blocks.forEach(({ block, position }) => {
      this.setPositionsRecursive(block, position)
    })
  }

  /**
   * Makes sure that separate stacks don't cover each other
   * @param inColumn whether all stacks should be below each other, for narrow screens
   * @returns whether a stack was moved
   */
  public separateStacks(inColumn: boolean): boolean {
    const { root } = this.blockRegistry
    if (!root || root.blocks.length < 2) return false
    this.measureSetAll()
    this.calculatePositionsFromRoot()

    let moved = false
    const left = Math.min(...root.blocks.map(it => it.position.x))
    const placed: ReturnType<typeof this.stackArea>[] = []
    const inReadingOrder = root.blocks.sort(
      (a, b) => a.position.y - b.position.y || a.position.x - b.position.x
    )
    for (const { block, position } of inReadingOrder) {
      const area = this.stackArea(block)
      const width = area.right - area.x
      const height = area.bottom - area.y
      const x = inColumn ? left : area.x
      let y = area.y
      for (const other of placed.sort((a, b) => a.y - b.y)) {
        const isBeside = !inColumn && (x >= other.right || x + width <= other.x)
        if (!isBeside && y < other.bottom + STACK_GAP && y + height > other.y)
          y = other.bottom + STACK_GAP
      }
      placed.push({ x, y, right: x + width, bottom: y + height })
      if (x == position.x && y == position.y) continue
      root.setPosition(block, new Coordinates(x, y))
      moved = true
    }
    if (moved) this.calculatePositionsFromRoot()
    return moved
  }

  /** Area covered by a block and everything connected to it */
  private stackArea(block: AnyBlock) {
    const areas = block.allConnectedRecursive.map(it => {
      const { globalPosition, size } = this.blockRegistry.getRegistered(it)
      return { right: globalPosition.x + size.fullWidth, bottom: globalPosition.y + size.fullHeight }
    })
    const { x, y } = this.blockRegistry.getPosition(block)
    return {
      x,
      y,
      right: Math.max(...areas.map(it => it.right)),
      bottom: Math.max(...areas.map(it => it.bottom)),
    }
  }

  protected setPositionsRecursive(forBlock: AnyBlock, blockPosition: Coordinates) {
    const registered = this.blockRegistry.setPosition(forBlock, blockPosition)
    this.setConnectorPositions(registered)

    forBlock.downstreamWithConnectors.forEach(({ block: connectedBlock, connector }) => {
      const connectedSize = this.blockRegistry.getSize(connectedBlock)

      this.setPositionsRecursive(
        connectedBlock,
        this.calculateBlockPosition(connectedBlock, connectedSize, registered, connector)
      )
    })
  }

  setConnectorPositions(registeredBlock: AnyRegisteredBlock) {
    if (registeredBlock.size == null) throw new Error("Block size is not set")
    registeredBlock.block.connectors.all.forEach(connector => {
      const connectorOffset = this.calculateConnectorOffset(
        connector,
        registeredBlock.block,
        registeredBlock.globalPosition,
        registeredBlock.size!
      )
      connector.globalPosition = Coordinates.add(registeredBlock.globalPosition, connectorOffset)
    })
  }

  protected abstract calculateBlockPosition(
    block: AnyBlock,
    size: SizeProps,
    registeredParent: AnyRegisteredBlock,
    parentConnector: Connector
  ): Coordinates

  protected abstract calculateConnectorOffset(
    connector: Connector,
    block: AnyBlock,
    blockPosition: Coordinates,
    blockSize: SizeProps
  ): Coordinates
}

export type LayouterConstructorType = {
  new (blockRegistry: BlockRegistry): BaseLayouter
}
