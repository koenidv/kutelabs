import { describe, expect, test } from "bun:test"
import { SandboxCallbacks, SandboxTestRunner, TestResult, type TestSuite } from "../src"
import { findUserCodePosition } from "../src/TestRunner"

type Outcome = {
  results: Record<string, { result: TestResult; message?: string }>
  logs: any[]
  generalError?: string
  codeError?: { message: string; line: number }
  finished: number
}

async function run(code: string, tests: TestSuite, argNames: string[] = [], delay = 0) {
  const out: Outcome = { results: {}, logs: [], finished: 0 }
  const runner = new SandboxTestRunner(
    tests,
    (id, result, message) => (out.results[id] = { result, message }),
    type => (out.generalError = type),
    (err, line) => (out.codeError = { message: err.message, line }),
    () => out.finished++
  )
  await runner.execute(code, {
    argNames,
    entrypoint: "main",
    timeout: 300,
    executionDelay: delay,
    callbacks: new SandboxCallbacks({ console: { log: (it: any) => out.logs.push(it) } }),
  })
  return out
}
const returns = (expected: any) => ({
  description: "",
  function: ({ result }: any) => result === expected || `got ${result}`,
})

describe("TestRunner", () => {
  test("long programs and further inputs don't have to be watched step by step", async () => {
    const start = performance.now()
    const out = await run(
      "async function main(n) { for (let i = 0; i < n; i++) await requestWait(); return n }",
      [{ args: [[200], [201]], run: { a: { description: "", function: ({ args, result }: any) => args[0] === result } } }],
      ["n"],
      20
    )
    expect(out.results["a"]!.result).toBe(TestResult.Passed)
    expect(performance.now() - start).toBeLessThan(1500) // 20ms * 401 steps would take 8s
  })

  test("slow devices have enough time for long programs, as long as something happens", async () => {
    const out = await run(
      `async function main(n) {
        for (let i = 0; i < 8; i++) {
          await requestWait()
          const end = Date.now() + 60
          while (Date.now() < end);
        }
        return n
      }`,
      [{ args: [[1], [2]], run: { a: { description: "", function: ({ args, result }: any) => args[0] === result } } }],
      ["n"]
    )
    expect(out.generalError).toBeUndefined()
    expect(out.results["a"]!.result).toBe(TestResult.Passed)
  })

  test("passes when the result is correct", async () => {
    const out = await run("function main() { return 1 }", [{ args: [[]], run: { a: returns(1) } }])
    expect(out.results["a"].result).toBe(TestResult.Passed)
    expect(out.finished).toBe(1)
  })

  test("gives each test its own verdict", async () => {
    const out = await run("function main() { return 1 }", [
      { args: [[]], run: { a: returns(2), b: returns(1) } },
    ])
    expect(out.results["a"]).toEqual({ result: TestResult.Failed, message: "got 1" })
    expect(out.results["b"].result).toBe(TestResult.Passed)
  })

  test("mentions the failing input and stops there", async () => {
    const double = {
      description: "",
      function: ({ args, result }: any) => result === args[0] * 2 || "not doubled",
    }
    const out = await run(
      "function main(x) { return x > 2 ? 0 : x * 2 }",
      [{ args: [[1], [3], [4]], run: { a: double } }],
      ["x"]
    )
    expect(out.results["a"]).toEqual({ result: TestResult.Failed, message: "With 3: not doubled" })
  })

  test("supports arrays as arguments", async () => {
    const out = await run(
      "function main(x) { return x.length }",
      [{ args: [[[1, 2]]], run: { a: returns(2) } }],
      ["x"]
    )
    expect(out.results["a"].result).toBe(TestResult.Passed)
  })

  test("does not evaluate templates, quotes or backslashes in user code", async () => {
    const code = "function main() { return 'a${1 + 1}`\\\\n\"' }"
    const out = await run(code, [{ args: [[]], run: { a: returns('a${1 + 1}`\\n"') } }])
    expect(out.results["a"].result).toBe(TestResult.Passed)
  })

  test("reports the line of an error in user code", async () => {
    const code = "function main() {\n  const a = 1\n  throw new Error('oh no')\n}"
    const out = await run(code, [{ args: [[]], run: { a: returns(1) } }])
    expect(out.codeError?.message).toBe("oh no")
    expect(out.results["a"].result).toBe(TestResult.Failed)
    expect(out.finished).toBe(1)
  })

  test("stops blocking infinite loops", async () => {
    const out = await run("function main() { while (true) {} }", [
      { args: [[]], run: { a: returns(1) } },
    ])
    expect(out.generalError).toBe("timeout")
  })

  test("stops infinite loops that wait for highlighting", async () => {
    const out = await run("async function main() { while (true) { await requestWait() } }", [
      { args: [[]], run: { a: returns(1) } },
    ])
    expect(out.generalError).toBe("timeout")
    expect(out.finished).toBe(1)
  }, 20000)

  test("can print values that can't be cloned", async () => {
    const out = await run("function main() { console.log(() => 1) }", [{ args: [[]], run: {} }])
    expect(out.logs).toEqual(["() => 1"])
  })

  test("can run again after being cancelled", async () => {
    const results: TestResult[] = []
    const runner = new SandboxTestRunner(
      [{ args: [[]], run: { a: returns(undefined) } }],
      (_, r) => results.push(r)
    )
    const config = {
      argNames: [],
      entrypoint: "main",
      timeout: 1000,
      executionDelay: 100,
      callbacks: new SandboxCallbacks({}),
    }
    const first = runner.execute("async function main() { await requestWait() }", config)
    runner.cancel()
    await first
    await runner.execute("async function main() { await requestWait() }", config)
    expect(results.at(-1)).toBe(TestResult.Passed)
  })
})

test("findUserCodePosition supports different browsers", () => {
  expect(
    findUserCodePosition("Error: x\n at main (eval at <anonymous> (blob:x:1:2), <anonymous>:6:9)")
  ).toEqual([3, 9])
  expect(findUserCodePosition("main@blob:http://x line 5 > Function:6:9")).toEqual([3, 9])
  expect(findUserCodePosition("main@\n@")).toEqual([-1, -1])
})
