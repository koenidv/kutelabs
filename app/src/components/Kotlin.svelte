<script lang="ts">
  import { KOTLIN_HOLE, type EditorMixed, type KotlinLine } from "@kutelabs/editor-mixed"
  import { editorRef } from "../state/state"
  import { tokenizeKotlin } from "./tokenizeKotlin"

  let lines = $state<KotlinLine[]>([])
  let marked = $state<string[]>([])

  $effect(() => {
    const editor = $editorRef as EditorMixed | null
    if (!editor || !("getKotlin" in editor)) return
    const update = () => (lines = editor.getKotlin())
    const mark = (e: Event) => (marked = (e as CustomEvent<string[]>).detail)
    update()
    editor.addEventListener("program-change", update)
    editor.addEventListener("marking-change", mark)
    return () => {
      editor.removeEventListener("program-change", update)
      editor.removeEventListener("marking-change", mark)
    }
  })
</script>

{#if lines.length === 0}
  <p class="p-4 text-code-muted">Your blocks will appear here as Kotlin.</p>
{:else}
  <pre class="py-3 min-w-fit"><code
      >{#each lines as line, index (`${index}-${line.text}`)}<span
          class="line"
          class:active={line.blockId && marked.includes(line.blockId)}
          ><span class="number" aria-hidden="true">{index + 1}</span
          >{#each tokenizeKotlin(line.text) as { type, text }}{#if text === KOTLIN_HOLE}<span
                class="hole"
                title="Something is missing here">&nbsp;</span
              >{:else}<span class={type}>{text}</span>{/if}{/each}{"\n"}</span
        >{/each}</code
    ></pre>
{/if}

<style>
  pre {
    font-size: 0.9rem;
    line-height: 1.6;
    color: theme("colors.code.text");
    font-weight: 400;
    font-family: theme("fontFamily.mono");
  }
  .line {
    display: block;
    padding-right: 1rem;
    animation: changed 700ms ease-out;
  }
  .line.active {
    background: #ffc52440;
    box-shadow: inset 4px 0 #ffc524;
  }
  .number {
    display: inline-block;
    width: 2.75rem;
    padding-right: 1rem;
    text-align: right;
    color: theme("colors.code.line");
    user-select: none;
  }
  .keyword {
    color: #ff8fa3;
  }
  .string {
    color: #b4f8a0;
  }
  .number-literal {
    color: #ffc524;
  }
  .call {
    color: #a5c8ff;
  }
  .hole {
    display: inline-block;
    width: 2.25rem;
    height: 1.1rem;
    vertical-align: -0.15rem;
    border: 2px dashed #ffc524;
    background: #ffc52426;
  }
  @keyframes changed {
    from {
      background: #ae78fe80;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .line {
      animation: none;
    }
  }
</style>
