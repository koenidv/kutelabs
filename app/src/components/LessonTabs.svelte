<script lang="ts">
  import { TestResult } from "@kutelabs/client-runner/src"
  import { celebrating, challengeCompleted, lessonView, testState } from "../state/state"

  // the layout is done with css, so nothing moves while this is loading
  $effect(() => {
    document.querySelector("#kutelabs")?.setAttribute("data-view", $lessonView)
  })

  const hasFailed = $derived(
    Object.values($testState).some(it => it.state === TestResult.Failed)
  )
  const tabs = [
    { id: "story", label: "Story" },
    { id: "build", label: "Build" },
  ] as const
</script>

<div
  role="group"
  aria-label="What to show"
  class="flex grow h-12 border-2 border-black shadow-control">
  {#each tabs as { id, label } (id)}
    <button
      aria-pressed={$lessonView === id}
      onclick={() => {
        celebrating.set(false)
        lessonView.set(id)
      }}
      class="grow text-sm font-semibold {$lessonView === id
        ? 'bg-black text-white'
        : 'bg-beige-50'}">
      {label}
      {#if id === "story" && hasFailed}
        <span class="inline-block ml-1 px-1.5 text-xs font-bold bg-error text-black border border-black"
          >!<span class="sr-only"> Something isn't right yet</span></span>
      {:else if id === "story" && $challengeCompleted}
        ✓<span class="sr-only"> Done</span>
      {/if}
    </button>
  {/each}
</div>
