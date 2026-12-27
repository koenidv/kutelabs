import { svg, type TemplateResult } from "lit"
import type { AnyBlock } from "../../blocks/Block"
import type { Connector } from "../../connections/Connector"
import type { AnyRegisteredBlock } from "../../registries/RegisteredBlock"
import { BaseDragRenderer } from "./BaseDragRenderer"

const COLOR = "#FFC524"

/** Shows where a block will be connected, as a bar between steps or a ring around an input */
export class NeoDragRenderer extends BaseDragRenderer {
  protected renderAfterSnap(
    _localRegistered: AnyRegisteredBlock,
    _localConnector: Connector,
    remoteBlock: AnyBlock,
    { globalPosition: { x, y } }: Connector
  ): TemplateResult<2> {
    const width = this.blockRegistry.getSize(remoteBlock).fullWidth + 12
    return svg`<rect width=${width} height="12" x=${x - 29} y=${y - 6} fill=${COLOR} stroke="black" stroke-width="2.5"/>`
  }

  protected renderBeforeSnap(
    localRegistered: AnyRegisteredBlock,
    localConnector: Connector,
    remoteBlock: AnyBlock,
    remoteConnector: Connector
  ): TemplateResult<2> {
    return this.renderAfterSnap(localRegistered, localConnector, remoteBlock, remoteConnector)
  }

  protected renderInnerSnap(
    _localRegistered: AnyRegisteredBlock,
    _localConnector: Connector,
    _remoteBlock: AnyBlock,
    remoteConnector: Connector
  ): TemplateResult<2> {
    return this.renderRing(remoteConnector)
  }

  protected renderExtensionSnap(
    _localRegistered: AnyRegisteredBlock,
    _localConnector: Connector,
    _remoteBlock: AnyBlock,
    remoteConnector: Connector
  ): TemplateResult<2> {
    return this.renderRing(remoteConnector)
  }

  private renderRing({ globalPosition: { x, y } }: Connector): TemplateResult<2> {
    return svg`
      <circle cx=${x} cy=${y} r="13" fill=${COLOR} stroke="black" stroke-width="2.5"/>
      <circle cx=${x} cy=${y} r="4.5" fill="black"/>
    `
  }
}
