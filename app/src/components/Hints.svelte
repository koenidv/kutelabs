<script lang="ts">
  import { slide } from "svelte/transition"

  const { hints }: { hints: string[] } = $props()
  let shown = $state(0)
</script>

{#if hints.length}
  <div class="flex flex-col gap-2 items-start">
    <div aria-live="polite" class="w-full flex flex-col gap-2">
      {#each hints.slice(0, shown) as hint, index}
        <p
          transition:slide={{ duration: 150 }}
          class="w-full border-2 border-black bg-[#FFF3CC] px-3 py-2 text-sm">
          <b class="font-semibold">Hint {index + 1}</b>
          {hint}
        </p>
      {/each}
    </div>
    {#if shown < hints.length}
      <button
        onclick={() => shown++}
        class="text-sm font-semibold underline decoration-2 decoration-[#FFC524] underline-offset-4 hover:bg-[#FFC524] py-1">
        {shown === 0 ? "Stuck? Get a hint" : "Another hint"}
      </button>
    {/if}
  </div>
{/if}
