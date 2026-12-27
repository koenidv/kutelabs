import { css, html, LitElement, nothing, type PropertyValues } from "lit"
import { customElement } from "lit/decorators.js"
import { createRef, ref } from "lit/directives/ref.js"
import type { BaseCompiler, CompilationResult } from "./compile/BaseCompiler"
import { DragHelper } from "./drag/DragHelper"
import type { DragLayer } from "./drag/DragLayer"
import { PanZoomHelper } from "./panzoom/PanZoomHelper"
import { BlockRegistry } from "./registries/BlockRegistry"
import { ConnectorRegistry } from "./registries/ConnectorRegistry"
import type { BaseBlockRenderer } from "./render/BlockRenderers/BaseBlockRenderer"
import type { BaseDragRenderer } from "./render/DragRenderers/BaseDragRenderer"
import type { BaseDrawerRenderer } from "./render/DrawerRenderers/BaseDrawerRenderer"
import type { ExtrasRendererInterface } from "./render/ExtrasRenderers.ts/ExtrasRendererInterface"
import type { BaseLayouter } from "./render/Layouters/BaseLayouter"
import type { BaseWidgetRenderer } from "./render/WidgetRenderers/BaseWidgetRenderer"
import type { MixedContentEditorConfiguration } from "./schema/editor"
import { applyData } from "./schema/schemaParser"
import { serialize, type EditorState } from "./schema/serializer"
import { History } from "./history/History"
import { KotlinWriter, type KotlinLine } from "./compile/KotlinWriter"
import { findIncomplete, type IncompleteBlock } from "./compile/findIncomplete"
import { findShadowedActiveElement } from "./util/DOMUtils"
import { isMuted, setMuted } from "./util/sound"
import { isSafari } from "./util/browserCheck"
import { DefaultMixedEditorConfig, type MixedEditorConfig } from "./util/MixedEditorConfig"
import { VariableHelper } from "./sideeffects/VariableHelper"
import type { VariableHInterface } from "./sideeffects/VariableHInterface"

import type { SandboxCallbacks } from "@kutelabs/client-runner/src"
import "@kutelabs/shared"
import { BlockType } from "./blocks/configuration/BlockType"
import "./drag/DragLayer"
import { generateCallbacks } from "./environment/Environment"
import type { BlockDataExpression, BlockDataValue } from "./blocks/configuration/BlockData"
import { DataType } from "./blocks/configuration/DataType"
import { DefinedExpression } from "./blocks/configuration/DefinedExpression"
import type { FunctionHInterface } from "./sideeffects/FunctionHInterface"
import { FunctionHelper } from "./sideeffects/FunctionHelper"

export type ProgramChange = {
  state: EditorState
  /** The blocks were just loaded and not changed by the user */
  initial: boolean
}

/** Below this width there's only space for one stack of blocks next to the drawer */
const NARROW_WIDTH = 500

@customElement("editor-mixed")
export class EditorMixed extends LitElement {
  static {
    // blocks can only be measured and arranged after they were rendered once
    this.disableWarning?.("change-in-update")
  }

  //#region Properties
  workspaceRef = createRef<SVGSVGElement>()
  dragWorkspaceRef = createRef<SVGSVGElement>()
  dragLayerRef = createRef<DragLayer>()

  blockRegistry: BlockRegistry
  connectorRegistry: ConnectorRegistry
  variableHelper: VariableHInterface
  functionHelper: FunctionHInterface
  declare layouter: BaseLayouter
  declare blockRenderer: BaseBlockRenderer
  declare drawerRenderer: BaseDrawerRenderer
  declare widgetRenderer: BaseWidgetRenderer
  declare extrasRenderer: ExtrasRendererInterface
  declare dragRenderer: BaseDragRenderer
  dragHelper: DragHelper | undefined
  panzoomHelper = new PanZoomHelper(
    this.workspaceRef,
    [this.dragWorkspaceRef],
    (scale, safariScale) => {
      this.blockRenderer?.setWorkspaceScaleFactor?.(scale, safariScale)
      if (isSafari) this.requestUpdate() // rerender to apply foreign object scaling to work around [safari bug 23113](https://bugs.webkit.org/show_bug.cgi?id=23113)
    },
    undefined,
    () => this.widgetRenderer?.removeWidget?.()
  )

