import type { CallbackCollection } from "./callbacks/CallbackCollection"
import { ErrorType, Executor, type ExecutionError } from "./Executor"
import { ScriptFactory, USER_CODE_LINE_OFFSET } from "./ScriptFactory"

type Args = any[]
export type Test = {
  description: string
  function: (props: {
    args: Args
    result: any
    callbacks: CallbackCollection
    executedCode: string
  }) => boolean | string
}
export type TestSet = { args: Args[]; run: { [id: string]: Test } }
export type TestSuite = TestSet[]
export type PivotTest = Test & { args: Args[] }
export type PivotTestSuite = { [id: string]: PivotTest }

export enum TestResult {
  Pending = "pending",
  Passed = "passed",
  Failed = "failed",
  Timeout = "timeout",
  Error = "error",
  None = "none",
}

export type ExecutionConfig = {
  argNames: string[]
  entrypoint: string
  /**
   * Milliseconds the code can take for a single step. The whole program can take longer,
   * otherwise long programs would fail on slow devices. Endless loops reach the maximum number of steps.
   */
  timeout: number
  callbacks: CallbackCollection
  executionDelay?: number
  disallowedGlobals?: string[]
  allowedApis?: string[]
}

const DEFAULT_DISALLOWED_GLOBALS = [
  "window",
  "document",
  "localStorage",
  "indexedDB",
  "caches",
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "BroadcastChannel",
  "Worker",
  "importScripts",
]
const DEFAULT_ALLOWED_APIS = ["Math"]

/** Long-running code speeds up, so loops can be watched without getting boring. Maps steps -> delay factor */
const SPEEDUP: [number, number][] = [
  [60, 0],
  [30, 0.1],
  [15, 0.35],
]
/** Code that requests more steps than this is assumed to never finish */
const MAX_STEPS = 3000

export class TestRunner {
  private readonly testSuite: TestSuite
  /** Pivoted tests by test id instead of by args */
  private pivotTests: PivotTestSuite = {}

  private readonly onFinalTestResult: (id: string, result: TestResult, message?: string) => void
  private readonly onGeneralError: (
    type: Exclude<ErrorType, ErrorType.Execution>,
    message: string
  ) => void = console.error
  private readonly onUserCodeError: (err: ExecutionError, line: number, column: number) => void =
    console.error
  private readonly onFinished: (() => void) | undefined

  private readonly executor: Executor

  private executionDelay = 0
  private firstCallFinished = false
  private steps = 0

  private currentRun = 0
  private currentUserCode: string | null = null
  private currentScript: string | null = null
  private currentCallbacks: CallbackCollection | null = null

  constructor(
    testSuite: TestSuite,
    onResult: typeof this.onFinalTestResult,
    onGeneralError?: typeof this.onGeneralError,
    onBlockError?: typeof this.onUserCodeError,
    onFinished?: () => void
  ) {
    this.testSuite = testSuite
    this.onFinalTestResult = onResult
    if (onGeneralError) this.onGeneralError = onGeneralError
    if (onBlockError) this.onUserCodeError = onBlockError
    if (onFinished) this.onFinished = onFinished

    this.executor = new Executor(
      this.onResult.bind(this),
      this.onError.bind(this),
      this.onExecutionCompleted.bind(this),
      this.onWaitRequest.bind(this)
    )
  }

  public setExecutionDelay(delay: number) {
    this.executionDelay = delay
  }

  /**
   * Executes the user code with the given configuration and runs the test suite on the results.
   * @param userCode user code to run
   * @param config configuration for the execution, defines allowed apis, argnames, entrypoint, etc.
   */
  execute(userCode: string, config: ExecutionConfig) {
    if (this.currentScript != null) {
      console.error("This TestRunner is already running a test suite")
      return
    }
    this.resetPivotTests()
    this.executionDelay = config.executionDelay ?? -1
    this.firstCallFinished = false
    this.steps = 0
    this.currentRun++
    this.currentUserCode = userCode
    this.currentScript = this.buildScript(userCode, config)
    this.currentCallbacks = config.callbacks

    return this.executor.execute(this.currentScript, config.timeout, config.callbacks)
  }

  /**
   * Cancels the execution of the user code and all tests.
   */
  cancel() {
    this.settleRemainingTests(TestResult.None)
    this.executor.cancel?.()
  }

  /**
   * Sets the pivot tests to the initial state, where all tests are pending.
   */
  private resetPivotTests() {
    this.pivotTests = this.testSuite.reduce((acc, set) => {
      Object.entries(set.run).forEach(([id, test]) => {
        acc[id] = { ...test, args: set.args }
        this.onFinalTestResult(id, TestResult.Pending)
      }, this)
      return acc
    }, {} as PivotTestSuite)
  }

  /**
   * Builds the worker script that will run the user code and executions required for the test suite
   * @param userCode user code to run
   * @param config configuration for the execution, defines allowed apis, argnames, entrypoint, etc.
   * @returns worker script to run
   */
  private buildScript(userCode: string, config: ExecutionConfig) {
    const factory = new ScriptFactory()
      .disallowGlobals(config.disallowedGlobals ?? DEFAULT_DISALLOWED_GLOBALS)
      .allowApis(config.allowedApis ?? DEFAULT_ALLOWED_APIS)
      .addRejectedPromiseHandler()
      .addDelayApi()
      .addCallbacks(config.callbacks)
      .setCode(userCode, config.argNames, config.entrypoint)
    this.testSuite.forEach(
      testSet => testSet.args.forEach(args => factory.runCode(args), this),
      this
    )
    return factory.build()
  }

  private get speedup(): number {
    return SPEEDUP.find(([steps]) => this.steps > steps)?.[1] ?? 1
  }

