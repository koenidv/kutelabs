import { BLOCK_DEPTH } from "../blockDepth"
import { chamfer } from "../chamfer"
import { html, svg, type TemplateResult } from "lit"
import { Coordinates } from "../../util/Coordinates"
import type { BaseBlockRenderer } from "../BlockRenderers/BaseBlockRenderer"
import {
  BaseDrawerRenderer,
  type BlockCoordinateCount,
  type BlockSizeCount,
} from "./BaseDrawerRenderer"
import type { AnyBlock } from "../../blocks/Block"
import type { BlockDataFunction, BlockDataVariableInit } from "../../blocks/configuration/BlockData"
import { BlockType } from "../../blocks/configuration/BlockType"
import type { DataType } from "../../blocks/configuration/DataType"

export class NeoDrawerRenderer extends BaseDrawerRenderer {
  override maxWidth: number = Infinity // blocks keep their size, the drawer is scaled instead
  itemGap = 32
  private contentWidth = 192

  /** Leaves enough space for the program on small screens */
  protected override scaleFor(contentWidth: number): number {
    const isSmall = typeof window !== "undefined" && window.innerWidth < 640
    return Math.min(0.85, (isSmall ? 134 : 230) / contentWidth)
  }

  protected override orderBlocks(
    blocks: { block: AnyBlock; count: number }[]
  ): { block: AnyBlock; count: number }[] {
    const types = Object.values(BlockType)
    return blocks.sort(
      (a, b) =>
        types.indexOf(a.block.type) - types.indexOf(b.block.type) ||
        this.definedAt(a.block) - this.definedAt(b.block)
    )
  }

  /** Variables are listed in the order they're created in the program */
  private definedAt({ type, data }: AnyBlock): number {
    if (type != BlockType.Variable || !data || !("name" in data)) return 0
    for (const { block, globalPosition } of this.blockRegistry._blocks.values()) {
      if (block.isInDrawer || !block.data || !globalPosition) continue
      if (block.type == BlockType.Function) {
        const index = (block.data as BlockDataFunction).params.findIndex(it => it.name == data.name)
        if (index >= 0) return globalPosition.y + index / 100
      } else if (
        [BlockType.VarInit, BlockType.ForRange, BlockType.ForEach].includes(block.type) &&
        (block.data as BlockDataVariableInit<DataType>).name == data.name
      )
        return globalPosition.y
    }
    return 0
  }

  calculatePositions(blockSizes: BlockSizeCount[]): {
    positions: BlockCoordinateCount[]
    fullWidth: number
    fullHeight: number
  } {
    // the studs repeat every 16 pixels
    const x = 32 - BLOCK_DEPTH
    let nextY = this.itemGap - BLOCK_DEPTH
    const positions = blockSizes.map(({ block, size, count }) => {
      const position = new Coordinates(x, nextY)
      nextY += size.fullHeight + this.itemGap
      return { block, position, count }
    })

    return {
      positions,
      // doesn't get smaller when blocks are used, so nothing moves while working
      fullWidth: this.contentWidth = blockSizes.reduce((acc, { size }) => Math.max(acc, size.fullWidth + 56), this.contentWidth),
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
      <rect x="0" y="0" width="1000" height="6000" fill="url(#studs)" opacity="0.5" />

      ${blocks.map(
        it => svg`
          <g transform="translate(${it.position.x}, ${it.position.y})">
            ${renderBlock(it.block, Coordinates.zero)}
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
          --side: 4px;
          border: solid black;
          border-width: 2px 1px 1px 2px;
          background-color: #e7dbc0;
          box-shadow: ${chamfer};
          cursor: pointer;
          transition:
            transform 100ms ease-out,
            box-shadow 100ms ease-out;
        }
        .expand-collapse:focus-visible {
          outline: 3px solid #7a37ff;
          outline-offset: 2px;
        }
        .expand-collapse:hover {
          transform: translate(1px, 1px);
          --side: 3px;
        }
        .expand-collapse:active {
          transform: translate(3px, 3px);
          --side: 1px;
        }
      </style>
    `
  }
}