  declare useDefaultConfig: boolean
  declare config: MixedEditorConfig
  declare data: MixedContentEditorConfiguration
  /** Hides all controls, for small embedded programs */
  declare minimal: boolean
  private readonly history = new History()
  static properties = {
    minimal: { type: Boolean },
    useDefaultConfig: { type: Boolean },
    config: { type: Object },
    data: { type: Object },
    layouter: { type: Object, state: true },
    blockRenderer: { type: Object, state: true },
    drawerRenderer: { type: Object, state: true },
    extrasRenderer: { type: Object, state: true },
    dragRenderer: { type: Object, state: true },
    widgetRenderer: { type: Object, state: true },
  }

  constructor() {
    super()

    this.connectorRegistry = new ConnectorRegistry()
    this.blockRegistry = new BlockRegistry(this.connectorRegistry, this.requestUpdate.bind(this))

    this.blockRegistry.onChanged = this.scheduleSnapshot.bind(this)
    this.blockRegistry.onMarked = ids =>
      this.dispatchEvent(new CustomEvent<string[]>("marking-change", { detail: ids }))
    this.variableHelper = new VariableHelper(
      this.blockRegistry,
      this.connectorRegistry,
      this.requestUpdate.bind(this)
    )
    this.functionHelper = new FunctionHelper(
      this.blockRegistry,
      this.connectorRegistry,
      this.requestUpdate.bind(this),
      this.variableHelper
    )
  }

  //#region Rendering

  static styles = css`
    :host {
      --mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
    }
    #editor-container {
      height: 100%;
      width: 100%;
      background-color: white;
      user-select: none;
      cursor: default;
      overflow: hidden;
    }
    .block {
      cursor: grab;
    }
    button {
      cursor: pointer;
    }
    g[class^="block"]:focus {
      outline: none;
    }
    g.block-container:focus > [id^="bg"] {
      stroke: #0000ff;
      stroke-width: 5;
    }
    .sr-only {
      position: absolute;
      left: -10000px;
      top: auto;
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
  `

