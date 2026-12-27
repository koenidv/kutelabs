// PrismLitEditor.ts
import { LitElement, css, html, unsafeCSS } from "lit"
import { customElement } from "lit/decorators.js"
import { unsafeHTML } from "lit/directives/unsafe-html.js"
import Prism from "prismjs"

import { ref, type Ref } from "lit/directives/ref.js"
import "prismjs/components/prism-kotlin"
import "prismjs/plugins/match-braces/prism-match-braces"
import themeStyles from "prismjs/themes/prism-okaidia.css?inline"
import prismStyles from "prismjs/themes/prism.css?inline"
import type { Behavior } from "./Behavior"
import { BracesBehavior } from "./BracesBehavior"
import { EscapeFocusBehavior } from "./EscapeFocusBehavior"
import { IndentationBehavior } from "./IndentationBehavior"
import { QuotesBehavior } from "./QuotesBehavior"

@customElement("prism-kotlin-editor")
export class PrismKotlinEditor extends LitElement {
  declare value: string
  declare reference: Ref<HTMLTextAreaElement>
  declare highlighted: string
  declare disableFocus: boolean

  static properties = {
    value: { type: String },
    reference: { type: Object },
    input: { type: String },
    highlighted: { type: String, state: true },
  }

  constructor() {
    super()
    this.value = ""
    this.highlighted = ""
  }

  behaviors: Behavior[] = [
    new EscapeFocusBehavior(),
    new BracesBehavior(),
    new IndentationBehavior(),
    new QuotesBehavior(),
  ]

  static styles = [
    unsafeCSS(prismStyles),
    unsafeCSS(themeStyles),
    css`
      :host {
        display: block;
        /* overflow: auto; */
        position: relative;
        width: 100%;
        height: 100%;
      }
      .container {
        min-width: 100%;
        min-height: 100%;
        width: max-content;
        height: max-content;
        position: relative;
        overflow: hidden;
        background: #0d1116;
      }
      textarea.input,
      pre.highlighted {
        min-width: 100%;
        min-height: 100%;
        box-sizing: border-box;
        font-family: var(--mono, monospace);
        font-size: calc(14px * var(--text-scale, 1));
        font-weight: 400;
        line-height: 1.5;
        tab-size: 2;
        padding: calc(2px * var(--text-scale, 1)) calc(5px * var(--text-scale, 1));
        margin: 0;
        min-width: 100%;
        min-height: 100%;
        width: max-content;
        height: max-content;
        white-space: pre;
        border: none;
      }
      textarea.input {
        background: transparent;
        color: transparent;
        caret-color: white;
        position: absolute;
        top: 0;
        left: 0;
        resize: none;
        outline: none;
        overflow: hidden;
      }
      /* has to match the invisible text in the textarea, or the cursor is in the wrong place */
      pre.highlighted code {
        font: inherit;
        text-shadow: none;
      }
      textarea.input::placeholder {
        color: #a5a29a;
        opacity: 1;
      }
      .token.keyword {
        color: #ff8fa3;
      }
      .token.string,
      .token.interpolation-punctuation {
        color: #b4f8a0;
      }
      .token.number,
      .token.boolean {
        color: #ffc524;
      }
      .token.function {
        color: #a5c8ff;
      }
      .token.punctuation,
      .token.operator {
        color: #e6edf3;
      }
      pre.highlighted {
        text-shadow: none;
        pointer-events: none;
        background: transparent;
        border-radius: 0;
      }
    `,
  ]

  render() {
    return html`
      <div class="container">
        <pre class="highlighted language-kotlin"><code>${unsafeHTML(this.highlighted)}</code></pre>
        <textarea
          ${ref(this.reference)}
          tabindex=${this.disableFocus ? -1 : 0}
          class="input"
          .value=${this.value}
          aria-label="Kotlin code"
          placeholder="Kotlin code"
          @input=${this.handleInput}
          @keydown=${this.handleKeyDown}
          spellcheck="false"></textarea>
      </div>
    `
  }

  updated(changedProperties: Map<string, any>) {
    if (changedProperties.has("value")) {
      this.highlightCode()
    }
  }

  onInput(_: Event): void {
    this.highlightCode()
  }

  private highlightCode() {
    this.highlighted = Prism.highlight(this.value, Prism.languages["kotlin"], "kotlin")
  }

  protected handleInput(e: Event) {
    this.value = (e.target as HTMLInputElement | HTMLTextAreaElement).value || ""
    this.dispatchEvent(new CustomEvent("input-change", { detail: { input: this.value } }))
    this.onInput(e)
  }

  protected handleKeyDown(e: KeyboardEvent) {
    let handled = false
    for (const behavior of this.behaviors) {
      if (!handled) handled = behavior.handleKeyDown(e)
    }
    if (handled) e.target?.dispatchEvent(new Event("input", { bubbles: true }))
  }
}
