import {
  SandboxTestRunner,
  TestResult,
  type ExecutionConfig,
  type TestSuite,
} from "@kutelabs/client-runner"
import { ErrorType, type ExecutionError } from "@kutelabs/client-runner/src/Executor"
import { atom } from "nanostores"
import type { Challenge } from "../schema/challenge"
import { addLog, displayMessage, editorLoadingState, setTestResult } from "../state/state"

/** One run of the user's code, from the click on run until it has finished or was stopped */
export type Run = { id: number; abortController: AbortController }

/** Milliseconds without a sign of life until a program is stopped, generous for slow devices */
export const STEP_TIMEOUT = 2500

export abstract class BaseExecutionWrapper {
  protected readonly testRunner: SandboxTestRunner
  protected readonly environment: Challenge["environment"]

  protected readonly tests: TestSuite = []

  public running = atom(false)
  public runFailed = atom(false)
  public onSuccess = () => {}
  /** Called after a run with the first thing that isn't right yet */
  public onTestFailed: (message: string) => void = () => {}
  private failedTest: string | null = null

  private runCounter = 0
  private currentRun: Run | null = null
  /** Whether the test runner currently executes code of this wrapper and will report back */
  private executing = false
  /** Set when stopped while executing: the finish report of that run must not touch newer state */
  private ignoreNextFinish = false

  constructor(
    tests: Challenge["tests"],
    environment: Challenge["environment"],
    runner?: SandboxTestRunner
  ) {
    this.tests = this.parseTests(tests)
    this.testRunner =
      runner ??
      new SandboxTestRunner(
        this.tests,
        this.handleTestResult.bind(this),
        this.handleGeneralError.bind(this),
        this.handleUserCodeError.bind(this),
        this.handleFinished.bind(this)
      )
    this.environment = environment
  }

  public abstract run(): void
  protected abstract onWorkerError(type: ErrorType.Timeout | ErrorType.Worker, error: string): void
  /** `line` and `column` are -1 if the browser does not report the position of the error */
  protected abstract onUserCodeError(err: ExecutionError, line: number, column: number): void
  /** Called once when a run has completed, failed or timed out (not when stopped) */
  protected onRunFinished(): void {}
  /** Called when the user stopped the run */
  protected onRunStopped(): void {}

  /**
   * Starts a new run: whatever the previous run still waits for (e.g. the transpilation) is
   * aborted, and only the returned run is allowed to change the state from now on.
   */
  protected beginRun(): Run {
    this.currentRun?.abortController.abort("Execution stopped")
    this.currentRun = { id: ++this.runCounter, abortController: new AbortController() }
    return this.currentRun
  }

  /** Whether the run is still the active one, i.e. was not stopped or replaced */
  protected isCurrent(run: Run): boolean {
    return this.currentRun === run
  }

  /**
   * Hands the code to the test runner. Marks the run as finished if the runner refuses it.
   * @returns whether the code is executing
   */
  protected execute(run: Run, code: string, config: ExecutionConfig): boolean {
    if (!this.isCurrent(run)) return false
    this.executing = true
    this.failedTest = null
    const started = this.testRunner.execute(code, config)
    if (!started) {
      this.executing = false
      this.failRun()
      displayMessage("Please wait a moment and try again", "info", { single: true })
      return false
    }
    started.catch(e => {
      console.error("Execution failed", e)
      this.executing = false
      if (!this.isCurrent(run)) return
      this.failRun()
      displayMessage("Something went wrong. Please try again.", "error", { single: true })
    })
    return true
  }

  /** Ends the active run without a result (e.g. on errors before the code could run) */
  protected failRun() {
    this.currentRun = null
    this.running.set(false)
    this.runFailed.set(true)
    editorLoadingState.set(false)
  }

  private handleTestResult(id: string, result: TestResult, message?: string) {
    if (result != TestResult.Passed && result != TestResult.Pending) {
      this.runFailed.set(true)
      this.failedTest ??= message || `Not quite yet: ${this.describeTest(id)}`
    }
    setTestResult(id, result, message)
  }

  private describeTest(id: string): string {
    return this.tests.find(it => it.run[id])?.run[id]?.description ?? "something is different"
  }

  private handleGeneralError(type: ErrorType.Timeout | ErrorType.Worker, message: string) {
    if (this.ignoreNextFinish) return
    this.running.set(false)
    addLog([message], "error")
    this.runFailed.set(true)
    this.onWorkerError(type, message)
  }

  private handleUserCodeError(err: ExecutionError, line: number, column: number) {
    if (this.ignoreNextFinish) return
    this.runFailed.set(true)
    try {
      this.onUserCodeError(err, line, column)
    } catch (e) {
      // the position could not be matched: still tell the user what went wrong
      console.error("Could not display error position", e)
      displayMessage(err?.message || "Something went wrong. Please try again.", "error", { single: true })
    }
  }

  /** Called by the test runner exactly once per execution, after all test results */
  private handleFinished() {
    this.executing = false
    if (this.ignoreNextFinish) {
      this.ignoreNextFinish = false
      return
    }
    this.currentRun = null
    this.running.set(false)
    editorLoadingState.set(false)
    try {
      this.onRunFinished()
    } catch (e) {
      console.error(e)
    }
    if (!this.runFailed.get()) this.onSuccess()
    else if (this.failedTest) this.onTestFailed(this.failedTest)
  }

  public stop() {
    this.currentRun?.abortController.abort("Execution stopped")
    this.currentRun = null
    if (this.executing) this.ignoreNextFinish = true
    this.running.set(false)
    editorLoadingState.set(false)
    this.runFailed.set(true)
    this.testRunner.cancel()
    try {
      this.onRunStopped()
    } catch (e) {
      console.error(e)
    }
  }

  public passAllTests() {
    this.tests.forEach(set =>
      Object.keys(set.run).forEach(id => setTestResult(id, TestResult.Passed))
    )
  }

  private parseTests(rawTests: Challenge["tests"]): TestSuite {
    return (rawTests ?? []).map(set => {
      return {
        ...set,
        run: Object.fromEntries(
          Object.entries(set.run).map(([id, test]) => {
            return [
              id,
              {
                ...test,
                function: eval(test.function),
              },
            ]
          })
        ),
      }
    }) as unknown as TestSuite
  }

  protected matchLineInTranspilationError(error: string): number | null {
    const match = error.match(/code\.kt:(\d+)/)
    if (!match) return null
    return parseInt(match[1])
  }
}
