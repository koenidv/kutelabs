import { svg, type TemplateResult } from "lit"
import { KuteWidgetRenderer } from "./KuteWidgetRenderer"

export class NeoWidgetRenderer extends KuteWidgetRenderer {
  override containerPadding = { top: 1, right: 1, bottom: 1, left: 1 }

  protected override renderWidgetBackground(width: number, height: number): TemplateResult<2> {
    return svg`
      <rect x="4" y="4" width=${width} height=${height} fill="black" />
      <rect x="1" y="1" width=${width - 2} height=${height - 2} fill="currentColor" stroke="black" stroke-width="2" />
    `
  }
}
