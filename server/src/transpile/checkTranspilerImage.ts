import { $ } from "bun"
import { env } from "../env"

/**
 * Checks if the image used for transpilation is available.
 * Transpiling is not possible without it, which is only acceptable during development.
 */
export async function checkTranspilerImage(
  exit: (code: number) => void = process.exit
): Promise<boolean> {
  const problem = await findProblem()
  if (!problem) return true

  if (env.ENV === "development") {
    console.warn(`WARN: Transpilation will not work. ${problem}`)
  } else {
    console.error(problem)
    exit(1)
  }
  return false
}

async function findProblem(): Promise<string | null> {
  try {
    const { stdout, stderr, exitCode } = await $`docker images ${env.TRANSPILER_NAME}`
      .nothrow()
      .quiet()
    if (exitCode !== 0) return `Could not check Docker images: ${stderr.toString().trim()}`
    if (!stdout.includes(env.TRANSPILER_NAME))
      return `Docker image '${env.TRANSPILER_NAME}' is not present`
    return null
  } catch (e) {
    return `Could not check Docker images: ${e instanceof Error ? e.message : e}`
  }
}