  protected render() {
    // console.time("editor | render time")
    if (!this.isCorrectlyConfigured) return
    const result = html`
      <noscript>Please enable JavaScript.</noscript>
      <div
        id="editor-container"
        role="application"
        aria-details="sr-details"
        style="position: relative;"
        @mousedown="${(e: MouseEvent) => this.dragHelper!.startDrag(e)}"
        @touchstart="${(e: TouchEvent) => this.dragHelper!.startDrag(e)}"
        @touchcancel="${() => this.dragHelper!.cancelDrag()}"
        @mousemove="${(e: MouseEvent) => this.dragHelper!.drag(e)}"
        @mouseup="${(e: MouseEvent) => this.dragHelper!.endDrag(e)}"
        @mouseleave="${(e: MouseEvent) => this.dragHelper!.endDrag(e)}"
        @keydown="${(e: KeyboardEvent) => this.dragHelper!.onKeydown(e)}">
        <div
          tabindex="0"
          class="panzoom"
          @wheel="${(e: WheelEvent) => this.panzoomHelper.onWheel(e)}"
          @mousedown="${(e: MouseEvent) => this.panzoomHelper.onMouseDown(e)}"
          @touchstart="${(e: TouchEvent) => this.panzoomHelper.onTouchStart(e)}"
          @mousemove="${(e: MouseEvent) => this.panzoomHelper.onMouseMove(e)}"
          @touchmove="${(e: TouchEvent) => this.panzoomHelper.onTouchMove(e)}"
          @mouseup="${() => this.panzoomHelper.onMouseUpOrLeave()}"
          @mouseleave="${() => this.panzoomHelper.onMouseUpOrLeave()}"
          @touchend="${(e: TouchEvent) => this.panzoomHelper.onTouchEnd(e)}"
          @touchcancel="${(e: TouchEvent) => this.panzoomHelper.onTouchEnd(e)}"
          @keydown="${(e: KeyboardEvent) => this.panzoomHelper.onKeydown(e)}"
          @keyup="${(e: KeyboardEvent) => this.panzoomHelper.onKeyup(e)}">
          <svg
            ${ref(this.workspaceRef)}
            width="100%"
            height="100%"
            viewBox="0 0 800 800"
            style="position: absolute; top: 0; left: 0; pointer-events: all;"
            aria-label="Block workspace"
            aria-describedby="sr-workspace-helper"
            role="group">
            ${this.extrasRenderer.renderBackground()} ${this.blockRenderer.render()}
          </svg>
          <p></p>
        </div>

        ${this.drawerRenderer!.renderElement()}

        ${
          this.minimal
            ? nothing
            : this.extrasRenderer.renderControls({
                zoomIn: () => this.panzoomHelper.zoomStep(-10),
                zoomOut: () => this.panzoomHelper.zoomStep(10),
                fit: () => this.fitToView(),
                undo: () => this.undo(),
                redo: () => this.redo(),
                reset: () => this.reset(),
                toggleSound: () => {
                  setMuted(!isMuted())
                  this.requestUpdate()
                },
                canUndo: this.history.canUndo,
                canRedo: this.history.canRedo,
                canReset: !this.isInitial,
                muted: isMuted(),
              })
        }

        <div id="editor-widgets" style="position: absolute; top: 0; left: 0;">
          ${this.widgetRenderer.render()}
        </div>

        <editor-mixed-drag
          ${ref(this.dragLayerRef)}
          .dragRenderer=${this.dragRenderer}
          .dragLayerRef=${this.dragWorkspaceRef}></editor-mixed-drag>
      </div>

      <p id="sr-announcement" class="sr-only" role="status"></p>

      <ol id="sr-details" class="sr-only">
        <li>
          This is a block-based code editor. There's a drawer with available blocks and a workspace
          to assemble code from blocks.
        </li>
        <li>
          Once a block is selected, use "j" to connect it to the next unoccupied matching connector,
          or "k" to disconnect it from its current connection, or "l" to return it to the drawer.
        </li>
        <li>Use WASD to pan around the workspace, if needed, and plus / minus to zoom.</li>
        <li>
          These types of blocks are available:
          <ol>
            ${Object.values(BlockType).map(type => html`<li>${type}</li>`)}
          </ol>
        </li>
      </ol>

      <p id="sr-workspace-helper" class="sr-only">
        There are ${this.blockRegistry.root?.blocks.length} block stacks
      </p>
    `
    // console.timeEnd("editor | render time")
    return result
  }

  //#region State changes

  private get isCorrectlyConfigured(): boolean {
    return (
      this.layouter != undefined &&
      this.blockRenderer != undefined &&
      this.drawerRenderer != undefined &&
      this.extrasRenderer != undefined &&
      this.dragRenderer != undefined &&
      this.dragHelper != undefined &&
      this.panzoomHelper != undefined
    )
  }

  protected updated(changedProperties: PropertyValues): void {
    this.widgetRenderer?.followOrigin()

    if (changedProperties.has("data")) {
      this.handleDataChanged(this.data)
    }

    if (changedProperties.has("useDefaultConfig") && this.useDefaultConfig) {
      this.setConfig(DefaultMixedEditorConfig)
    } else if (changedProperties.has("config") && this.config && this.config.layouter != null) {
      try {
        this.setConfig(this.config)
      } catch (e) {
        console.error("Invalid editor config", this.config)
        console.error(e)
      }
    }

    if (changedProperties.has("data") || changedProperties.has("config")) {
      this.requestUpdate()
    }
    this.scheduleSnapshot()
  }

