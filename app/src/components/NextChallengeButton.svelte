<script lang="ts">
  import { challengeCompleted } from "../state/state"

  const { nextUrl, nextTitle }: { nextUrl?: string; nextTitle?: string } = $props()
</script>

{#if $challengeCompleted}
  <a href={nextUrl ?? "/learn"} class="neo-button bg-[#B4F8A0] text-center" data-astro-prefetch>
    {nextUrl ? "Next lesson" : "All lessons"}
    {#if nextTitle}<span class="block text-xs font-medium">{nextTitle}</span>{/if}
  </a>
{/if}
