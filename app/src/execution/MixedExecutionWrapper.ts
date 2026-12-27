import { ErrorType, type ExecutionError } from "@kutelabs/client-runner/src/Executor"
import { BlockMarking, EditorMixed, JsCompiler, KtCompiler } from "@kutelabs/editor-mixed"
import type { ResultDtoInterface } from "@kutelabs/server/src/routes/transpile/ResultDtoInterface"
import { TranspilationStatus } from "@kutelabs/server/src/routes/transpile/Status"
import { findBlockByLine } from "@kutelabs/shared/src"
import { persistentAtom } from "@nanostores/persistent"
import {
  addLog,
  clearMessages,
  displayMessage,
  editorLoadingState,
  editorRef,
  logState,
} from "../state/state"
import { BaseExecutionWrapper, STEP_TIMEOUT } from "./BaseExecutionWrapper"
import { appFeatures, filterCallbacks } from "./EnvironmentContext"
import { transpileKtJs } from "./transpile"
import { validateJs } from "./validateJs"
import type { Atom } from "nanostores"

const executionDelay = {
  fast: 250,
  medium: 1000,
  slow: 2200,
}

export class MixedExecutionWrapper extends BaseExecutionWrapper {
  lastRunCode: string | null = null
  editorRef = editorRef as Atom<EditorMixed>

  public speed = persistentAtom<"fast" | "medium" | "slow">("execSpeed")
  public setSpeed = (speed: "fast" | "medium" | "slow") => {
    this.speed.set(speed)
    this.testRunner.setExecutionDelay(executionDelay[speed])
  }

  private getCallbacks(editor: EditorMixed) {
    const enabledCallbacks = ["markBlock", ...(this.environment.appFeatures ?? [])]
    const editorCallbacks = editor.getExecutionCallbacks()
    return filterCallbacks(enabledCallbacks, {
      ...appFeatures,
      ...editorCallbacks,
      // rendering takes far longer than the step itself, skip it if nobody could follow anyway
      markBlock: (...args: unknown[]) => {
        if (this.testRunner.isWatchable) editorCallbacks["markBlock"]!(...args)
      },
    })
  }

  /**
   * Run code depending on the environment language
   */
  public run() {
    switch (this.environment.language) {
      case "js":
        this.runJs()
        break
      case "kt":
        this.runKt()
        break
      default:
        if (this.editorRef.get().hasCustomCode()) this.runKt()
        else this.runJs()
    }
  }

  /** Points out empty inputs, instead of failing with a syntax error later */
  private isComplete(editor: EditorMixed): boolean {
    const [first] = editor.findIncomplete()
    if (!first) return true
    this.failRun()
    displayMessage(first.message, "info", { single: true, duration: 8000 })
    editor.getExecutionCallbacks()["markBlock"]!(first.blockId, BlockMarking.Error)
    return false
  }

  /**
   * Compile and run the code as JS
   */
  public runJs() {
    const editor = this.editorRef.get()
    if (!editor) return
    editor.clearMarkings()
    clearMessages()
    logState.set([])
    this.runFailed.set(false)
    if (!this.isComplete(editor)) return

    const callbacks = this.getCallbacks(editor)
    const compiled = editor.compile(JsCompiler, callbacks)
    if (!compiled) {
      displayMessage("Put your blocks into the main block first.", "info", { single: true })
      return
    }

    const parsed = validateJs(compiled.code)
    if (!parsed.valid) {
      this.failRun()
      if (parsed.line) {
        const causingBlockId = findBlockByLine(compiled.code.split("\n"), parsed.line)
        if (causingBlockId) {
          this.onBlockError(
            [causingBlockId],
            "Error during code processing" + (parsed.message ? ": " + parsed.message : ""),
            "Please check the highlighted block."
          )
          return
        }
      }
      displayMessage("These blocks don't fit together yet. Please have another look.", "error", { single: true })
      return
    }
    this.lastRunCode = compiled.code

    const run = this.beginRun()
    this.running.set(true)
    this.execute(run, compiled.code, {
      argNames: compiled.argNames,
      entrypoint: compiled.entrypoint,
      callbacks: callbacks,
      executionDelay: executionDelay[this.speed.get() ?? "medium"],
      timeout: STEP_TIMEOUT,
    })
  }

  /**
   * Compile the code as Kt, transpile and run
   */
  public runKt() {
    const editor = this.editorRef.get()
    if (!editor) return
    editor.clearMarkings()
    clearMessages()
    logState.set([])
    this.runFailed.set(false)
    if (!this.isComplete(editor)) return

    const callbacks = this.getCallbacks(editor)
    const compiled = editor.compile(KtCompiler, callbacks)
    if (!compiled) {
      displayMessage("Put your blocks into the main block first.", "info", { single: true })
      return
    }
    const run = this.beginRun()
    this.running.set(true)
    editorLoadingState.set(true)

    transpileKtJs(run.abortController, compiled.code, compiled.entrypoint)
      .then(transpiled => {
        if (!this.isCurrent(run)) return // stopped meanwhile
        if (
          transpiled === null ||
          transpiled.status != TranspilationStatus.Success ||
          !transpiled.transpiledCode
        ) {
          return this.onTranspilationError(transpiled, compiled.code)
        }
        editorLoadingState.set(false)
        clearMessages()
        this.lastRunCode = transpiled.transpiledCode

        this.execute(run, transpiled.transpiledCode, {
          argNames: compiled.argNames,
          entrypoint: transpiled.entrypoint ?? `transpiled.${compiled.entrypoint}`,
          callbacks: callbacks,
          executionDelay: executionDelay[this.speed.get() ?? "medium"],
          timeout: STEP_TIMEOUT,
        })
      })
      .catch(err => {
        if (!this.isCurrent(run)) return // stopped: a newer run owns the state now
        this.failRun()
        clearMessages()
        const message = String(err?.message ?? err)
        if (message.includes("Unauthorized")) {
          displayMessage("Real Kotlin needs an account. Please sign in first.", "error", { single: true })
        } else {
          displayMessage("Boozle can't reach the Kotlin server right now. Please try again in a moment.", "error", { single: true })
        }
        console.error("Transpilation: Fetch failed", err)
      })
  }

