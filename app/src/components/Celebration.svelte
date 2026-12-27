<script lang="ts">
  import { fly } from "svelte/transition"
  import { learner } from "../state/learner"
  import { celebrating } from "../state/state"

  const {
    image,
    nextUrl,
    nextTitle,
  }: { image: string; nextUrl?: string; nextTitle?: string } = $props()

  const praises = ["You did it", "That works", "I'm impressed", "Nailed it", "So good"]
  let praise = $state("")
  let nextLink = $state<HTMLAnchorElement>()

  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

  $effect(() => {
    if (!$celebrating) return
    const name = learner.getName()
    praise = praises[Math.floor(Math.random() * praises.length)] + (name ? `, ${name}!` : "!")
    nextLink?.focus({ preventScroll: true })
  })
</script>

<svelte:window onkeydown={e => e.key === "Escape" && celebrating.set(false)} />

{#if $celebrating}
  <div class="fixed inset-x-0 bottom-0 z-30 flex justify-center p-3 lg:p-6 pointer-events-none">
    <div
      role="status"
      transition:fly={{ y: reducedMotion ? 0 : 160, duration: reducedMotion ? 0 : 260 }}
      class="celebration pointer-events-auto relative flex items-end w-full max-w-2xl neo-panel bg-success">
      <img src={image} alt="" class="w-28 lg:w-44 -mt-10 flex-none" />
      <div
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 grow self-center p-4 lg:pr-6">
        <div>
          <p class="font-poppins font-black text-xl lg:text-2xl [overflow-wrap:anywhere]">{praise}</p>
          <button
            class="neo-link text-sm"
            onclick={() => celebrating.set(false)}>Keep playing here</button>
        </div>
        <a
          bind:this={nextLink}
          href={nextUrl ?? "/learn"}
          class="neo-button bg-primary text-center"
          data-astro-prefetch>
          {nextUrl ? "Next" : "All lessons"}
          {#if nextTitle}<span class="block text-xs font-medium">{nextTitle}</span>{/if}
        </a>
      </div>
    </div>
  </div>
{/if}
