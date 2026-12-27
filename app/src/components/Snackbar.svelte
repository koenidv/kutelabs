<script lang="ts">
  import { fly } from "svelte/transition"
  import CloseIcon from "../icons/close.svelte"
  import { consumedMessage, snackbarState, type SnackbarType } from "../state/state"

  const message = $derived($snackbarState[0])

  $effect(() => {
    if (!message || message.duration < 0) return
    const { id } = message
    const timer = setTimeout(() => consumedMessage(id), message.duration)
    return () => clearTimeout(timer)
  })

  const colors: Record<SnackbarType, string> = {
    error: "bg-error",
    success: "bg-success",
    info: "bg-info",
    warning: "bg-info",
  }
</script>

<!-- Stays above the buttons of the editor on small screens, and next to them on large ones -->
<div
  role="status"
  class="absolute z-10 inset-x-3 bottom-16 lg:bottom-4 lg:left-4 lg:right-52 flex pointer-events-none">
  {#if message}
    {#key message.id}
      <div
        in:fly={{ y: 16, duration: 150 }}
        class="messagebox pointer-events-auto flex items-start gap-2 max-w-xl border-[3px] border-black shadow-card pl-4 {colors[
          message.type
        ]}">
        <p class="py-3 text-sm lg:text-base">{message.message}</p>
        <button
          class="flex-none flex items-center justify-center w-11 h-11"
          onclick={() => consumedMessage(message.id)}
          aria-label="Close message"><CloseIcon /></button>
      </div>
    {/key}
  {/if}
</div>
