<script lang="ts">
  import { onMount } from "svelte"
  import { currentUser, loadUser } from "../../state/auth"
  import AuthForm from "./AuthForm.svelte"

  const { image }: { image: string } = $props()

  let dialog = $state<HTMLDialogElement>()

  onMount(() => void loadUser())
  $effect(() => {
    if ($currentUser === null) dialog?.showModal()
    else dialog?.close()
  })
</script>

<dialog
  bind:this={dialog}
  oncancel={e => e.preventDefault()}
  aria-labelledby="gate-title"
  class="neo-panel bg-beige-50 p-0 w-[min(28rem,92vw)]">
  <div class="flex items-end justify-between gap-4 border-b-4 border-black bg-accent pl-6 lg:pl-8 pr-4">
    <div class="py-5">
      <h2 id="gate-title" class="font-poppins font-black text-2xl leading-tight">
        Whoa, you made it pretty far!
      </h2>
      <p class="text-sm pt-2">Real Kotlin runs on Boozle's server, and that needs a free account.</p>
    </div>
    <img src={image} alt="" class="w-28 flex-none mt-3" />
  </div>
  <div class="p-6 lg:p-8 flex flex-col gap-5">
    <AuthForm />
    <a href="/learn" class="neo-link text-sm w-fit">← Back to all lessons</a>
  </div>
</dialog>