  private setConfig(config: MixedEditorConfig) {
    this.layouter = new config.layouter(this.blockRegistry)
    this.widgetRenderer = new config.widgetRenderer(
      this.workspaceRef,
      this.requestUpdate.bind(this)
    )
    this.blockRenderer = new config.blockRenderer(
      this.blockRegistry,
      this.layouter,
      this.widgetRenderer.setWidget.bind(this.widgetRenderer),
      this.requestUpdate.bind(this)
    )
    this.drawerRenderer = new config.drawerRenderer(
      this.blockRegistry,
      this.layouter,
      this.blockRenderer,
      this.requestUpdate.bind(this),
      this.data?.hideDrawer != true
    )
    // leave the space to the program if it's just shown as an example
    if (this.minimal && window.innerWidth < 640) this.drawerRenderer.setExpanded(false)
    this.dragRenderer = new config.dragRenderer(this.blockRegistry, this.blockRenderer)
    this.extrasRenderer = new config.extrasRenderer()
    this.dragHelper = new DragHelper(
      this.blockRegistry,
      this.connectorRegistry,
      this.dragRenderer,
      this.workspaceRef,
      () => this.dragLayerRef.value?.requestUpdate(),
      this.requestUpdate.bind(this),
      () => this.widgetRenderer?.removeWidget?.(),
      this.data?.hideDrawer != true,
      () => this.drawerRenderer?.setExpanded?.(false)
    )
  }

  private handleDataChanged(newData: MixedContentEditorConfiguration) {
    this.functionHelper.entrypoint = newData.mainFunction ?? "main"
    if (this.drawerRenderer) this.drawerRenderer.enabled = newData.hideDrawer != true
    this.panzoomHelper.movedByUser = false
    this.awaitsInitialState = true
    this.applyState(newData, "initial")
  }

  //#region History

  private snapshotTimer: ReturnType<typeof setTimeout> | null = null
  /** Used to check if there is anything to reset */
  private initialJson: string | null = null
  private awaitsInitialState = false
  private isInitial = true
  /** The state that is currently being loaded, it's not a change made by the user */
  private loading: "initial" | "history" | "change" | null = null

  /**
   * Replaces all blocks in the workspace and drawer
   * @param reason what the new state means for the history: a new program, an earlier state, or a change that can be undone
   */
  private applyState(state: EditorState, reason: "initial" | "history" | "change") {
    this.loading = reason
    this.needsArrangement = reason != "history"
    this.dragHelper?.cancelDrag()
    this.widgetRenderer?.removeWidget?.()
    this.blockRegistry.clear()
    this.connectorRegistry.clear()
    this.variableHelper.clear()
    this.functionHelper.clear()
    applyData(
      { ...this.data, ...state } as MixedContentEditorConfiguration,
      this.blockRegistry,
      this.connectorRegistry
    )
    this.requestUpdate()
    this.scheduleSnapshot()
  }

  /** Checks for changes after all side effects are done. Unchanged states are ignored. */
  private scheduleSnapshot() {
    if (this.snapshotTimer) clearTimeout(this.snapshotTimer)
    this.snapshotTimer = setTimeout(() => this.takeSnapshot(), 60)
  }

  /** Places the blocks of a new program next to or below each other, depending on the space */
  private arrange() {
    if (!this.needsArrangement || !this.layouter) return
    this.needsArrangement = false
    const width = this.getBoundingClientRect().width
    if (this.layouter.separateStacks(width > 0 && width < NARROW_WIDTH)) this.requestUpdate()
  }
  private needsArrangement = false

