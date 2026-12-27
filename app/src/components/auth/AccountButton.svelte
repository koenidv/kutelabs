<script lang="ts">
  import { onMount } from "svelte"
  import { currentUser, getSignInError, loadUser } from "../../state/auth"
  import { deleteAccount, learner, signOut } from "../../state/learner"
  import { AuthError } from "../../state/authClient"
  import AuthForm from "./AuthForm.svelte"

  const { image }: { image: string } = $props()

  let dialog = $state<HTMLDialogElement>()
  const name = $derived($currentUser ? learner.nameFor($currentUser) : "")
  let isDeleting = $state(false)
  let error = $state("")

  onMount(async () => {
    const hasFailed = getSignInError() !== null
    if (!(await loadUser()) && hasFailed) open()
  })

  function open() {
    isDeleting = false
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
  <button class="neo-control bg-beige-300 px-3 h-9 text-sm font-semibold max-w-48 truncate" onclick={open}>
    {name}
  </button>
{:else if $currentUser === null}
  <button class="neo-link text-sm font-semibold text-right" onclick={open}>
    Sign in<span class="max-sm:hidden">{" to keep your progress everywhere"}</span>
  </button>
{/if}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  onclick={e => e.target === dialog && dialog?.close()}
  aria-labelledby="account-title"
  class="neo-panel bg-beige-50 p-0 w-[min(28rem,92vw)]">
  {#if $currentUser}
    <div class="p-6 lg:p-8 flex flex-col gap-4">
      <h2 id="account-title" class="font-poppins font-black text-2xl [overflow-wrap:anywhere]">Hey {name}!</h2>
      <p class="text-sm">
        You're signed in as <b class="block truncate">{$currentUser.email}</b> Your progress is saved to your account.
      </p>
      {#if isDeleting}
        <div class="neo-note bg-error !p-4 flex flex-col gap-3 text-sm">
          <p><b>This deletes your account and its progress for good.</b></p>
          <button class="neo-button bg-white" onclick={() => attempt(deleteAccount)}>Delete my account</button>
        </div>
      {/if}
      {#if error}<p role="alert" class="text-sm font-semibold">{error}</p>{/if}
      <div class="flex justify-between items-center gap-4">
        <button class="neo-link text-sm" onclick={() => (isDeleting = !isDeleting)}>
          {isDeleting ? "Keep my account" : "Delete account"}
        </button>
        <button class="neo-button bg-primary" onclick={() => attempt(signOut)}>Sign out</button>
      </div>
    </div>
  {:else}
    <div class="flex items-end justify-between gap-4 border-b-4 border-black bg-accent pl-6 lg:pl-8 pr-4">
      <h2 id="account-title" class="font-poppins font-black text-2xl leading-tight py-6">
        Boozle remembers you
      </h2>
      <img src={image} alt="" class="w-28 flex-none mt-3" />
    </div>
    <div class="p-6 lg:p-8"><AuthForm /></div>
  {/if}
</dialog>
