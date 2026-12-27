import type { CallbackCollection } from "./callbacks/CallbackCollection"
import { Timeout } from "./Timeout"

export enum ErrorType {
  Timeout = "timeout",
  Execution = "execution",
  Worker = "worker",
}

export type ExecutionError = {
  message: string
  stack: string
}

export type LogType = "log" | "error" | "warn"

export class Executor {
  onResult?: (args: any[], result: any) => void
  onError?: (type: ErrorType, error: ErrorEvent | ExecutionError) => void
  onCompleted?: () => void
  onRequestWait: (resolve: () => void) => void = resolve => resolve()

  private timeout = new Timeout()
  public pauseTimeout = () => this.timeout.pause()
  public restartTimeout = () => this.timeout.restart()

  public cancel: (() => void) | null = null

  constructor(
    onResult?: (args: any[], result: any) => void,
    onError?: (type: ErrorType, error: ErrorEvent | ExecutionError) => void,
    onCompleted?: () => void,
    onRequestWait?: (resolve: () => void) => void
  ) {
    this.onResult = onResult
    this.onError = onError
    this.onCompleted = onCompleted
    if (onRequestWait) this.onRequestWait = onRequestWait
  }

  /**
   * Runs a script in a new worker. Errors are reported using the onError callback.
   * @param timeoutMs how long the script can run without a sign of life, see `restartTimeout`
   * @returns promise that resolves as soon as the script completed, failed, timed out or was cancelled
   */
  async execute(script: string, timeoutMs: number, callbacks?: CallbackCollection): Promise<void> {
    let running = true

    const workerUrl = URL.createObjectURL(
      new Blob([script], {
        type: "application/javascript",
      })
    )
    const worker = new Worker(workerUrl)

    const executed = new Promise<void>(resolve => {
      worker.onmessage = event => {
        if (!running) return
        const { type, data } = event.data
        switch (type) {
          case "completed":
            resolve()
            break
          case "result":
            this.onResult?.(data.args, data.result)
            break
          case "error":
            this.onError?.(ErrorType.Execution, data as ExecutionError)
            break
          case "requestWait":
            this.onRequestWait(() => {
              if (running) worker.postMessage({ type: "resolveWait", id: data.id })
            })
            break
          default:
            callbacks?.onWorkerMessage(event)
        }
      }

      worker.onerror = error => {
        if (running) this.onError?.(ErrorType.Worker, error)
        resolve()
      }
    })

    const timedOut = this.timeout.start(timeoutMs).then(() => {
      if (running) this.onError?.(ErrorType.Timeout, { message: "Execution timed out", stack: "" })
    })

    const cancelled = new Promise<void>(resolve => (this.cancel = resolve))

    try {
      await Promise.race([executed, timedOut, cancelled])
    } finally {
      running = false
      worker.terminate()
      URL.revokeObjectURL(workerUrl)
      this.cancel = null
      this.timeout.reset()
      this.onCompleted?.()
    }
  }
}
