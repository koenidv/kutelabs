<script lang="ts">
  import { onMount } from "svelte"
  import { currentUser, loadUser } from "../../state/auth"
  import { deleteAccount, signOut } from "../../state/learner"
  import { AuthError } from "../../state/authClient"
  import AuthForm from "./AuthForm.svelte"

  const { image }: { image: string } = $props()

  let dialog = $state<HTMLDialogElement>()
  let isDeleting = $state(false)
  let password = $state("")
  let error = $state("")

  onMount(() => void loadUser())

  function open() {
    isDeleting = false
    password = ""
    error = ""
    dialog?.showModal()
  }

  async function attempt(action: () => Promise<unknown>) {
    error = ""
    try {
      await action()
      location.reload()
    } catch (e) {
      error = e instanceof AuthError ? e.message : "Something went wrong. Please try again."
    }
  }
</script>

{#if $currentUser}
  <button class="border-2 border-black bg-white px-3 py-1.5 text-sm font-semibold max-w-48 truncate" onclick={open}>
    {$currentUser.name}
  </button>
{:else if $currentUser === null}
  <button class="text-sm font-semibold underline underline-offset-4 hover:no-underline text-right" onclick={open}>
    Sign in<span class="max-sm:hidden">{" to keep your progress everywhere"}</span>
  </button>
{/if}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  onclick={e => e.target === dialog && dialog?.close()}
  aria-labelledby="account-title"
  class="border-4 border-black bg-beige-50 shadow-[8px_8px_0_black] p-0 w-[min(28rem,92vw)]">
  {#if $currentUser}
    <div class="p-6 lg:p-8 flex flex-col gap-4">
      <h2 id="account-title" class="font-poppins font-black text-2xl">Hey {$currentUser.name}!</h2>
      <p class="text-sm">
        You're signed in as <b class="block truncate">{$currentUser.email}</b> Your progress is saved to your account.
      </p>
      {#if isDeleting}
        <form
          class="border-2 border-black bg-[#ffb8c4] p-4 flex flex-col gap-3 text-sm"
          onsubmit={e => {
            e.preventDefault()
            attempt(() => deleteAccount(password))
          }}>
          <p><b>This deletes your account and its progress for good.</b></p>
          <label class="flex flex-col gap-1">
            Your password, if you have one
            <input
              type="password"
              bind:value={password}
              autocomplete="current-password"
              class="border-2 border-black bg-white px-3 py-2 text-base" />
          </label>
          <button class="neo-button bg-white">Delete my account</button>
        </form>
      {/if}
      {#if error}<p role="alert" class="text-sm font-semibold">{error}</p>{/if}
      <div class="flex justify-between items-center gap-4">
        <button class="text-sm underline underline-offset-4" onclick={() => (isDeleting = !isDeleting)}>
          {isDeleting ? "Keep my account" : "Delete account"}
        </button>
        <button class="neo-button bg-[#FFC524]" onclick={() => attempt(signOut)}>Sign out</button>
      </div>
    </div>
  {:else}
    <div class="flex items-end justify-between gap-4 border-b-4 border-black bg-[#d9c7ff] pl-6 lg:pl-8 pr-4">
      <h2 id="account-title" class="font-poppins font-black text-2xl leading-tight py-6">
        Boozle remembers you
      </h2>
      <img src={image} alt="" class="w-28 flex-none mt-3" />
    </div>
    <div class="p-6 lg:p-8"><AuthForm onDone={() => location.reload()} /></div>
  {/if}
</dialog>
