<script lang="ts">
  import { challengeCompleted, lessonView } from "../state/state"

  // the layout is done with css, so nothing moves while this is loading
  $effect(() => {
    document.querySelector("#kutelabs")?.setAttribute("data-view", $lessonView)
  })
</script>

<div role="tablist" aria-label="Lesson" class="flex grow h-full border-2 border-black">
  {#each [{ id: "story", label: "Story" }, { id: "build", label: "Build" }] as const as { id, label }}
    <button
      role="tab"
      aria-selected={$lessonView === id}
      onclick={() => lessonView.set(id)}
      class="grow text-sm font-semibold {$lessonView === id ? 'bg-black text-white' : 'bg-beige-50'}">
      {label}{id === "story" && $challengeCompleted ? " ✓" : ""}
    </button>
  {/each}
</div>
