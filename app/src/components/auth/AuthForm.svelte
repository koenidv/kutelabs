<script lang="ts">
  import { onMount } from "svelte"
  import { authClient, getSignInError } from "../../state/auth"
  import { AuthError } from "../../state/authClient"
  import GoogleIcon from "../../icons/google.svelte"

  let error = $state("")
  let busy = $state(false)
  let isAvailable = $state(true)

  onMount(() => {
    error = getSignInError() ?? ""
    authClient.canSignIn().then(
      it => (isAvailable = it),
      () => {} // signing in will tell if the server can't be reached
    )
    // the page can be restored as it was when going back from Google
    const reset = () => (busy = false)
    addEventListener("pageshow", reset)
    return () => removeEventListener("pageshow", reset)
  })

  async function signIn() {
    busy = true
    error = ""
    try {
      location.href = await authClient.signIn(location.href)
    } catch (e) {
      if (!(e instanceof AuthError)) console.error(e)
      error = e instanceof AuthError ? e.message : "Something went wrong. Please try again."
      busy = false
    }
  }
</script>

<div class="flex flex-col gap-4">
  {#if isAvailable}
    {#if error}<p role="alert" class="neo-note bg-error text-sm">{error}</p>{/if}
    <button
      class="neo-button bg-white flex items-center justify-center gap-3"
      disabled={busy}
      onclick={signIn}>
      <GoogleIcon />
      {busy ? "One moment…" : "Continue with Google"}
    </button>
    <p class="text-sm">New here? Your account is created when you sign in for the first time.</p>
  {:else}
    <p role="status" class="neo-note bg-error text-sm">
      Signing in isn't possible right now. Please try again later.
    </p>
  {/if}
</div>