  /**
   * Whether the code currently runs slow enough to be followed.
   * It's not worth showing each step of very long programs, or when they are tested with more inputs.
   */
  public get isWatchable(): boolean {
    return !this.firstCallFinished && this.speedup > 0
  }

  /**
   * Resolves wait requests from the executed code with a delay if this is the first call
   * @param resolve resolving function for the wait request
   */
  private onWaitRequest(resolve: () => void) {
    if (++this.steps > MAX_STEPS) {
      this.onError(ErrorType.Timeout, { message: "Execution timed out", stack: "" })
      this.executor.cancel?.()
      return
    }
    if (!this.isWatchable) {
      this.executor.restartTimeout()
      return resolve()
    }

    const run = this.currentRun
    this.executor.pauseTimeout()
    setTimeout(
      () => {
        if (run !== this.currentRun) return
        this.executor.restartTimeout()
        resolve()
      },
      Math.max(0, this.executionDelay) * this.speedup
    )
  }

  /**
   * Called when an invokation of the user function has completed. The user function is called for each set of arguments defined in the test suite.
   * All tests for these arguments are run. If any of them fails, the remaining sets of arguments are not executed.
   * @param args Set of arguments the user function was called with
   * @param result Result of the user function
   */
  private onResult(args: Args, result: any): void {
    this.firstCallFinished = true
    this.steps = 0
    this.executor.restartTimeout()
    if (!this.currentCallbacks) throw new Error("No callbacks set")

    let anyFailed = false
    for (const [id, test] of Object.entries(this.pivotTests)) {
      if (!test.args.some(it => argsEqual(it, args))) continue

      const outcome = this.runTest(id, test, args, result, this.currentCallbacks)
      if (outcome.result !== TestResult.Passed) {
        anyFailed = true
        delete this.pivotTests[id]
        this.onFinalTestResult(id, outcome.result, this.withArgs(outcome.message, args))
        continue
      }

      test.args = test.args.filter(it => !argsEqual(it, args))
      if (test.args.length === 0) {
        delete this.pivotTests[id]
        this.onFinalTestResult(id, TestResult.Passed)
      }
    }
    this.currentCallbacks.resetCalls()

    if (anyFailed) {
      this.settleRemainingTests(TestResult.None)
      this.executor.cancel?.()
    }
  }

  /**
   * Runs a test on the result of the user function
   * @param id test id
   * @param test test to run
   * @param args arguments the user function was called with
   * @param result result of the user function
   * @param callbacks callbacks including the calls made to them during this invokation
   */
  private runTest(
    id: string,
    test: PivotTest,
    args: Args,
    result: any,
    callbacks: CallbackCollection
  ): { result: TestResult; message?: string } {
    try {
      const outcome = test.function({
        args,
        result,
        callbacks,
        executedCode: this.currentUserCode!,
      })
      if (outcome === true) return { result: TestResult.Passed }
      return {
        result: TestResult.Failed,
        message: typeof outcome === "string" ? outcome : undefined,
      }
    } catch (error) {
      console.error(`Test ${id}('${test.description}') failed:`, error)
      return { result: TestResult.Error }
    }
  }

  /** Mention the inputs that led to a failure, as they're otherwise not visible to the user */
  private withArgs(message: string | undefined, args: Args): string | undefined {
    if (args.length === 0) return message
    const inputs = args.map(it => JSON.stringify(it)).join(", ")
    return message ? `With ${inputs}: ${message}` : `Doesn't work with ${inputs} yet`
  }

  /**
   * Sets the result for all tests that don't have one yet.
   * This is called when an error occurs, a test fails, or the execution was stopped.
   */
  private settleRemainingTests(result: TestResult, message?: string) {
    const remaining = Object.keys(this.pivotTests)
    this.pivotTests = {}
    remaining.forEach(id => this.onFinalTestResult(id, result, message))
  }

  /**
   * Handles errors that occur during test execution.
   *
   * **Worker** type errors happened somewhere outside the user function - which also includes evaluating the user function - and commonly occur due to syntax errors in the user code.
   * Unfortunately, these errors will not provide the position in the user code (for syntax errors) at which they occurred, only the positon of the worker script command.
   *
   * **Execution** type errors occured during the execution of the user function and will provide the position in the user code at which they occurred in the stack trace, if the browser supports it.
   *
   * **Timeout** errors signal the worker script was not completed during the specified timeout.
   *
   * @param type type of the error (see above)
   * @param error the error that occured
   */
  private onError(type: ErrorType, error: ErrorEvent | ExecutionError) {
    this.settleRemainingTests(TestResult.Failed)
    if (type == ErrorType.Worker || type == ErrorType.Timeout) {
      this.onGeneralError(type, error.message)
      return
    }

    const execerr = error as ExecutionError
    this.onUserCodeError(execerr, ...findUserCodePosition(execerr.stack))
    this.executor.cancel?.()
  }

  /**
   * Resets the execution state of the TestRunner.
   * Called when the execution of the user code has completed.
   */
  private onExecutionCompleted() {
    this.currentScript = null
    this.settleRemainingTests(TestResult.None)
    this.onFinished?.()
  }
}

function argsEqual(a: Args, b: Args): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Finds the position in the user code that caused an error
 * @param stack stack trace of the error
 * @returns line (starting at 1) and column, or -1 for both if the browser does not provide it (Safari)
 */
export function findUserCodePosition(stack: string): [line: number, column: number] {
  const match =
    stack.match(/<anonymous>:(\d+):(\d+)/) ?? // Chromium
    stack.match(/> Function:(\d+):(\d+)/) // Firefox
  if (!match) return [-1, -1]
  return [parseInt(match[1]) - USER_CODE_LINE_OFFSET, parseInt(match[2])]
}
