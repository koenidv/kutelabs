import { html, svg, type TemplateResult } from "lit"
import { Coordinates } from "../../util/Coordinates"
import type { BaseBlockRenderer } from "../BlockRenderers/BaseBlockRenderer"
import {
  BaseDrawerRenderer,
  type BlockCoordinateCount,
  type BlockSizeCount,
} from "./BaseDrawerRenderer"
import type { AnyBlock } from "../../blocks/Block"
import { BlockType } from "../../blocks/configuration/BlockType"

export class NeoDrawerRenderer extends BaseDrawerRenderer {
  override maxWidth: number = Infinity // blocks keep their size, the drawer is scaled instead
  itemGap = 32
  private contentWidth = 192

  /** Leaves enough space for the program on small screens */
  protected override scaleFor(contentWidth: number): number {
    const isSmall = typeof window !== "undefined" && window.innerWidth < 640
    return Math.min(0.85, (isSmall ? 150 : 230) / contentWidth)
  }

  protected override orderBlocks(
    blocks: { block: AnyBlock; count: number }[]
  ): { block: AnyBlock; count: number }[] {
    return blocks.sort(
      (a, b) =>
        Object.values(BlockType).indexOf(a.block.type) -
        Object.values(BlockType).indexOf(b.block.type)
    )
  }

  calculatePositions(blockSizes: BlockSizeCount[]): {
    positions: BlockCoordinateCount[]
    fullWidth: number
    fullHeight: number
  } {
    let nextY = this.itemGap + 2
    const positions = blockSizes.map(({ block, size, count }) => {
      const position = new Coordinates(18, nextY)
      nextY += size.fullHeight + this.itemGap
      return { block, position, count }
    })

    return {
      positions,
      // doesn't get smaller when blocks are used, so nothing moves while working
      fullWidth: this.contentWidth = blockSizes.reduce((acc, { size }) => Math.max(acc, size.fullWidth + 48), this.contentWidth),
      fullHeight: nextY,
    }
  }

  protected override measureAndSet(blocks: { block: AnyBlock; count: number }[]): BlockSizeCount[] {
    blocks.map(it => {
      const size = this.layouter.measureBlock(it.block)
      const fullHeight = size.fullHeight
      if (fullHeight % 16 == 0) {
        this.blockRegistry.setSize(it.block, size)
        return
      }
      const targetHeight = Math.ceil(fullHeight / 16) * 16
      size.heights = size.heights.map(it => ({
        prop: it.prop,
        value: (it.value * targetHeight) / fullHeight,
      }))
      this.blockRegistry.setSize(it.block, size)
    })
    return super.measureAndSet(blocks, true)
  }

  renderDrawer(
    blocks: BlockCoordinateCount[],
    _contentWidth: number,
    _contentHeight: number,
    renderBlock: typeof BaseBlockRenderer.prototype.renderBlock
  ): TemplateResult<2> {
    return svg`
      <rect x="-50%" y="-50%" width="200%" height="1000%" fill="url(#studs)" opacity="0.5" />

      ${blocks.map(
        (it, index) => svg`
          <g transform="translate(${it.position.x}, ${it.position.y})">
            ${renderBlock(it.block, Coordinates.zero, { tabindex: index, level: 0 })}
          </g>
        `
      )}
    `
  }

  protected renderExpandButton(expanded: boolean, toggle: (evt: Event) => void): TemplateResult<1> {
    const icon = expanded
      ? html`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
          <path
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="m14 5l-7 7l7 7" />
        </svg>`
      : html`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
          <path
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="m10 5l7 7l-7 7" />
        </svg>`

    return html`
      <div
        class="expand-collapse"
        @mousedown=${toggle}
        @touchstart=${toggle}
        @keydown=${(evt: KeyboardEvent) => {
          if (evt.key === "Enter" || evt.key === " ") toggle(evt)
        }}
        role="button"
        tabindex="0"
        aria-label=${expanded ? "Hide blocks" : "Show blocks"}>
        ${icon}
      </div>

      <style>
        .expand-collapse {
          margin-top: 0.5rem;
          margin-left: 0.5rem;
          height: 2.25rem;
          width: 2.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid black;
          background-color: #fdfcf8;
          box-shadow: 3px 3px 0 black;
          cursor: pointer;
        }
        .expand-collapse:hover {
          background-color: #ffe9a8;
        }
      </style>
    `
  }
}
