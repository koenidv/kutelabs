import { $ } from "bun"
import { env } from "../env"

/**
 * Checks if transpilation can use the gVisor runtime.
 * Always settles: resolves with whether runsc is available, and exits if the setup is unusable.
 * Docker itself being unavailable is fatal outside of development, transpiling needs it.
 */
export async function checkRunscEnvironment(
  exit: (code: number) => void = process.exit
): Promise<boolean> {
  const result = await dockerInfo()

  if (result.error !== undefined) {
    if (isDev()) {
      console.warn(`WARN: Docker is not available, transpilation will not work. ${result.error}`)
    } else {
      console.error(`Docker is not available and is required for transpilation. ${result.error}`)
      exit(1)
    }
    return false
  }

  const available = result.info.includes("runsc")
  if (!available) {
    if (!isDev() && (env.TRANSPILER_GVISOR ?? true)) {
      console.error("gVisor (runsc) is not available and is required for production.")
      exit(1)
    } else if (!isDev()) {
      console.warn("WARN: gVisor (runsc) is DISABLED. Transpilation security might be compromised.")
    } else {
      console.warn(
        "WARN: gVisor (runsc) is not available and will not be used for transpilation. This will break in production."
      )
    }
  }
  return available
}

function isDev() {
  return env.ENV === "development"
}

/** Never rejects. A missing docker binary makes bun's shell throw, a stopped daemon exits non-zero. */
async function dockerInfo(): Promise<{ info: string; error?: undefined } | { error: string }> {
  try {
    const { stdout, stderr, exitCode } = await $`docker info`.nothrow().quiet()
    if (exitCode !== 0) {
      return { error: stderr.toString().trim() || `docker info exited with code ${exitCode}` }
    }
    return { info: stdout.toString() }
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
}