  private takeSnapshot() {
    if (this.dragHelper?.isDragging) return // will be called again after the block was dropped
    this.arrange()
    const state = this.serialize()
    const { loading } = this
    this.loading = null

    if (this.awaitsInitialState) this.initialJson = JSON.stringify(state)
    this.awaitsInitialState = false
    this.isInitial = JSON.stringify(state) === this.initialJson

    let changed = true
    if (loading == "initial") this.history.replace(state, true)
    else if (loading == "history") this.history.replace(state)
    else changed = this.history.push(state)
    if (!changed) return

    if (!this.panzoomHelper.movedByUser && (loading == "initial" || this.isOutOfView()))
      this.fitToView(loading != "initial")
    this.requestUpdate()
    this.dispatchEvent(
      new CustomEvent<ProgramChange>("program-change", { detail: { state, initial: loading == "initial" } })
    )
  }

  protected firstUpdated(changedProperties: PropertyValues): void {
    super.firstUpdated(changedProperties)
    this.resizeObserver = new ResizeObserver(() => {
      if (this.panzoomHelper.movedByUser) this.panzoomHelper.notifyScale()
      else this.fitToView()
    })
    this.resizeObserver.observe(this)
  }
  private resizeObserver?: ResizeObserver

  //#region Lifecycle

  /**
   * The escape key must be listened on document-wide to enable drag cancelling without tabbing into the editor
   * @param e keyboard event on the document
   */
  private documentKeydownListener = ((e: KeyboardEvent) => {
    if (e.key == "Escape") this.dragHelper?.onKeydown(e)

    const isUndo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() == "z"
    const isRedo = (isUndo && e.shiftKey) || (e.ctrlKey && e.key.toLowerCase() == "y")
    if ((!isUndo && !isRedo) || this.minimal || e.defaultPrevented) return
    const focused = findShadowedActiveElement(document)
    if (focused?.matches("input, textarea, [contenteditable]")) return // undo typing instead
    e.preventDefault()
    if (isRedo) this.redo()
    else this.undo()
  }).bind(this)

  connectedCallback(): void {
    super.connectedCallback()
    document.addEventListener("keydown", this.documentKeydownListener)
  }

  disconnectedCallback(): void {
    super.disconnectedCallback()
    document.removeEventListener("keydown", this.documentKeydownListener)
    this.resizeObserver?.disconnect()
    if (this.snapshotTimer) clearTimeout(this.snapshotTimer)
  }

  //#region Public API

  /** Current state of all blocks. Can be saved and restored using {@link load}. */
  public serialize(): EditorState {
    const variables = this.variableHelper.getVariables().map(it => it.name)
    return serialize(this.blockRegistry, ({ type, data }) => {
      const name = data && "name" in data ? data.name : ""
      if (type == BlockType.Variable) return variables.includes(name)
      if (type == BlockType.FunctionInvoke) return this.functionHelper.getParams(name) !== undefined
      return false
    })
  }

  /** Whether the blocks are the same as when the program was loaded for the first time */
  public get isUnchanged() {
    return this.isInitial
  }

  /** Restores a saved state. Resetting the editor will still go back to the initial blocks. */
  public load(state: EditorState) {
    if (this.awaitsInitialState) this.takeSnapshot()
    this.applyState(state, "initial")
  }

  /** Go back to the initial blocks. This can be undone. */
  public reset() {
    this.panzoomHelper.movedByUser = false
    this.applyState(this.data, "change")
    setTimeout(() => this.fitToView(), 100)
  }

  public undo() {
    const state = this.history.undo()
    if (state) this.applyState(state, "history")
  }

  public redo() {
    const state = this.history.redo()
    if (state) this.applyState(state, "history")
  }

  /** Finds blocks that can't be executed yet, because something is missing. Blocks are listed in reading order. */
  public findIncomplete(): IncompleteBlock[] {
    return this.blockRegistry.root ? findIncomplete(this.blockRegistry.root) : []
  }

  /** The current program as readable Kotlin */
  public getKotlin(): KotlinLine[] {
    return this.blockRegistry.root ? new KotlinWriter().write(this.blockRegistry.root) : []
  }

