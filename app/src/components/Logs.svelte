<script lang="ts">
  import type { LogType } from "@kutelabs/client-runner"
  import { logState } from "../state/state"

  let container: HTMLDivElement

  const colors: Partial<Record<LogType, string>> = {
    error: "text-[#ff8fa3]",
    warn: "text-primary",
  }
  const getLogText = (log: any[]) => log.map(it => String(it)).join(", ")

  // keep the newest line visible
  $effect(() => {
    if ($logState.length) container?.parentElement?.scrollTo({ top: 1e9 })
  })
</script>

<div
  bind:this={container}
  role="log"
  aria-label="Output of your program"
  class="kt-logs p-3 font-mono font-normal text-[0.9rem] leading-relaxed text-code-text">
  {#each $logState as { log, type }}
    <p class="log whitespace-pre-wrap break-words {colors[type] ?? ''}">
      <span class="select-none text-code-line pr-2" aria-hidden="true">›</span>{#if getLogText(log)}{getLogText(log)}{:else}<i class="text-code-muted">an empty line</i>{/if}
    </p>
  {:else}
    <p class="text-code-muted">Press run. Whatever your program prints shows up here.</p>
  {/each}
</div>

<style>
  .log {
    animation: pop 140ms ease-out;
  }
  @keyframes pop {
    from {
      transform: translateY(6px);
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .log {
      animation: none;
    }
  }
</style>
