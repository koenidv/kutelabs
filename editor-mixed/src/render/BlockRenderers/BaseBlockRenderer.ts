import { svg, type TemplateResult } from "lit"
import { guard } from "lit/directives/guard.js"
import type { AnyBlock } from "../../blocks/Block"
import { BlockType } from "../../blocks/configuration/BlockType"
import type { BlockRegistry } from "../../registries/BlockRegistry"
import type { AnyRegisteredBlock, RegisteredBlock } from "../../registries/RegisteredBlock"
import { Coordinates } from "../../util/Coordinates"
import type { BaseLayouter } from "../Layouters/BaseLayouter"
import type { BaseWidgetRenderer } from "../WidgetRenderers/BaseWidgetRenderer"
import type { BaseBlockInputRenderer } from "./BaseBlockInputRenderer"
import type { SvgResult } from "./BlockRendererTypes"
import { describeBlock } from "./describeBlock"
import { PropertiesBlockRenderer } from "./PropertiesBlockRenderer"

/**
 * The BlockRenderer is responsible for rendering blocks in the workspace.
 * It will also be called from other renderers to render blocks in different contexts.
 */
export abstract class BaseBlockRenderer extends PropertiesBlockRenderer {
  protected readonly blockRegistry: BlockRegistry
  private readonly layouter: BaseLayouter

  protected abstract readonly inputRenderer: BaseBlockInputRenderer

  /* relay scaling to input renderer */
  public override setWorkspaceScaleFactor(value: number, safariValue = value) {
    super.setWorkspaceScaleFactor(value, safariValue)
    this.inputRenderer.setWorkspaceScaleFactor(value, safariValue)
  }

  constructor(
    blockRegistry: BlockRegistry,
    layouter: BaseLayouter,
    setWidget: typeof BaseWidgetRenderer.prototype.setWidget,
    requestUpdate: () => void
  ) {
    super(setWidget, requestUpdate)
    this.blockRegistry = blockRegistry
    this.layouter = layouter
  }

  /**
   * Renders all blocks in the workspace
   * @returns List of an SVG template for each block
   */
  render(): TemplateResult<2>[] {
    this.init()
    return this.renderFromRoot()
  }

  /**
   * Measures and positions all blocks in the workspace for a complete rerender
   */
  protected init() {
    this.layouter.measureSetAll()
    this.layouter.calculatePositionsFromRoot()
  }

  //#region Render blocks

  /**
   * Renders all blocks, beginning from the root
   * @returns List of SVG templates for all blocks
   */
  protected renderFromRoot(): TemplateResult<2>[] {
    if (this.blockRegistry.root == null) throw new Error("Cannot render; root is not set")
    return this.blockRegistry.root.blocks.map(({ block, position }) =>
      this.renderBlock(block, position)
    )
  }

  /**
   * Render a block at a position relative to an upstream connected block
   * @param block Block to render
   * @param previousBlock Upstream connected block
   * @returns SVG template for block group
   */
  public renderBlock(
    block: AnyBlock,
    previousBlock: AnyBlock
  ): TemplateResult<2>
  /**
   * Render a block with an offset to its upstream block.
   * Use this to render Blocks from the root
   * @param block Block to render
   * @param translatePosition Offset to upstream block, i.e. will render at this position for root upstream
   * @returns SVG template for block group
   */
  public renderBlock(
    block: AnyBlock,
    translatePosition: Coordinates
  ): TemplateResult<2>
  /**
   * Renders a block with an offset to a reference block
   * @param block Block to render
   * @param ref Block or Coordinate Object to render the block relative to
   * @returns SVG template for block group
   */
  public renderBlock(
    block: AnyBlock,
    ref: AnyBlock | Coordinates
  ): TemplateResult<2> {
    return this.draggableContainer(
      block.id,
      this.determineRenderOffset(block, ref),
      block.draggable,
      () =>
        guard(
          [
            block.id,
            block.connectedBlocks.downstream.map(b => b.block.id),
            this.blockRegistry.getMarkedIds(),
            JSON.stringify(block.data),
          ],
          () =>
            this.renderBlockElement(
              this.blockRegistry.getRegistered(block),
              (next: AnyBlock) => this.renderBlock(next, block)
            )
        ) as TemplateResult<2>
    )
  }

