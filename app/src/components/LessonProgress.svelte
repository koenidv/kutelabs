<script lang="ts">
  import { onMount } from "svelte"
  import { learner } from "../state/learner"
  import { challengeCompleted } from "../state/state"

  type Props = { section: string; lessons: { id: string; title: string }[]; current: string }
  const { section, lessons, current }: Props = $props()

  let completed = $state<string[]>([])
  onMount(() => {
    completed = learner.getLocal()
    learner.getCompleted().then(it => (completed = it))
  })

  const isDone = (id: string) => completed.includes(id) || (id === current && $challengeCompleted)
  const position = $derived(lessons.findIndex(it => it.id === current) + 1)
</script>

<nav class="flex items-center gap-3" aria-label="{section}, lesson {position} of {lessons.length}">
  <span class="text-sm max-lg:hidden" aria-hidden="true">{section}</span>
  <div class="flex" class:hidden={lessons.length < 2}>
    {#each lessons as { id, title } (id)}
      <a
        href="/learn/{id}"
        {title}
        aria-label="{title}{isDone(id) ? ', done' : ''}"
        aria-current={id === current ? "page" : undefined}
        class="group flex items-center h-9 px-px lg:px-0.5">
        <span
          class="block w-2.5 lg:w-4 border-2 border-black transition-colors {id === current
            ? 'h-5'
            : 'h-3'} {isDone(id)
            ? 'bg-done'
            : id === current
              ? 'bg-primary'
              : 'bg-beige-50 group-hover:bg-highlight'}">
        </span>
      </a>
    {/each}
  </div>
</nav>
