<script lang="ts">
  import { onMount } from "svelte"
  import { slide } from "svelte/transition"
  import type { Quiz } from "../schema/challenge"
  import { completeChallenge, prepareConfetti } from "../state/completeChallenge"
  import { getChallengeCompleted } from "../state/completedChallenges"
  import { challengeCompleted } from "../state/state"

  const { config, challengeId, image }: { config: Quiz; challengeId: string; image?: string } =
    $props()

  let current = $state(0)
  /** Options that were chosen for the current question */
  let chosen = $state<number[]>([])
  let done = $state(false)
  let heading = $state<HTMLHeadingElement>()

  const question = $derived(config.questions[current])
  const isSolved = $derived(chosen.some(it => question.options[it].correct))

  onMount(async () => {
    prepareConfetti()
    if (await getChallengeCompleted(challengeId)) challengeCompleted.set(true)
  })

  function choose(index: number) {
    if (isSolved || chosen.includes(index)) return
    chosen = [...chosen, index]
  }

  function next() {
    if (current < config.questions.length - 1) {
      current++
      chosen = []
      heading?.focus()
    } else {
      done = true
      completeChallenge(challengeId)
    }
  }
  function restart() {
    current = 0
    chosen = []
    done = false
  }
</script>

<div class="mx-auto w-full max-w-3xl flex flex-col gap-6 pb-32">
  <div class="flex gap-1.5" role="img" aria-label="Question {current + 1} of {config.questions.length}">
    {#each config.questions as _, index}
      <div
        class="h-3 grow border-2 border-black transition-colors {index < current || done
          ? 'bg-[#52AC74]'
          : index === current
            ? 'bg-[#FFC524]'
            : 'bg-beige-50'}">
      </div>
    {/each}
  </div>

  <div class="border-4 border-black bg-beige-50 shadow-[8px_8px_0_black]">
    <div class="flex items-end justify-between gap-4 border-b-4 border-black bg-[#d9c7ff] px-5 lg:px-8">
      <h2
        bind:this={heading}
        tabindex="-1"
        class="font-poppins font-black text-xl lg:text-2xl py-6 outline-none whitespace-pre-line">
        {question.question}
      </h2>
      {#if image}<img src={image} alt="" class="w-24 lg:w-36 flex-none mt-3" />{/if}
    </div>

    <ul class="!list-none !p-5 lg:!p-8 flex flex-col gap-3">
      {#each question.options as option, index (`${current}-${index}`)}
        {@const isChosen = chosen.includes(index)}
        <li class="!m-0">
          <button
            onclick={() => choose(index)}
            aria-disabled={isSolved || isChosen}
            class="w-full text-left border-2 border-black px-4 py-3 transition-colors whitespace-pre-line {isChosen
              ? option.correct
                ? 'bg-[#B4F8A0]'
                : 'bg-[#ffb8c4] shake'
              : isSolved
                ? 'opacity-50 cursor-default'
                : 'bg-white shadow-[4px_4px_0_black] hover:bg-[#FFF3CC] active:shadow-none active:translate-x-1 active:translate-y-1'}">
            {option.text}
          </button>
          {#if isChosen}
            <p transition:slide={{ duration: 150 }} class="px-4 py-2 text-sm" role="status">
              <b>{option.correct ? "Yes!" : "Not quite."}</b>
              {option.explanation}
            </p>
          {/if}
        </li>
      {/each}
    </ul>
  </div>

  <div class="flex justify-end">
    {#if done}
      <button class="neo-button bg-beige-300" onclick={restart}>Play again</button>
    {:else}
      <button class="neo-button bg-[#FFC524]" disabled={!isSolved} onclick={next}>
        {current < config.questions.length - 1 ? "Next question" : "Finish"}
      </button>
    {/if}
  </div>
</div>

<style>
  .shake {
    animation: shake 200ms;
  }
  @keyframes shake {
    25% {
      transform: translateX(5px);
    }
    75% {
      transform: translateX(-5px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .shake {
      animation: none;
    }
  }
</style>
