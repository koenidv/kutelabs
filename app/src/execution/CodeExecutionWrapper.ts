import { ErrorType, type ExecutionError } from "@kutelabs/client-runner/src/Executor"
import type { ResultDtoInterface } from "@kutelabs/server/src/routes/transpile/ResultDtoInterface"
import { TranspilationStatus } from "@kutelabs/server/src/routes/transpile/Status"
import type { Atom } from "nanostores"
import {
  SourceMapConsumer,
  type MappedPosition,
  type MappingItem,
  type RawSourceMap,
} from "source-map-js"
import type { EditorCodeInterface } from "../components/EditorCodeWrapper.svelte"
import {
  addLog,
  clearMessages,
  displayMessage,
  editorLoadingState,
  editorRef,
  logState,
} from "../state/state"
import { STEP_TIMEOUT, BaseExecutionWrapper, type Run } from "./BaseExecutionWrapper"
import { appFeatures, filterCallbacks, getKotlinSignatures } from "./EnvironmentContext"
import { transpileKtJs } from "./transpile"
import { KotlinPreprocessor } from "./KotlinPreprocessor"

const ORIGINAL_SOURCE_NAME = "code.kt"
const FALLBACK_FIND_ORIGINAL_MAX_DELTA = 5

export class CodeExecutionWrapper extends BaseExecutionWrapper {
  editorRef = editorRef as Atom<EditorCodeInterface>
  preprocessSourceMap: RawSourceMap | null = null
  transpileSourceMap: string | null = null
  lineInExecution: number | null = null

  public run(): void {
    const editor = this.editorRef.get()
    if (!editor) return
    this.runFailed.set(false)
    logState.set([])

    const code = editor.code()
    if (!code) {
      clearMessages()
      displayMessage("Write some code first", "info", { single: true })
      return
    }
    const run = this.beginRun()
    this.running.set(true)
    editorLoadingState.set(true)
    this.lineInExecution = null
    this.transpileSourceMap = null

    try {
      this.transpileAndRun(run, editor, code)
    } catch (e) {
      console.error("Could not prepare the code", e)
      this.failRun()
      displayMessage("Something went wrong. Please try again.", "error", { single: true })
    }
  }

  private transpileAndRun(run: Run, editor: EditorCodeInterface, code: string) {
    const enabledCallbacks = ["__lineExecutingCallback", ...(this.environment.appFeatures ?? [])]
    const preprocessed = new KotlinPreprocessor().preprocess(
      code,
      getKotlinSignatures(enabledCallbacks)
    )

    this.preprocessSourceMap = preprocessed.sourceMap
    transpileKtJs(run.abortController, preprocessed.code, "main", false, true)
      .then(transpiled => {
        if (!this.isCurrent(run)) return // stopped meanwhile
        if (
          transpiled === null ||
          transpiled.status != TranspilationStatus.Success ||
          !transpiled.transpiledCode
        ) {
          return this.onTranspilationError(transpiled, editor.entrypoint())
        }
        editorLoadingState.set(false)
        clearMessages()
        this.editorRef.get().clearHighlight()
        this.runFailed.set(false)

        const callbacks = filterCallbacks(enabledCallbacks, {
          ...appFeatures,
          __lineExecutingCallback: this.lineExecutionCallback.bind(this),
        })

        this.transpileSourceMap = transpiled.sourceMap
        this.execute(run, transpiled.transpiledCode, {
          argNames: editor.argnames(),
          entrypoint: transpiled.entrypoint ?? `transpiled.${editor.entrypoint()}`,
          callbacks: callbacks, // todo add external fun declarations in preprocessing
          timeout: STEP_TIMEOUT,
        })
      })
      .catch(err => {
        if (!this.isCurrent(run)) return // stopped: a newer run owns the state now
        this.failRun()
        clearMessages()
        const message = String(err?.message ?? err)
        console.error("Transpilation: Fetch failed", err)
        if (message.includes("Unauthorized")) {
          displayMessage("Real Kotlin needs an account. Please sign in first.", "error", { single: true })
        } else {
          displayMessage("Boozle can't reach the Kotlin server right now. Please try again in a moment.", "error", { single: true })
        }
      })
  }

  public printKt() {
    console.log(this.editorRef.get().code())
  }

  public printJs() {
    editorLoadingState.set(true)
    this.running.set(true)
    transpileKtJs(new AbortController(), this.editorRef.get().code() ?? "", "main")
      .then(transpiled => {
        editorLoadingState.set(false)
        console.log(transpiled?.transpiledCode)
      })
      .catch(e => console.error("Transpilation failed", e))
      .finally(() => {
        editorLoadingState.set(false)
        this.running.set(false)
      })
  }

  public resetEditor() {
    this.editorRef.get()?.reset()
  }

  protected onRunStopped(): void {
    clearMessages()
  }

  protected onWorkerError(type: ErrorType.Timeout | ErrorType.Worker, message: string): void {
    this.running.set(false)
    this.runFailed.set(true)
    if (type == ErrorType.Timeout) {
      displayMessage("This is taking very long. Could there be a loop that never ends?", "error", { single: true })
    } else if (message.includes("SyntaxError")) {
      displayMessage("There's a typo somewhere in your code. Please have another look.", "error", { single: true })
    } else {
      displayMessage("Something went wrong. Please try again.", "error", { single: true })
    }
  }

  protected lineExecutionCallback(line: number) {
    this.lineInExecution = line
  }

