<script lang="ts">
  import Icon, { loadIcons } from "@iconify/svelte"
  import "@kutelabs/editor-mixed"
  import type { EditorMixed, ProgramChange } from "@kutelabs/editor-mixed"
  import { onMount } from "svelte"
  import type { MixedContentEditorConfiguration } from "../schema/challenge"
  import { clearSavedBlocks, readSavedBlocks, saveBlocks } from "../state/savedBlocks"
  import { editorLoadingState, editorRef } from "../state/state"

  const {
    data,
    challengeId,
    minimal = false,
  }: {
    data: MixedContentEditorConfiguration
    /** Changes are only saved if this is set */
    challengeId?: string
    minimal?: boolean
  } = $props()

  let ref: EditorMixed

  onMount(() => {
    const onChange = (e: Event) => {
      const { state, initial } = (e as CustomEvent<ProgramChange>).detail
      if (!challengeId || initial) return
      if (ref.isUnchanged) clearSavedBlocks(challengeId)
      else saveBlocks(challengeId, data, state)
    }
    ref.addEventListener("program-change", onChange)

    ref.updateComplete.then(() => {
      const saved = challengeId ? readSavedBlocks(challengeId, data) : null
      if (saved) ref.load(saved)
      editorRef.set(ref)
    })
    return () => ref.removeEventListener("program-change", onChange)
  })

  loadIcons(["svg-spinners:ring-resize"])
</script>

<editor-mixed {data} {minimal} useDefaultConfig bind:this={ref}></editor-mixed>
{#if $editorLoadingState}
  <div
    class="absolute top-0 left-0 w-full h-full flex items-center justify-center bg-beige-100 bg-opacity-50 backdrop-blur-[2px]">
    <Icon class="test-pending size-10" icon="svg-spinners:ring-resize" />
  </div>
{/if}