  public printJs() {
    const editor = this.editorRef.get()
    const compiled = editor.compile(JsCompiler, this.getCallbacks(editor))
    console.log(compiled?.code)
  }

  public printKt() {
    const editor = this.editorRef.get()
    const compiled = editor.compile(KtCompiler, this.getCallbacks(editor))
    console.log(compiled?.code)
  }

  protected onRunFinished() {
    this.editorRef.get()?.onExecutionFinished()
  }

  protected onRunStopped() {
    clearMessages()
    this.editorRef.get()?.onExecutionFinished()
  }

  protected onWorkerError(type: ErrorType.Timeout | ErrorType.Worker, message: string) {
    this.running.set(false)
    this.runFailed.set(true)
    if (type == ErrorType.Timeout) {
      displayMessage("This is taking very long. Could there be a loop that never ends?", "error", { single: true })
    } else if (message.includes("SyntaxError")) {
      displayMessage("These blocks don't fit together yet. Please have another look.", "error", { single: true })
    } else {
      displayMessage("Something went wrong. Please try again.", "error", { single: true })
    }
  }

  protected onUserCodeError(err: ExecutionError, line: number, _column: number) {
    this.running.set(false)
    this.runFailed.set(true)
    const editor = editorRef.get()
    // without a position (line -1) or a matching block, still tell what went wrong
    const causingBlockId =
      editor && this.lastRunCode && line >= 1
        ? findBlockByLine(this.lastRunCode.split("\n"), line)
        : undefined
    if (!causingBlockId) {
      addLog([err.message], "error")
      displayMessage(err.message || "Something went wrong. Please try again.", "error", { single: true })
      return
    }
    this.onBlockError([causingBlockId], err.message)
  }

  private onTranspilationError(transpiled: ResultDtoInterface | null, originalCode: string) {
    try {
      this.failRun()
      if (!transpiled) throw new Error("No transpilation result")
      const lines = this.findCompilerErrorLines(transpiled)
      if (!lines || lines.length === 0) {
        throw new Error("No error lines found in transpilation result")
      }
      const editor = editorRef.get()
      if (!editor) throw new Error("Editor not found")

      const causingBlockIds = lines
        .map(it => findBlockByLine(originalCode.split("\n"), it))
        .filter(it => {
          if (it === null || it === undefined) {
            console.error("Could not find block for line", it, "in code", originalCode)
            return false
          }
          return true
        }) as string[]

      this.onBlockError(causingBlockIds, this.constructErrorDisplayMessage(transpiled, lines))
    } catch (e) {
      this.failRun()
      displayMessage("Kotlin couldn't read this program. Please have another look at your code.", "error", { single: true })
      console.error(e, transpiled)
    }
  }

  private findCompilerErrorLines(transpiled: ResultDtoInterface): number[] | null {
    if (transpiled.message) {
      const line = this.matchLineInTranspilationError(transpiled.message)
      if (line) return [line]
    }
    if (transpiled.transpilerHints && transpiled.transpilerHints.length > 0) {
      const errors = transpiled.transpilerHints.filter(h => h.severity === "ERROR")
      return errors.map(e => e.interval.start.line)
    }
    return null
  }

  private constructErrorDisplayMessage(
    transpiled: ResultDtoInterface,
    lines: number[] | null
  ): string {
    if (!lines || lines.length == 0) return "Something in your code isn't right yet."
    if (lines.length > 1) return `Please check the highlighted blocks.`
    if (transpiled.message && transpiled.message.includes("error: ")) {
      return `Kotlin says: ${transpiled.message.split("error: ")[1].trim()}. Please check the highlighted block.`
    }
    if (transpiled.message) {
      return `Kotlin says: ${transpiled.message}. Please check the highlighted block.`
    }
    return "Please check the highlighted block."
  }

  private onBlockError(ids: string[], message: string, display: string | undefined = message) {
    addLog([message], "error")
    this.runFailed.set(true)
    this.running.set(false)
    if (display) displayMessage(display, "error", { single: true })
    if (!editorRef.get()) throw new Error("Editor not found")
    ids.forEach(id => {
      console.error("Error from test runner for block", id, message)
      this.editorRef.get().getExecutionCallbacks()["markBlock"]!(id, BlockMarking.Error)
    }, this)
  }
}