  protected onUserCodeError(err: ExecutionError, line: number, column: number) {
    this.running.set(false)
    this.runFailed.set(true)
    const indicator = err.stack?.split("\n")[0] || err.message || "Something went wrong. Please try again."

    let originalPosition: MappedPosition | null = null

    // the browser gives no position (line -1): fall back to the last line that was executing
    if (line >= 1 && this.transpileSourceMap && this.preprocessSourceMap) {
      const intermediateConsumer = new SourceMapConsumer(JSON.parse(this.transpileSourceMap))
      let intermediatePosition: MappedPosition | null = intermediateConsumer.originalPositionFor({
        line,
        column,
      })
      if (intermediatePosition?.source !== ORIGINAL_SOURCE_NAME) {
        // fallback 1: search for mapping above and below line
        intermediatePosition = this.fallbackFindOriginalLine(intermediateConsumer, line, column)
      }

      if (!intermediatePosition?.line) return displayMessage(indicator, "error", { single: true })
      originalPosition = new SourceMapConsumer(this.preprocessSourceMap).originalPositionFor({
        line: intermediatePosition.line,
        column: intermediatePosition.column,
      })
      if (!originalPosition.line) return displayMessage(indicator, "error", { single: true })
      originalPosition.column = intermediatePosition.column
    }

    if (originalPosition === null && this.lineInExecution !== null) {
      // fallback 2: use line execution callback; used when transpiling on the playground backend
      originalPosition = {
        line: this.lineInExecution,
        column: -1,
        source: ORIGINAL_SOURCE_NAME,
      }
    }

    if (originalPosition === null) {
      displayMessage(indicator, "error", { single: true })
      addLog([indicator], "error")
      return
    }

    const position =
      originalPosition.column >= 0
        ? `${originalPosition.line}:${originalPosition.column}`
        : `Line ${originalPosition.line}`

    displayMessage(`Line ${originalPosition.line}: ${indicator}`, "error", { single: true })
    this.editorRef.get().highlight(originalPosition.line, originalPosition.column)
    addLog([`${position} - ${indicator}`], "error")
  }

  private fallbackFindOriginalLine(
    consumer: SourceMapConsumer,
    findLine: number,
    findColumn: number
  ): MappedPosition | null {
    let candidate: MappingItem | null = null
    consumer.eachMapping(mapping => {
      if (mapping.generatedLine < findLine - FALLBACK_FIND_ORIGINAL_MAX_DELTA) return
      if (mapping.generatedLine > findLine) return
      if (mapping.generatedLine == findLine && mapping.generatedColumn > findColumn) return
      if (mapping.source !== ORIGINAL_SOURCE_NAME) return
      candidate = mapping // use last candidate
    })
    let final = candidate as MappingItem | null
    return final
      ? { line: final.originalLine ?? 0, column: final.originalColumn ?? 0, source: final.source! }
      : null
  }

  private onTranspilationError(transpiled: ResultDtoInterface | null, _originalCode: string) {
    try {
      this.failRun()
      this.editorRef.get().clearHighlight()
      if (transpiled == null) throw new Error("No transpilation result")

      if (transpiled.status != TranspilationStatus.CompilationError) {
        displayMessage("Something went wrong. Please try again.", "error", { single: true })
        console.error(transpiled.status, transpiled)
      }

      const lines = this.findCompilerErrorLines(transpiled)

      if (typeof lines === "number") {
        displayMessage(`Please check line ${lines}`, "error", { single: true })
        addLog([transpiled.message], "error")
        return
      }

      if (Array.isArray(lines) && lines.length > 0) {
        if (!this.preprocessSourceMap) throw new Error("No preprocess source map available")
        const preprocessConsumer = new SourceMapConsumer(this.preprocessSourceMap)
        for (const el of lines) {
          const originalPosition = preprocessConsumer.originalPositionFor({
            line: el.line + 1,
            column: el.ch,
          })
          addLog([`${originalPosition.line}:${el.ch} - ${el.message}`], "error")
          this.editorRef.get().highlight(
            originalPosition.line,
            el.ch // columns are not modified by preprocessing
          )
        }
        if (lines.length === 1) {
          const prefix = lines[0].message.includes(": ")
            ? lines[0].message.split(": ")[0] + " in line"
            : "Please check line"
          displayMessage(
            `${prefix} ${preprocessConsumer.originalPositionFor({ line: lines[0].line + 1, column: lines[0].ch }).line}`,
            "error",
            { single: true }
          )
        } else {
          displayMessage("Please check the highlighted lines", "error", { single: true })
        }
        return
      }

      displayMessage("Please check your code", "error", { single: true })
      console.error("Transpilation failed", transpiled)
    } catch (e) {
      this.failRun()
      displayMessage("Something went wrong. Please try again.", "error", { single: true })
      console.error(e, transpiled)
    }
  }

  private findCompilerErrorLines(
    transpiled: ResultDtoInterface
  ): number | { line: number; ch: number; message: string }[] | null {
    if (transpiled.message) {
      const line = this.matchLineInTranspilationError(transpiled.message)
      if (line) return line
    }
    if (transpiled.transpilerHints && transpiled.transpilerHints.length > 0) {
      const errors = transpiled.transpilerHints.filter(h => h.severity === "ERROR")
      return errors.map(e => ({
        line: e.interval.start.line,
        ch: e.interval.start.ch,
        message: e.message,
      }))
    }
    return null
  }
}
