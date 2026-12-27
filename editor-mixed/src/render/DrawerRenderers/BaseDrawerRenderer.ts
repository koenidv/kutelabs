import { html, nothing, type TemplateResult } from "lit"
import type { AnyBlock } from "../../blocks/Block"
import { BlockRegistry } from "../../registries/BlockRegistry"
import type { BlockAndCoordinates } from "../../util/Coordinates"
import type { BaseBlockRenderer } from "../BlockRenderers/BaseBlockRenderer"
import type { BaseLayouter } from "../Layouters/BaseLayouter"
import type { BlockAndSize } from "../SizeProps"
import { guard } from "lit/directives/guard.js"

export type BlockSizeCount = BlockAndSize & { count: number }
export type BlockCoordinateCount = BlockAndCoordinates & { count: number }

export abstract class BaseDrawerRenderer {
  protected readonly blockRegistry: BlockRegistry
  protected readonly layouter: BaseLayouter
  private readonly blockRenderer: BaseBlockRenderer
  private readonly requestUpdate: () => void

  private _enabled = true
  public set enabled(value: boolean) {
    this._enabled = value
  }

  protected expanded = true
  public setExpanded(value: boolean) {
    this.expanded = value
  }

  minWidth = 150
  maxWidth = 150

  /** Current width of the drawer in pixels */
  public width = 0

  constructor(
    blockRegistry: BlockRegistry,
    layouter: BaseLayouter,
    blockRenderer: BaseBlockRenderer,
    requestUpdate: () => void,
    enabled = true
  ) {
    this.blockRegistry = blockRegistry
    this.layouter = layouter
    this.blockRenderer = blockRenderer
    this.requestUpdate = requestUpdate
    this._enabled = enabled
  }

  public renderElement(): TemplateResult<1> | typeof nothing {
    if (!this._enabled || !this.blockRegistry.drawer) {
      this.width = 0
      return nothing
    }

    const blocks = this.blockRegistry.drawer.blocks

    return guard(
      [this.expanded, ...blocks.map(it => it.block.id + JSON.stringify(it.block.data) + it.count)],
      () => {
        const ordered = this.orderBlocks(blocks)
        const withSize = this.measureAndSet(ordered)
        const layout = this.positionAndSet(withSize)
        const contentWidth = Math.max(layout.fullWidth, this.minWidth)
        const scale = this.scaleFor(contentWidth)
        const width = this.expanded ? Math.round(contentWidth * scale) : 0
        this.width = width
        return html`
        ${
          this.expanded
            ? html`
                <div
                  id="drawer-container"
                  style="position: absolute; top: 0; left:0; bottom: 0; overflow: hidden auto; background: white; border-right: 2px solid black;">
                  <svg
                    id="drawer"
                    width="${width}"
                    height="${Math.ceil(layout.fullHeight * scale)}"
                    viewBox="0 0 ${contentWidth} ${layout.fullHeight}"
                    preserveAspectRatio="xMinYMin meet"
                    style="min-height: 100%; display: block; overflow: hidden;"
                    role="group"
                    aria-label="Available blocks">
                    ${this.renderDrawer(
                      layout.positions,
                      contentWidth,
                      layout.fullHeight,
                      this.blockRenderer.renderBlock.bind(this.blockRenderer)
                    )}
                  </svg>
                </div>
              `
            : nothing
        }

          ${guard(
            [this.expanded, width],
            () =>
              html`<div id="drawer-toggle" style="position: absolute; top: 0; left: ${width}px">
                ${this.renderExpandButton(this.expanded, (evt: Event) => {
                  if (evt.defaultPrevented) return
                  evt.preventDefault()
                  this.expanded = !this.expanded
                  this.requestUpdate()
                })}
              </div> `
          )}
        </div>
      `
      }
    ) as TemplateResult<1>
  }

  /** Scale of the blocks within the drawer */
  protected scaleFor(_contentWidth: number): number {
    return 1
  }

  protected measureAndSet(
    blocks: { block: AnyBlock; count: number }[],
    sizeComputed = false
  ): BlockSizeCount[] {
    return blocks.map(({ block, count }) => {
      const size = sizeComputed
        ? this.blockRegistry.getSize(block)
        : this.layouter.measureBlock(block)
      const fullWidth = size.fullWidth
      if (fullWidth > this.maxWidth) {
        size.widths = size.widths.map(it => ({
          prop: it.prop,
          value: (it.value * this.maxWidth) / fullWidth,
        }))
      }
      this.blockRegistry.setSize(block, size)
      return { block, size, count }
    })
  }

  private positionAndSet(blocks: BlockSizeCount[]): {
    positions: BlockCoordinateCount[]
    fullWidth: number
    fullHeight: number
  } {
    const calculated = this.calculatePositions(blocks)
    calculated.positions.forEach(it => {
      const registered = this.blockRegistry.setPosition(it.block, it.position)
      this.layouter.setConnectorPositions(registered)
    })
    return calculated
  }

  protected orderBlocks(
    blocks: { block: AnyBlock; count: number }[]
  ): { block: AnyBlock; count: number }[] {
    return blocks
  }

  protected abstract calculatePositions(blocks: BlockSizeCount[]): {
    positions: BlockCoordinateCount[]
    fullWidth: number
    fullHeight: number
  }

  protected abstract renderDrawer(
    blocks: BlockCoordinateCount[],
    contentWidth: number,
    contentHeight: number,
    renderBlock: typeof BaseBlockRenderer.prototype.renderBlock
  ): TemplateResult<2>

  protected abstract renderExpandButton(
    expanded: boolean,
    toggle: (evt: Event) => void
  ): TemplateResult<1>
}

export type DrawerRendererConstructorType = {
  new (
    blockRegistry: BlockRegistry,
    layouter: BaseLayouter,
    blockRenderer: BaseBlockRenderer,
    requestUpdate: () => void,
    enabled?: boolean
  ): BaseDrawerRenderer
}