  /**
   * Renders a block element and its connected blocks
   * @param registered registered block to render
   * @param renderConnected Function to render a connected block
   * @returns SVG template for block group
   *
   * Blocks are nested groups for screen readers, tab moves through them in the order they're rendered.
   */
  protected renderBlockElement(
    registered: AnyRegisteredBlock,
    renderConnected: (block: AnyBlock) => TemplateResult<2>
  ): TemplateResult<2> {
    const upstreamBlock = registered.block.upstream
    return svg`
    <g class="block-container block-${registered.block.type}"
      tabindex="0"
      role="group"
      aria-roledescription="block"
      aria-label=${describeBlock(registered.block)}
      aria-describedby="block-${registered.block.id}-desc"
      >
      ${this.renderContainer(registered)}
      ${this.renderContent(registered)}
      ${registered.block.downstreamWithConnectors.reverse().map(({ block }) => renderConnected(block))}
	  </g>
    <desc id="block-${registered.block.id}-desc">
      ${
        upstreamBlock && "drawerConnector" in upstreamBlock
          ? "In the drawer"
          : upstreamBlock && "rootConnector" in upstreamBlock
            ? "Start of a stack"
            : `Connected to ${upstreamBlock ? describeBlock(upstreamBlock) : "nothing"}`
      }
    </desc>
    `
  }

  /**
   * Renders the content of a block, depending on its type
   * @param registered registered block to render
   * @returns SVG template for block content
   */
  protected renderContent(
    registered: AnyRegisteredBlock
  ): SvgResult {
    return this.clipContent(registered, () => {
      switch (registered.block.type) {
        case BlockType.Comment:
          return this.renderContentComment(
            registered as RegisteredBlock<BlockType.Comment, any>
          )
        case BlockType.Function:
          return this.renderContentFunction(
            registered as RegisteredBlock<BlockType.Function, any>
          )
        case BlockType.FunctionInvoke:
          return this.renderContentFunctionInvocation(
            registered as RegisteredBlock<BlockType.FunctionInvoke, any>
          )
        case BlockType.Expression:
          return this.renderContentExpression(
            registered as RegisteredBlock<BlockType.Expression, any>
          )
        case BlockType.Value:
          return this.renderContentValue(registered as RegisteredBlock<BlockType.Value, any>)
        case BlockType.Variable:
          return this.renderContentVariable(
            registered as RegisteredBlock<BlockType.Variable, any>
          )
        case BlockType.VarInit:
          return this.renderContentVariableInit(
            registered as RegisteredBlock<BlockType.VarInit, any>
          )
        case BlockType.VarSet:
          return this.renderContentVariableSet(
            registered as RegisteredBlock<BlockType.VarSet, any>
          )
        case BlockType.Loop:
          return this.renderContentLoop(registered as RegisteredBlock<BlockType.Loop, any>)
        case BlockType.Repeat:
          return this.renderContentRepeat(
            registered as RegisteredBlock<BlockType.Repeat, any>
          )
        case BlockType.ForRange:
          return this.renderContentForRange(
            registered as RegisteredBlock<BlockType.ForRange, any>
          )
        case BlockType.ForEach:
          return this.renderContentForEach(
            registered as RegisteredBlock<BlockType.ForEach, any>
          )
        case BlockType.Conditional:
          return this.renderContentConditional(
            registered as RegisteredBlock<BlockType.Conditional, any>
          )
        case BlockType.LogicNot:
          return this.renderContentLogicNot(
            registered as RegisteredBlock<BlockType.LogicNot, any>
          )
        case BlockType.LogicJunction:
          return this.renderContentLogicJunction(
            registered as RegisteredBlock<BlockType.LogicJunction, any>
          )
        case BlockType.LogicComparison:
          return this.renderContentLogicComparison(
            registered as RegisteredBlock<BlockType.LogicComparison, any>
          )
        case BlockType.MathOperation:
          return this.renderContentMathOperation(
            registered as RegisteredBlock<BlockType.MathOperation, any>
          )
        default:
          console.error("No content renderer for block type", registered.block.type)
          return this.renderDefaultContent(registered)
      }
    })
  }

  //#region Utilities

  /**
   * Wraps a block in a container that will be recognized as draggable by the DragHelper.
   * The container should also handle displaying block markings.
   * This element is not tab-able; tab focus should be handled by the block container for better focus highlighting.
   * @param blockId id of the block
   * @param translate offset to the previous group
   * @param draggable whether the block should be draggable
   * @param content Function to render the content of the group
   * @returns SVG template for block group
   */
  protected draggableContainer(
    blockId: string,
    translate: Coordinates,
    draggable: boolean = true,
    content: () => TemplateResult<2>
  ): TemplateResult<2> {
    return svg`
    <g class="${draggable ? "dragable" : "nodrag"} block" tabindex="-1" transform="translate(${translate.x}, ${translate.y})" id="block-${blockId}">
      ${content()}
    </g>`
  }

