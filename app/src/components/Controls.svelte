<script lang="ts">
  import { onMount } from "svelte"
  import { CodeExecutionWrapper } from "../execution/CodeExecutionWrapper"
  import { MixedExecutionWrapper } from "../execution/MixedExecutionWrapper"
  import PlayIcon from "../icons/play.svelte"
  import ResetIcon from "../icons/reset.svelte"
  import FastIcon from "../icons/speed-fast.svelte"
  import MediumIcon from "../icons/speed-medium.svelte"
  import SlowIcon from "../icons/speed-slow.svelte"
  import StopIcon from "../icons/stop.svelte"
  import type { Challenge } from "../schema/challenge"
  import { completeChallenge, prepareConfetti } from "../state/completeChallenge"
  import { learner } from "../state/learner"
  import { challengeCompleted, displayMessage, lessonView } from "../state/state"

  const {
    id: challengeId,
    tests,
    environment,
    editorType,
    confetti: confettiEnabled,
  }: {
    id: string
    tests: Challenge["tests"]
    environment: Challenge["environment"]
    editorType: Challenge["editor"]["type"]
    confetti: boolean
  } = $props()

  const execution =
    editorType == "mixed"
      ? new MixedExecutionWrapper(tests, environment)
      : new CodeExecutionWrapper(tests, environment)

  const executionRunning = execution.running
  const speed = execution instanceof MixedExecutionWrapper ? execution.speed : undefined

  /** Tools for working on kutelabs itself, open a lesson with ?debug to see them */
  let isDebugging = $state(false)

  /** Lessons without tests can't be solved, only tried */
  const hasTests = tests.some(it => Object.keys(it.run).length > 0)

  onMount(() => {
    execution.onSuccess = () =>
      completeChallenge(challengeId, { confetti: confettiEnabled, celebrate: hasTests })
    execution.onTestFailed = message => {
      // the tests are next to the story, which isn't visible at the same time on small screens
      if (window.matchMedia("(max-width: 1023px)").matches)
        displayMessage(message, "error", { single: true, duration: 12_000 })
    }
    // set default on client only to prevent ssr flash
    if (speed && $speed == undefined) speed.set("medium")
    if (!hasTests) challengeCompleted.set(true)
    checkLocalChallengeCompletion()
    prepareConfetti() // might also be used by the program itself
    isDebugging = import.meta.env.DEV && new URLSearchParams(location.search).has("debug")
    return () => execution.stop()
  })

  function toggleRun() {
    if ($executionRunning) return execution.stop()
    lessonView.set("build")
    execution.run()
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey) || e.defaultPrevented) return
    e.preventDefault()
    toggleRun()
  }

  const speeds = [
    { id: "fast", label: "Fast speed (kangaroo)", icon: FastIcon },
    { id: "medium", label: "Medium speed (frog)", icon: MediumIcon },
    { id: "slow", label: "Slow speed (snail)", icon: SlowIcon },
  ] as const
  const currentSpeed = $derived(speeds.find(it => it.id === $speed) ?? speeds[1])
  function nextSpeed() {
    if (!(execution instanceof MixedExecutionWrapper)) return
    // slow, medium, fast, and around again
    execution.setSpeed(speeds[(speeds.indexOf(currentSpeed) + 2) % 3].id)
  }

  async function checkLocalChallengeCompletion() {
    if (await learner.isCompleted(challengeId)) {
      challengeCompleted.set(true)
      if (!execution.running.get()) execution.passAllTests()
    }
  }
</script>

<svelte:window onkeydowncapture={onKeydown} />

<div class="flex flex-row-reverse lg:flex-col gap-2 lg:gap-6 items-center select-none">
  <button
    class="neo-control lg:neo-card flex items-center justify-center w-14 h-12 lg:w-20 lg:h-20 {$executionRunning
      ? 'bg-error'
      : 'bg-primary'}"
    aria-label={$executionRunning ? "Stop" : "Run your code"}
    title={$executionRunning ? "Stop" : "Run your code"}
    onclick={toggleRun}>
    {#if $executionRunning}<StopIcon />{:else}<PlayIcon />{/if}
  </button>

  {#if execution instanceof MixedExecutionWrapper}
    <div role="group" aria-label="Speed" class="hidden lg:flex flex-col items-center">
      <div class="border-[3px] border-black shadow-card divide-y-[3px] divide-black">
        {#each speeds as { id, label, icon: Icon } (id)}
          <button
            class="flex items-center justify-center w-[4.625rem] h-14 transition-colors {currentSpeed.id ===
            id
              ? 'bg-primary'
              : 'bg-beige-50 hover:bg-highlight'}"
            aria-label={label}
            title={label}
            aria-pressed={currentSpeed.id === id}
            onclick={() => execution.setSpeed(id)}>
            <Icon />
          </button>
        {/each}
      </div>
      <p class="text-sm font-semibold pt-3" aria-hidden="true">Speed</p>
    </div>
    <button
      class="lg:hidden neo-control flex items-center justify-center w-12 h-12 bg-beige-50"
      aria-label="{currentSpeed.label}. Press to change"
      onclick={nextSpeed}>
      <currentSpeed.icon />
    </button>
  {:else if execution instanceof CodeExecutionWrapper}
    <button
      class="neo-control lg:neo-card flex items-center justify-center w-12 h-12 lg:w-20 lg:h-14 bg-beige-50"
      aria-label="Start over with the initial code"
      title="Start over"
      disabled={$executionRunning}
      onclick={() => execution.resetEditor()}>
      <ResetIcon />
    </button>
  {/if}

  {#if isDebugging}
    <div class="hidden lg:flex flex-col gap-2">
      {#each ["printJs", "printKt", "runJs", "runKt"] as const as action}
        {#if action in execution}
          <button
            class="neo-control bg-white font-mono text-xs p-2"
            onclick={() => (execution as MixedExecutionWrapper)[action]()}>
            {action}
          </button>
        {/if}
      {/each}
    </div>
  {/if}
</div>
