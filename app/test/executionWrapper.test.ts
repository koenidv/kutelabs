import { beforeEach, describe, expect, test } from "bun:test"
import { SandboxCallbacks, TestResult } from "@kutelabs/client-runner"
import { ErrorType, type ExecutionError } from "@kutelabs/client-runner/src/Executor"
import { BaseExecutionWrapper } from "../src/execution/BaseExecutionWrapper"
import { logState, snackbarState, testState } from "../src/state/state"

const returns = (expected: number) => ({
  description: "",
  function: "({result}) => result === " + expected + " || 'got ' + result",
})

class TestWrapper extends BaseExecutionWrapper {
  workerErrors: string[] = []
  codeErrors: { message: string; line: number; column: number }[] = []
  finished = 0
  stopped = 0
  lastRun: ReturnType<BaseExecutionWrapper["beginRun"]> | null = null

  run(code = "function main() { return 1 }", timeout = 300) {
    this.runFailed.set(false)
    this.lastRun = this.beginRun()
    this.running.set(true)
    this.execute(this.lastRun, code, {
      argNames: [],
      entrypoint: "main",
      timeout,
      callbacks: new SandboxCallbacks({}),
    })
  }
  /** resolves when the wrapper is no longer running */
  async settled() {
    if (!this.running.get()) return
    await new Promise<void>(resolve => {
      const unsubscribe = this.running.listen(running => {
        if (!running) {
          unsubscribe()
          resolve()
        }
      })
    })
  }
  protected onWorkerError(type: ErrorType.Timeout | ErrorType.Worker, error: string) {
    this.workerErrors.push(type + ": " + error)
  }
  protected onUserCodeError(err: ExecutionError, line: number, column: number) {
    this.codeErrors.push({ message: err.message, line, column })
  }
  protected onRunFinished() {
    this.finished++
  }
  protected onRunStopped() {
    this.stopped++
  }
  controller() {
    return this.lastRun!.abortController
  }
}

const tests = (expected = 1) => [{ args: [[]], run: { a: returns(expected) } }]
const wrapper = (suite: any[] = tests()) => {
  const w = new TestWrapper(suite as any, {} as any)
  w.onSuccess = () => successes++
  return w
}
let successes = 0

beforeEach(() => {
  successes = 0
  testState.set({})
  logState.set([])
  snackbarState.set([])
})

describe("runs", () => {
  test("a passing run finishes once and reports success", async () => {
    const w = wrapper()
    w.run()
    expect(w.running.get()).toBe(true)
    await w.settled()
    expect(testState.get()["a"]?.state).toBe(TestResult.Passed)
    expect(w.runFailed.get()).toBe(false)
    expect(w.finished).toBe(1)
    expect(successes).toBe(1)
  })

  test("a failing test is no success", async () => {
    const w = wrapper(tests(2))
    w.run()
    await w.settled()
    expect(testState.get()["a"]?.state).toBe(TestResult.Failed)
    expect(w.runFailed.get()).toBe(true)
    expect(w.finished).toBe(1)
    expect(successes).toBe(0)
  })

  test("a run without tests is finished and successful", async () => {
    const w = wrapper([])
    w.run()
    await w.settled()
    expect(w.running.get()).toBe(false)
    expect(w.finished).toBe(1)
    expect(successes).toBe(1)
  })

  test("an error in the user code ends the run, even without a position", async () => {
    const w = wrapper()
    w.run("function main() { throw new Error('boom') }")
    await w.settled()
    expect(w.running.get()).toBe(false)
    expect(w.runFailed.get()).toBe(true)
    expect(w.codeErrors).toHaveLength(1)
    expect(w.codeErrors[0].message).toBe("boom")
    expect(w.finished).toBe(1)
    expect(successes).toBe(0)
  })

  test("an exception in the position handler still ends in a message", async () => {
    class Throwing extends TestWrapper {
      protected onUserCodeError(): void {
        throw new Error("no block found")
      }
    }
    const w = new Throwing(tests() as any, {} as any)
    w.run("function main() { throw new Error('boom') }")
    await w.settled()
    expect(snackbarState.get().map(it => it.message)).toEqual(["boom"])
    expect(w.running.get()).toBe(false)
  })

  test("a syntax error ends the run", async () => {
    const w = wrapper()
    w.run("function main( {")
    await w.settled()
    expect(w.running.get()).toBe(false)
    expect(w.runFailed.get()).toBe(true)
    expect(w.workerErrors).toHaveLength(1)
    expect(successes).toBe(0)
  })

  test("a timeout ends the run", async () => {
    const w = wrapper()
    w.run("function main() { while (true) {} }", 100)
    await w.settled()
    await Bun.sleep(20) // the runner reports the end of the run right after the error
    expect(w.workerErrors[0]).toStartWith(ErrorType.Timeout)
    expect(w.runFailed.get()).toBe(true)
    expect(w.finished).toBe(1)
  })
})

describe("stopping", () => {
  test("stop aborts only its own run, later runs get a fresh controller", async () => {
    const w = wrapper()
    w.run("function main() { while (true) {} }", 5000)
    const first = w.controller()
    await Bun.sleep(30)
    w.stop()
    expect(first.signal.aborted).toBe(true)
    expect(w.running.get()).toBe(false)
    expect(w.runFailed.get()).toBe(true)
    expect(successes).toBe(0)
    await Bun.sleep(30)

    w.run()
    expect(w.controller()).not.toBe(first)
    expect(w.controller().signal.aborted).toBe(false)
    await w.settled()
    expect(testState.get()["a"]?.state).toBe(TestResult.Passed)
    expect(successes).toBe(1)
  })

  test("the cancelled run does not change the state of the next run", async () => {
    const w = wrapper()
    w.run("function main() { while (true) {} }", 5000)
    await Bun.sleep(30)
    w.stop()
    w.run() // immediately, before the old worker reported back
    await Bun.sleep(60)
    // either the new run was refused (still busy) or it ran; in both cases nothing is stuck
    await Promise.race([w.settled(), Bun.sleep(500)])
    expect(w.running.get()).toBe(false)
    expect(w.workerErrors).toEqual([])
    expect(w.codeErrors).toEqual([])
  })

  test("work of a stopped run is recognised as outdated", () => {
    const w = wrapper()
    const first = (w as any).beginRun()
    expect((w as any).isCurrent(first)).toBe(true)
    w.stop()
    expect((w as any).isCurrent(first)).toBe(false)
    expect(first.abortController.signal.aborted).toBe(true)
    const second = (w as any).beginRun()
    expect((w as any).isCurrent(first)).toBe(false)
    expect((w as any).isCurrent(second)).toBe(true)
    expect(second.abortController.signal.aborted).toBe(false)
  })

  test("stopping while idle is harmless and repeatable", () => {
    const w = wrapper()
    w.stop()
    w.stop()
    expect(w.running.get()).toBe(false)
    expect(w.stopped).toBe(2)
  })

  test("a new run replaces an unfinished one", () => {
    const w = wrapper()
    const first = (w as any).beginRun()
    const second = (w as any).beginRun()
    expect(first.abortController.signal.aborted).toBe(true)
    expect((w as any).isCurrent(second)).toBe(true)
  })
})
