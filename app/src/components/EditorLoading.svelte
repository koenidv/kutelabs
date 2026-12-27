<script lang="ts">
  import { fade } from "svelte/transition"
  import SpinnerIcon from "../icons/spinner-animated.svelte"
  import { editorLoadingState } from "../state/state"
</script>

<!-- Shown while the server compiles Kotlin -->
{#if $editorLoadingState}
  <div
    transition:fade={{ duration: 150 }}
    class="absolute inset-0 flex items-center justify-center bg-beige-900/40">
    <p
      role="status"
      class="flex items-center gap-3 border-[3px] border-black shadow-card bg-beige-50 px-5 py-3 font-semibold">
      <SpinnerIcon class="size-6" />
      Reading your Kotlin…
    </p>
  </div>
{/if}