  /** Checks if any block can't be seen completely */
  private isOutOfView(): boolean {
    const svg = this.workspaceRef.value
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return false
    const bounds = svg.getBoundingClientRect()
    return (this.blockRegistry.root?.blocks ?? [])
      .flatMap(it => it.block.allConnectedRecursive)
      .some(it => {
        const { globalPosition, size } = this.blockRegistry.getRegistered(it)
        return (
          (globalPosition.x + size.fullWidth) * ctm.a + ctm.e > bounds.right ||
          (globalPosition.y + size.fullHeight) * ctm.d + ctm.f > bounds.bottom
        )
      })
  }

  /** Moves and scales the workspace, so all blocks are visible next to the drawer */
  public fitToView(animate = false) {
    const bounds = this.workspaceRef.value?.getBoundingClientRect()
    const blocks = this.blockRegistry.root?.blocks.flatMap(it => it.block.allConnectedRecursive)
    if (!bounds?.width || !bounds.height || !blocks?.length) return

    const areas = blocks.map(it => {
      const { globalPosition, size } = this.blockRegistry.getRegistered(it)
      return { ...globalPosition, right: globalPosition.x + size.fullWidth, bottom: globalPosition.y + size.fullHeight }
    })
    const left = Math.min(...areas.map(it => it.x))
    const top = Math.min(...areas.map(it => it.y))
    const width = Math.max(...areas.map(it => it.right)) - left
    const height = Math.max(...areas.map(it => it.bottom)) - top

    const drawerWidth = this.drawerRenderer?.width ?? 0
    const isSmall = bounds.width < NARROW_WIDTH
    const margin = { x: isSmall ? 12 : 32, y: this.minimal ? 16 : 64 }
    const space = {
      x: bounds.width - drawerWidth - margin.x * 2,
      y: bounds.height - margin.y * 2,
    }
    // blocks should stay readable, even if that means some of them are not visible
    const scale = Math.min(space.x / width, space.y / height).coerceIn(this.minimal ? 0.4 : isSmall ? 0.45 : 0.6, 1.1)
    const start = {
      // programs grow to the right and to the bottom while they are edited
      x: drawerWidth + margin.x + (this.minimal ? Math.max(0, (space.x - width * scale) / 2) : 0),
      y: margin.y + (this.minimal ? Math.max(0, (space.y - height * scale) / 2) : 0),
    }

    // the view is a square in the center of the workspace
    const square = Math.min(bounds.width, bounds.height)
    this.panzoomHelper.setView(
      left - (start.x - (bounds.width - square) / 2) / scale,
      top - (start.y - (bounds.height - square) / 2) / scale,
      square / scale,
      animate
    )
    this.panzoomHelper.movedByUser = false
  }

  public compile<T>(
    compilerClass: {
      new (): T extends BaseCompiler ? T : null
    },
    callbacks: SandboxCallbacks
  ): CompilationResult | null {
    if (compilerClass == null) throw new Error("Compiler class is null")
    if (!this.blockRegistry.root) throw new Error("Root block is not initialized")

    const instance = new compilerClass()
    if (instance == null) throw new Error("Compiler instance is null")

    return instance.compileFromRoot(
      this.blockRegistry.root,
      this.data?.mainFunction ?? "main",
      callbacks,
      this.data?.invisibleCode ?? {}
    )
  }

  public getExecutionCallbacks(): { [name: string]: (...args: any) => any } {
    return generateCallbacks(this)
  }

  public onExecutionFinished() {
    this.blockRegistry.clearMarked(true)
  }

  public clearMarkings() {
    this.blockRegistry.clearMarked(false)
  }

  public hasCustomCode(): boolean {
    return [...this.blockRegistry._blocks.keys()].some(
      block =>
        !block.isInDrawer &&
        ((block.type == BlockType.Expression &&
          (block.data as BlockDataExpression).expression == DefinedExpression.Custom) ||
          (block.type == BlockType.Value &&
            (block.data as BlockDataValue<any>).type == DataType.Dynamic))
    )
  }
}
