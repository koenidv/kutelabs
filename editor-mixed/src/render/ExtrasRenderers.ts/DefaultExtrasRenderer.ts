import { svg, type TemplateResult } from "lit"
import { guard } from "lit/directives/guard.js"
import { NeoExtrasRenderer } from "./NeoExtrasRenderer"

export class ExtrasRenderer extends NeoExtrasRenderer {
  override renderBackground(): TemplateResult<2> {
    return guard(
      null,
      () => svg`
    <pattern
      id="pattern-circles"
      x="0"
      y="0"
      width="50"
      height="50"
      patternUnits="userSpaceOnUse"
      patternContentUnits="userSpaceOnUse">
      <circle id="pattern-circle" cx="24.2" cy="24.2" r="1.6" fill="#00000032"></circle>
    </pattern>
    <rect id="workspace-background" x="-500%" y="-500%" width="1000%" height="1000%" fill="url(#pattern-circles)"></rect>
  `
    ) as TemplateResult<2>
  }
}
