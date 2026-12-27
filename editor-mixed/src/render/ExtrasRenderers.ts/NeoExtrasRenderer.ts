import { chamfer } from "../chamfer"
import { html, svg, type TemplateResult } from "lit"
import type { EditorControls, ExtrasRendererInterface } from "./ExtrasRendererInterface"
import { guard } from "lit/directives/guard.js"

export class NeoExtrasRenderer implements ExtrasRendererInterface {
  renderBackground(): TemplateResult<2> {
    return guard(
      null,
      () => svg`
      <defs>
        <mask id="stud-mask-large">
          <circle cx="11.5" cy="11.5" r="5" fill="white" />
          <circle cx="11.5" cy="11.5" r="4" fill="black" />
        </mask>
        <pattern id="studs-large" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="12" cy="12" r="5" fill="#00000060"  mask="url(#stud-mask-large)" />
          <circle cx="12" cy="12" r="4" fill="#00000010" />
        </pattern>
      </defs>
    <rect id="workspace-background" id="rect" x="-500%" y="-500%" width="1000%" height="1000%" fill="url(#studs-large)" opacity="20%"></rect>
  `
    ) as TemplateResult<2>
  }

  renderControls(controls: EditorControls): TemplateResult<1> {
    return html`
      <div class="controls" style="top: 0;" role="toolbar" aria-label="Changes">
        ${this.button("Undo", "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", controls.undo, !controls.canUndo)}
        ${this.button("Redo", "m15 14l5-5l-5-5m5 5H10a6 6 0 0 0 0 12h3", controls.redo, !controls.canRedo)}
        ${this.button("Start over", "M4 4v6h6M4.5 15a8 8 0 1 0 1-8.5L4 10", controls.reset, !controls.canReset)}
      </div>
      <div class="controls" style="bottom: 0;" role="toolbar" aria-label="View">
        ${this.button(
          controls.muted ? "Turn sounds on" : "Turn sounds off",
          controls.muted
            ? "M11 5L6 9H3v6h3l5 4zm5 4l5 6m0-6l-5 6"
            : "M11 5L6 9H3v6h3l5 4zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12",
          controls.toggleSound
        )}
        ${this.button("Show everything", "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5", controls.fit)}
        ${this.button("Zoom in", "M12 19V5m7 7H5", controls.zoomIn)}
        ${this.button("Zoom out", "M19 12H5", controls.zoomOut)}
      </div>
      <style>
        .controls {
          position: absolute;
          right: 0;
          display: flex;
          gap: 0.4rem;
          padding: 0.75rem 0.75rem 0.75rem 0;
          pointer-events: none;
        }
        .control {
          pointer-events: auto;
          height: 2.25rem;
          width: 2.25rem;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: black;
          --side: 4px;
          border: solid black;
          border-width: 2px 1px 1px 2px;
          background-color: #e7dbc0;
          box-shadow: ${chamfer};
          transition:
            transform 100ms ease-out,
            box-shadow 100ms ease-out;
        }
        .control:hover:not(:disabled) {
          transform: translate(1px, 1px);
          --side: 3px;
        }
        .control:active:not(:disabled) {
          transform: translate(3px, 3px);
          --side: 1px;
        }
        .control:focus-visible {
          outline: 3px solid #7a37ff;
          outline-offset: 2px;
        }
        .control:disabled {
          color: #a8a294;
          border-color: #a8a294;
          background-color: #f5f0e5;
          --side: 0px;
          cursor: default;
        }
        @media (prefers-reduced-motion: reduce) {
          .control {
            transition: none;
          }
        }
      </style>
    `
  }

  private button(
    label: string,
    path: string,
    onClick: () => void,
    disabled = false
  ): TemplateResult<1> {
    return html`
      <button
        class="control"
        title=${label}
        aria-label=${label}
        ?disabled=${disabled}
        @mousedown=${(e: Event) => e.stopPropagation()}
        @click=${onClick}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2.5"
            d=${path} />
        </svg>
      </button>
    `
  }
}
