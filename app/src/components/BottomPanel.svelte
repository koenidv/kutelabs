<script lang="ts">
  import { logState } from "../state/state"
  import Kotlin from "./Kotlin.svelte"
  import Logs from "./Logs.svelte"

  const { showKotlin }: { showKotlin: boolean } = $props()

  type Tab = "kotlin" | "output"
  let tab = $state<Tab>(showKotlin ? "kotlin" : "output")
  let open = $state(true)

  // show what the program does as soon as it prints something
  let previousLogs = 0
  $effect(() => {
    if ($logState.length > previousLogs) {
      tab = "output"
      open = true
    }
    previousLogs = $logState.length
  })

  function select(selected: Tab) {
    if (tab === selected) open = !open
    else open = true
    tab = selected
  }

  const tabs: { id: Tab; label: string }[] = [
    ...(showKotlin ? [{ id: "kotlin" as const, label: "Kotlin" }] : []),
    { id: "output", label: "Output" },
  ]
</script>

<section aria-label="Kotlin and output" class="flex-none border-t-4 border-black bg-code">
  <div class="flex bg-beige-200 border-b-2 border-black">
    <div class="flex" role="tablist">
    {#each tabs as { id, label }}
      <button
        role="tab"
        id="tab-{id}"
        aria-selected={tab === id && open}
        aria-controls="bottom-panel"
        onclick={() => select(id)}
        class="px-5 py-1.5 text-sm font-semibold border-r-2 border-black transition-colors {tab ===
          id && open
          ? 'bg-code text-white'
          : 'hover:bg-beige-100'}">
        {label}
        {#if id === "output" && $logState.length > 0 && !(tab === "output" && open)}
          <span class="ml-1 px-1.5 bg-primary text-black text-xs">{$logState.length}</span>
        {/if}
      </button>
    {/each}
    </div>
    <button
      class="ml-auto px-4 hover:bg-beige-100"
      aria-expanded={open}
      aria-controls="bottom-panel"
      aria-label={open ? "Hide this panel" : "Show this panel"}
      onclick={() => (open = !open)}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        aria-hidden="true"
        class="transition-transform {open ? '' : 'rotate-180'}">
        <path
          d="M5 9l7 7l7-7"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round" />
      </svg>
    </button>
  </div>
  {#if open}
    <div
      id="bottom-panel"
      role="tabpanel"
      aria-labelledby="tab-{tab}"
      tabindex="0"
      class="h-[clamp(6.5rem,19dvh,13rem)] lg:h-[clamp(7rem,24vh,13rem)] overflow-auto">
      {#if tab === "kotlin"}<Kotlin />{:else}<Logs />{/if}
    </div>
  {/if}
</section>
