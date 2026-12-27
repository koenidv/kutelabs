/**
 * Pausable execution timeout
 */
export class Timeout {
  private total = 0
  private remaining = 0
  private lastStart = 0
  private timer: ReturnType<typeof setTimeout> | null = null
  private onElapsed: (() => void) | null = null

  /**
   * Start the timeout with a total running duration. Duration excludes pause time.
   * @param ms The total duration of the timeout in milliseconds.
   * @returns A promise that resolves when the timeout is reached. It stays pending if the timeout is reset.
   */
  public start(ms: number): Promise<void> {
    this.reset()
    return new Promise(resolve => {
      this.onElapsed = resolve
      this.total = ms
      this.remaining = ms
      this.run()
    })
  }

  /** Reset the timeout */
  public reset() {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    this.onElapsed = null
    this.remaining = 0
    this.lastStart = 0
  }

  /**
   * Pause the timeout. Remaining time is saved. Does nothing if the timeout is not running.
   * @returns The remaining time of the timeout.
   */
  public pause(): number {
    if (this.timer === null) return this.remaining
    clearTimeout(this.timer)
    this.timer = null
    this.remaining = Math.max(0, this.remaining - (Date.now() - this.lastStart))
    return this.remaining
  }

  /**
   * Resume the timeout with the remaining time. Does nothing if the timeout is not paused.
   * @returns The remaining time of the timeout.
   */
  public resume(): number {
    if (this.onElapsed !== null && this.timer === null) this.run()
    return this.remaining
  }

  /** Begin again with the full time, also if the timeout is paused. Does nothing if it's not running. */
  public restart() {
    if (this.onElapsed === null) return
    if (this.timer) clearTimeout(this.timer)
    this.remaining = this.total
    this.run()
  }

  private run() {
    this.lastStart = Date.now()
    this.timer = setTimeout(() => {
      const elapsed = this.onElapsed
      this.reset()
      elapsed?.()
    }, this.remaining)
  }
}
