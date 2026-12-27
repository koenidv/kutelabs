<script lang="ts">
  import { onMount } from "svelte"
  import { MixedExecutionWrapper } from "../execution/MixedExecutionWrapper"
  import type { MixedContentEditorConfiguration } from "../schema/challenge"
  import { logState, snackbarState } from "../state/state"
  import EditorMixedWrapper from "./EditorMixedWrapper.svelte"
  import Kotlin from "./Kotlin.svelte"

  const { character }: { character: string } = $props()

  const text = (value: string) => ({ type: "value", data: { type: "string", value } })
  const number = (value: number) => ({ type: "value", data: { type: "int", value } })
  const print = { type: "expression", data: { expression: "Println" } }

  const data = {
    type: "mixed",
    mainFunction: "main",
    initialBlocks: [
      {
        coordinates: { x: 0, y: 0 },
        block: {
          type: "function",
          data: { name: "main" },
          connectedBlocks: [
            {
              on: "inner",
              ...print,
              connectedBlocks: [
                { on: "input", ...text("Hi, I'm Boozle!") },
                {
                  on: "after",
                  type: "repeat",
                  connectedBlocks: [
                    { on: "input", ...number(3) },
                    {
                      on: "inner",
                      ...print,
                      connectedBlocks: [{ on: "input", ...text("Boop!") }],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    ],
    initialDrawerBlocks: [
      { ...print, count: -1 },
      { ...text("Yay!"), count: -1 },
      { type: "repeat", count: -1 },
      { ...number(5), count: -1 },
    ],
  } as unknown as MixedContentEditorConfiguration

  const execution = new MixedExecutionWrapper([{ args: [[]], run: {} }], {
    language: "js",
    appFeatures: [],
  })
  const running = execution.running

  onMount(() => {
    if (!execution.speed.get()) execution.speed.set("medium")
    return () => execution.stop()
  })

  const said = $derived(
    $snackbarState[0]?.message ??
      $logState.at(-1)?.log.join(", ") ??
      "Change my program, then press run!"
  )
</script>

<!-- Boozle looks over the upper edge of the editor, which hides where the drawing ends -->
<div class="relative w-full">
  <div class="flex items-end justify-end gap-5 max-lg:flex-row-reverse lg:absolute lg:bottom-full lg:right-8 -mb-1.5 pointer-events-none">
    <div class="grow lg:w-60 mb-8 lg:mb-20">
      {#key said + $logState.length}
        <p class="bubble" role="status">{said}</p>
      {/key}
    </div>
    <img src={character} alt="Boozle, a small green monster with a hoodie" class="w-32 lg:w-64 flex-none" />
  </div>

  <div class="relative border-4 border-black bg-white shadow-[8px_8px_0_black] min-w-0">
    <div class="relative h-[24rem] lg:h-[25rem] overflow-hidden">
      <EditorMixedWrapper {data} minimal />
    </div>
    <div class="grid lg:grid-cols-[minmax(0,1fr)_auto] border-t-4 border-black bg-[#0D1116]">
      <div class="h-44 overflow-auto" role="region" aria-label="The same program in Kotlin"><Kotlin /></div>
      <button
        class="lg:w-32 p-4 text-xl font-poppins font-black border-black max-lg:border-t-4 lg:border-l-4 transition-colors {$running
          ? 'bg-rose-300'
          : 'bg-[#FFC524] hover:bg-[#ffd75e]'}"
        onclick={() => ($running ? execution.stop() : execution.run())}>
        {$running ? "Stop" : "Run"}
      </button>
    </div>
  </div>
</div>

<style>
  .bubble {
    position: relative;
    border: 3px solid black;
    background: white;
    padding: 0.75rem 1rem;
    font-weight: 600;
    text-align: center;
    overflow-wrap: anywhere;
    animation: say 160ms ease-out;
  }
  .bubble::after {
    content: "";
    position: absolute;
    width: 16px;
    height: 16px;
    background: white;
    border: solid black;
    border-width: 0 3px 3px 0;
    right: -10px;
    bottom: 1rem;
    transform: rotate(-45deg);
  }
  @media (max-width: 1023px) {
    .bubble::after {
      left: -10px;
      right: auto;
      transform: rotate(135deg);
    }
  }
  @keyframes say {
    from {
      transform: scale(0.92);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bubble {
      animation: none;
    }
  }
</style>