  /**
   * Clips a block's content to its size
   * @param param0 registered block to clip
   * @param content SVG template rendering function for the block content
   * @returns
   */
  protected clipContent({ block, size }: AnyRegisteredBlock, content: () => SvgResult) {
    return svg`
    <defs>
      <clipPath id="clip-${block.id}">
        <rect x="0" y="0" width=${size.fullWidth} height=${size.fullHeight} />
      </clipPath>
    </defs>
    <g clip-path="url(#clip-${block.id})">
      ${content()}
    </g>
    `
  }

  /**
   * Determines the offset to render a block relative to a reference block or coordinates.
   * - If the reference is a block, the offset is calculated from the block's position.
   * - If the reference is coordinates, the offset is the coordinates.
   * @param block block that is going to be rendered
   * @param ref reference block or coordinates to calulcate the offset from
   * @returns offset coordinates from the previous group
   */
  private determineRenderOffset(block: AnyBlock, ref: AnyBlock | Coordinates): Coordinates {
    if (ref instanceof Coordinates) return ref
    else
      return Coordinates.subtract(
        this.blockRegistry.getPosition(block),
        this.blockRegistry.getPosition(ref)
      )
  }

  //#region Block Contents

  /** Override this to customize how the content of **comment** blocks is rendered */
  protected renderContentComment(
    registered: RegisteredBlock<BlockType.Comment, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **function** blocks is rendered */
  protected renderContentFunction(
    registered: RegisteredBlock<BlockType.Function, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **function invoke** blocks is rendered */
  protected renderContentFunctionInvocation(
    registered: RegisteredBlock<BlockType.FunctionInvoke, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **expression** blocks is rendered */
  protected renderContentExpression(
    registered: RegisteredBlock<BlockType.Expression, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **value** blocks is rendered */
  protected renderContentValue(
    registered: RegisteredBlock<BlockType.Value, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **variable** blocks is rendered */
  protected renderContentVariable(
    registered: RegisteredBlock<BlockType.Variable, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **variable init** blocks is rendered */
  protected renderContentVariableInit(
    registered: RegisteredBlock<BlockType.VarInit, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **variable set** blocks is rendered */
  protected renderContentVariableSet(
    registered: RegisteredBlock<BlockType.VarSet, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **loop** blocks is rendered */
  protected renderContentLoop(
    registered: RegisteredBlock<BlockType.Loop, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **repeat** blocks is rendered */
  protected renderContentRepeat(
    registered: RegisteredBlock<BlockType.Repeat, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **for range** blocks is rendered */
  protected renderContentForRange(
    registered: RegisteredBlock<BlockType.ForRange, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **for each** blocks is rendered */
  protected renderContentForEach(
    registered: RegisteredBlock<BlockType.ForEach, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **conditional** blocks is rendered */
  protected renderContentConditional(
    registered: RegisteredBlock<BlockType.Conditional, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **logic not** blocks is rendered */
  protected renderContentLogicNot(
    registered: RegisteredBlock<BlockType.LogicNot, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **logic junction** blocks is rendered */
  protected renderContentLogicJunction(
    registered: RegisteredBlock<BlockType.LogicJunction, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **logic comparison** blocks is renderer */
  protected renderContentLogicComparison(
    registered: RegisteredBlock<BlockType.LogicComparison, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  /** Override this to customize how the content of **math operation** blocks is rendered */
  protected renderContentMathOperation(
    registered: RegisteredBlock<BlockType.MathOperation, any>
  ): SvgResult {
    return this.renderDefaultContent(registered)
  }

  //#region Abstract methods

  /**
   * Renders the background container for a block.
   * The container is rendered behind the elements of the block and does not have children.
   * Container rendering is called before content rendering and its result is placed below the content
   * @param registered registered block that is being rendered
   * @returns SVG template or array for the container
   */
  protected abstract renderContainer(
    registered: AnyRegisteredBlock
  ): SvgResult

  /**
   * Renders the contents of a block when no specific content renderer is defined.
   * @param registered registered block to render contents for
   * @returns SVG template or array
   */
  protected abstract renderDefaultContent(
    registered: AnyRegisteredBlock
  ): SvgResult
}

export type BlockRendererConstructorType = {
  new (
    blockRegistry: BlockRegistry,
    layouter: BaseLayouter,
    setWidget: typeof BaseWidgetRenderer.prototype.setWidget,
    requestUpdate: () => void
  ): BaseBlockRenderer
}
