import type { BlockRendererConstructorType } from "../render/BlockRenderers/BaseBlockRenderer"
import { NeoBlockRenderer } from "../render/BlockRenderers/NeoBlockRenderer"
import type { DragRendererConstructorType } from "../render/DragRenderers/BaseDragRenderer"
import { NeoDragRenderer } from "../render/DragRenderers/NeoDragRenderer"
import { NeoWidgetRenderer } from "../render/WidgetRenderers/NeoWidgetRenderer"
import type { DrawerRendererConstructorType } from "../render/DrawerRenderers/BaseDrawerRenderer"
import { NeoDrawerRenderer } from "../render/DrawerRenderers/NeoDrawerRenderer"
import type { ExtrasRendererInterface } from "../render/ExtrasRenderers.ts/ExtrasRendererInterface"
import { NeoExtrasRenderer } from "../render/ExtrasRenderers.ts/NeoExtrasRenderer"
import type { LayouterConstructorType } from "../render/Layouters/BaseLayouter"
import { NeoLayouter } from "../render/Layouters/NeoLayouter"
import type { WidgetRendererConstructorType } from "../render/WidgetRenderers/BaseWidgetRenderer"

export type MixedEditorConfig = {
  layouter: LayouterConstructorType
  blockRenderer: BlockRendererConstructorType
  drawerRenderer: DrawerRendererConstructorType
  widgetRenderer: WidgetRendererConstructorType
  dragRenderer: DragRendererConstructorType
  extrasRenderer: { new (): ExtrasRendererInterface }
}

export const DefaultMixedEditorConfig: MixedEditorConfig = {
  layouter: NeoLayouter,
  blockRenderer: NeoBlockRenderer,
  drawerRenderer: NeoDrawerRenderer,
  widgetRenderer: NeoWidgetRenderer,
  dragRenderer: NeoDragRenderer,
  extrasRenderer: NeoExtrasRenderer,
}
