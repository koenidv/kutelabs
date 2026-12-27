<script lang="ts">
  import { onMount } from "svelte"
  import { authClient } from "../../state/auth"
  import { AuthError } from "../../state/authClient"

  let token = $state<string | null>(null)
  let password = $state("")
  let error = $state("")
  let isDone = $state(false)

  onMount(() => {
    token = new URLSearchParams(location.search).get("token")
    if (!token) error = "This link doesn't work anymore. Please ask for a new one."
    // don't leave the token in the history
    history.replaceState(null, "", location.pathname)
  })

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    error = ""
    try {
      await authClient.resetPassword(token!, password)
      isDone = true
    } catch (e) {
      error = e instanceof AuthError ? e.message : "Something went wrong. Please try again."
    }
  }
</script>

{#if isDone}
  <p role="status">All set! You can sign in with your new password now.</p>
  <a href="/learn" class="neo-button bg-[#FFC524]">Go to the lessons</a>
{:else}
  {#if token}
    <form class="flex flex-col gap-4 w-full max-w-sm" onsubmit={submit}>
      <label class="flex flex-col gap-1 text-sm font-semibold text-left">
        New password
        <input
          type="password"
          bind:value={password}
          required
          minlength="8"
          autocomplete="new-password"
          class="border-2 border-black bg-white px-3 py-2 text-base font-medium" />
      </label>
      <button class="neo-button bg-[#FFC524]">Save password</button>
    </form>
  {/if}
  {#if error}
    <p role="alert" class="border-2 border-black bg-[#ffb8c4] p-3 text-sm">{error}</p>
    <a href="/learn" class="underline underline-offset-4">Go to the lessons</a>
  {/if}
{/if}
