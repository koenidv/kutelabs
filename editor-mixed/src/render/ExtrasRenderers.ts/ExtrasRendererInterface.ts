import type { TemplateResult } from "lit"

export type EditorControls = {
  zoomIn: () => void
  zoomOut: () => void
  fit: () => void
  undo: () => void
  redo: () => void
  reset: () => void
  toggleSound: () => void
  canUndo: boolean
  canRedo: boolean
  canReset: boolean
  muted: boolean
}

/**
 * ExtrasRenderers render some additional elements for the editor
 */
export interface ExtrasRendererInterface {
  /**
   * Render the workspace background
   */
  renderBackground(): TemplateResult<2>
  /** Render buttons to change the view and history */
  renderControls(controls: EditorControls): TemplateResult<1>
}
