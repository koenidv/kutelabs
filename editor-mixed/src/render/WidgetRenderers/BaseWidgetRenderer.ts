import { html, noChange, nothing, type TemplateResult } from "lit"
import { Coordinates } from "../../util/Coordinates"
import { createRef, ref, type Ref } from "lit/directives/ref.js"
import { FocusTrap } from "../../util/FocusTrap"

export type SelectorWidget = {
  type: "selector"
  options: { id: string; display: string; description?: string }[]
  selected: string
  onSelected: (id: string) => boolean
}

export type EditListWidget<T> = {
  type: "edit-list"
  values: T[]
  renderItem: (value: T, index: number, onChange: (value: T) => void) => TemplateResult<1>
  onEdited: (values: T[]) => void
  newItem?: T
}

export type OverlayWidget = {
  type: "overlay"
  content: (update: (updated: OverlayWidget["content"]) => void) => TemplateResult<1>
  /** Element that is covered by the overlay */
  origin?: HTMLElement
}

export type Widget = SelectorWidget | EditListWidget<any> | OverlayWidget

export abstract class BaseWidgetRenderer {
  protected readonly requestUpdate: () => void
  private readonly workspaceRef: Ref<SVGSVGElement>

  private readonly widgetRef = createRef<HTMLElement>()
  private readonly focusTrap = new FocusTrap(this.widgetRef, this.removeWidget.bind(this))

  protected displayedWidget: Widget | null = null
  private position: Coordinates = Coordinates.zero
  private size: Coordinates = Coordinates.zero
  protected dirty = false

  abstract containerPadding: { top: number; right: number; bottom: number; left: number }

  constructor(workspaceRef: Ref<SVGSVGElement>, requestUpdate: () => void) {
    this.workspaceRef = workspaceRef
    this.requestUpdate = requestUpdate
  }

  public setWidget<T extends Widget>(widget: T, clientPosition: Coordinates, size: Coordinates) {
    this.displayedWidget = widget
    this.position = clientPosition
    this.size = size
    this.dirty = true
    this.requestUpdate()
    this.focusTrap.activate()
  }

  public removeWidget() {
    if (this.displayedWidget == null) return
    this.displayedWidget = null
    this.dirty = true
    this.focusTrap.deactivate()
    this.requestUpdate()
  }

  /** Keeps an overlay exactly above its field, which can grow or move while something is typed */
  public followOrigin() {
    const container = this.widgetRef.value
    if (this.displayedWidget?.type != "overlay" || !container) return
    const field = container.firstElementChild as HTMLElement | null
    const target = this.displayedWidget.origin
    if (!field || !target?.isConnected) return

    const from = field.getBoundingClientRect()
    const to = target.getBoundingClientRect()
    if (to.width == 0) return
    const isSame = (a: number, b: number) => Math.abs(a - b) < 0.5
    if (!isSame(from.x, to.x)) container.style.left = `${container.offsetLeft + to.x - from.x}px`
    if (!isSame(from.y, to.y)) container.style.top = `${container.offsetTop + to.y - from.y}px`
    if (!isSame(from.width, to.width)) field.style.width = `${to.width}px`
    if (!isSame(from.height, to.height)) field.style.height = `${to.height}px`
  }

  public render(): TemplateResult<1> | typeof noChange | typeof nothing {
    if (!this.dirty) return noChange
    this.dirty = false

    if (this.displayedWidget) {
      let screenPos = this.position.toScreenCoordinates(this.workspaceRef.value!)
      if (this.displayedWidget.type != "overlay") {
        // keep the whole widget visible
        const { width, height } = this.workspaceRef.value!.getBoundingClientRect()
        screenPos = new Coordinates(
          Math.max(8, Math.min(screenPos.x, width - this.size.x - 12)),
          Math.max(8, Math.min(screenPos.y, height - this.size.y - 12))
        )
      }
      return html`
        <div
          ${ref(this.widgetRef)}
          style="position: absolute; left: ${screenPos.x}px; top: ${screenPos.y}px;">
          ${this.renderWidget(this.displayedWidget)}
        </div>
      `
    }
    return nothing
  }

  private withBackground(
    content: TemplateResult<1> | TemplateResult<1>[],
    fill?: string
  ): TemplateResult<1> {
    return html`
      <svg
        style="position: absolute; top: 0; left: 0; overflow: visible;"
        width=${this.size.x}
        height=${this.size.y}
        color="${fill ?? "white"}"
        viewBox="0 0 ${this.size.x} ${this.size.y}">
        ${this.renderWidgetBackground(this.size.x, this.size.y)}
      </svg>
      <div
        style="position: relative; padding: ${this.containerPadding.top}% ${this.containerPadding
          .right}% ${this.containerPadding.bottom}% ${this.containerPadding
          .left}%; box-sizing: border-box; width: ${this.size.x}px; height: ${this.size.y}px">
        <div style="overflow-y: auto; overflow-x: hidden; width: 100%; height: 100%;">
          ${content}
        </div>
      </div>
    `
  }

  private withoutBackground(content: TemplateResult<1> | TemplateResult<1>[]): TemplateResult<1> {
    const ctm = this.workspaceRef.value!.getScreenCTM()!
    return html`
      <div
        style="position: relative; box-sizing: border-box; width: ${this.size.x *
        ctm.a}px; height: ${this.size.y * ctm.a}px;">
        <div style="width: 100%; height: 100%;">${content}</div>
      </div>
    `
  }

  private renderWidget(widget: Widget): TemplateResult<1> | TemplateResult<1>[] {
    switch (widget.type) {
      case "selector":
        return this.withBackground(this.renderSelectorWidget(widget))
      case "edit-list":
        return this.withBackground(this.renderEditListWidget(widget), "#f5f0e5")
      case "overlay":
        return this.withoutBackground(this.renderOverlayWidegt(widget))
    }
  }

  protected abstract renderWidgetBackground(width: number, height: number): TemplateResult<2>
  protected abstract renderSelectorWidget(widget: Widget): TemplateResult<1> | TemplateResult<1>[]
  protected abstract renderEditListWidget(widget: Widget): TemplateResult<1> | TemplateResult<1>[]
  protected abstract renderOverlayWidegt(widget: Widget): TemplateResult<1> | TemplateResult<1>[]
}

export type WidgetRendererConstructorType = {
  new (workspaceRef: Ref<SVGSVGElement>, requestUpdate: () => void): BaseWidgetRenderer
}
