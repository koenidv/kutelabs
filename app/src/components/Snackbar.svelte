<script lang="ts">
  import { consumedMessage, snackbarState, type SnackbarMessage } from "../state/state"
  import ElevatedBox from "./ElevatedBox.svelte"
  import CloseIcon from "../icons/close.svelte"

  let displayMessage: SnackbarMessage | undefined = undefined
  let messageConsumer: Timer

  function startMessageConsumption() {
    displayMessage = undefined
    if (messageConsumer) clearInterval(messageConsumer)
    if ($snackbarState.length == 0) return

    const newMessage = $snackbarState[0]
    setTimeout(() => (displayMessage = newMessage), 0)

    if (newMessage.duration >= 0) {
      const id = newMessage?.id
      messageConsumer = setInterval(() => {
        if (newMessage && newMessage.id == id) {
          consumedMessage(id)
        }
      }, newMessage.duration)
    }
  }

  $: $snackbarState, startMessageConsumption()

  function typeToColor(type: string) {
    switch (type) {
      case "error":
        return "bg-[#ffb8c4]"
      case "success":
        return "bg-[#B4F8A0]"
      case "info":
        return "bg-[#FFF3CC]"
      default:
        return "bg-white"
    }
  }
</script>

{#if displayMessage}
  <div role="status" class={`messagebox absolute z-10 bottom-4 left-4 right-16 lg:right-52 w-fit`}>
    <ElevatedBox elevation={1}>
      <div class={`flex flex-row gap-4 p-4 ${typeToColor(displayMessage.type)}`}>
        <p>{displayMessage.message}</p>
        <button
          on:click={() => displayMessage && consumedMessage(displayMessage.id)}
          aria-label="Close message"><CloseIcon /></button>
      </div>
    </ElevatedBox>
  </div>
{/if}

<style>
  .messagebox {
    animation: slideIn 150ms ease-out;
  }
  @keyframes slideIn {
    from {
      bottom: 0rem;
      opacity: 0;
    }
    to {
      bottom: 1rem;
      opacity: 1;
    }
  }
</style>
