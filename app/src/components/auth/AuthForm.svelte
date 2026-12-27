<script lang="ts">
  import { onMount } from "svelte"
  import { authClient, setUser } from "../../state/auth"
  import { learner } from "../../state/learner"
  import { AuthError, type AuthOptions, type Provider } from "../../state/authClient"

  const { onDone }: { onDone?: () => void } = $props()

  type Mode = "signUp" | "signIn" | "forgot"
  let mode = $state<Mode>("signUp")
  let options = $state<AuthOptions>({ providers: [], passwordReset: false })
  let name = $state("")
  let email = $state("")
  let password = $state("")
  let error = $state("")
  let mailSent = $state(false)
  let busy = $state(false)

  const providerNames: Record<Provider, string> = { github: "GitHub", google: "Google" }
  const submitLabels: Record<Mode, string> = {
    signUp: "Create account",
    signIn: "Sign in",
    forgot: "Send me a link",
  }

  onMount(() => {
    // the name might already be known from the first lesson
    name = learner.getName() ?? ""
    authClient.getOptions().then(
      it => (options = it),
      () => {} // signing in will tell if the server is not available
    )
  })

  function show(next: Mode) {
    mode = next
    error = ""
    mailSent = false
  }

  async function attempt(action: () => Promise<void>) {
    if (busy) return
    busy = true
    error = ""
    try {
      await action()
    } catch (e) {
      if (!(e instanceof AuthError)) console.error(e)
      error = e instanceof AuthError ? e.message : "Something went wrong. Please try again."
    } finally {
      busy = false
    }
  }

  const submit = (e: SubmitEvent) => {
    e.preventDefault()
    return attempt(async () => {
      if (mode === "forgot") {
        await authClient.requestPasswordReset(email, `${location.origin}/reset-password`)
        mailSent = true
        return
      }
      setUser(
        mode === "signUp"
          ? await authClient.signUp(name, email, password)
          : await authClient.signIn(email, password)
      )
      onDone?.()
    })
  }

  const continueWith = (provider: Provider) =>
    attempt(async () => {
      location.href = await authClient.signInWith(provider, location.href)
    })
</script>

<div class="flex flex-col gap-4">
  {#if mode !== "forgot"}
    <div class="grid grid-cols-2 border-2 border-black" role="group" aria-label="New here?">
      <button class="tab" aria-pressed={mode === "signUp"} onclick={() => show("signUp")}>I'm new</button>
      <button class="tab" aria-pressed={mode === "signIn"} onclick={() => show("signIn")}>
        I have an account
      </button>
    </div>

    {#each options.providers as provider (provider)}
      <button class="neo-button bg-white" disabled={busy} onclick={() => continueWith(provider)}>
        Continue with {providerNames[provider]}
      </button>
    {/each}
    {#if options.providers.length > 0}<p class="text-sm text-center">or</p>{/if}
  {/if}

  {#if mailSent}
    <p role="status" class="border-2 border-black bg-[#B4F8A0] p-3">
      If there is an account for {email}, a link is on its way. Have a look at your mails!
    </p>
  {:else}
    <form class="flex flex-col gap-3" onsubmit={submit}>
      {#if mode === "signUp"}
        <label>
          What should Boozle call you?
          <input bind:value={name} required maxlength="50" autocomplete="nickname" />
        </label>
      {/if}
      <label>
        Email
        <input type="email" bind:value={email} required autocomplete="email" />
      </label>
      {#if mode !== "forgot"}
        <label>
          Password
          <input
            type="password"
            bind:value={password}
            required
            minlength={mode === "signUp" ? 8 : undefined}
            autocomplete={mode === "signUp" ? "new-password" : "current-password"} />
        </label>
      {/if}
      {#if error}<p role="alert" class="border-2 border-black bg-[#ffb8c4] p-3 text-sm">{error}</p>{/if}
      <button class="neo-button bg-[#FFC524] mt-1" disabled={busy}>
        {busy ? "One moment…" : submitLabels[mode]}
      </button>
    </form>
  {/if}

  {#if mode === "forgot"}
    <button class="link" onclick={() => show("signIn")}>Back to sign in</button>
  {:else if mode === "signIn" && options.passwordReset}
    <button class="link" onclick={() => show("forgot")}>I forgot my password</button>
  {/if}
</div>

<style>
  .tab {
    @apply px-2 py-2 text-sm font-semibold;
  }
  .tab[aria-pressed="true"] {
    @apply bg-black text-white;
  }
  .link {
    @apply text-sm underline underline-offset-4 hover:no-underline w-fit;
  }
  label {
    @apply flex flex-col gap-1 text-sm font-semibold;
  }
  input {
    @apply border-2 border-black bg-white px-3 py-2 text-base font-medium;
  }
</style>
