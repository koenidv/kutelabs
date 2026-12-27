import { describe, expect, test } from "bun:test"
import { create, forEach, fun, kotlin, load, math, op, print, run, steps, value, variable } from "./program"
import { programs } from "./programs"

describe("compiled JavaScript", () => {
  programs.forEach(it =>
    test(it.name, async () => {
      const { logs, error } = await run(...it.blocks)
      expect(error).toBeUndefined()
      expect(logs).toEqual(it.prints)
    })
  )

  const fails = async (block: any) => (await run(fun("main", block))).error
  test("explains errors in simple words", async () => {
    expect(await fails(print(math(value(1), "/", value(0))))).toBe("You can't divide by zero")
    expect(await fails(print(op("ToInt", value("abc"))))).toBe('"abc" is not a whole number')
    expect(await fails(print(op("ListGet", value([1]), value(1))))).toContain("There is no item 1")
    expect(
      await fails(
        steps(
          create("l", "dynamic", value([1])),
          forEach("x", variable("l"), op("ListAdd", variable("l"), value(1)))
        )
      )
    ).toContain("while going through")
  })
})

describe("readable Kotlin", () => {
  programs.forEach(it =>
    test(it.name, async () => expect(await kotlin(...it.blocks)).toBe(it.kotlin))
  )

  test("shows holes for missing blocks", async () => {
    expect(await kotlin(fun("main", print(undefined as any)))).toBe(
      "fun main() {\n    println(___)\n}"
    )
  })
})

test("types are worked out from values and lists", async () => {
  const { variables } = await load(
    fun(
      "main",
      steps(
        create("words", "dynamic", value(["a"], "array<string>")),
        create("half", "dynamic", math(value(1), "+", value(0.5, "float"))),
        create("self", "dynamic", variable("self")),
        forEach("word", variable("words"), print(variable("word")))
      )
    )
  )
  expect(variables.getVariableType("words")).toBe("array<string>" as any)
  expect(variables.getVariableType("word")).toBe("string" as any)
  expect(variables.getVariableType("half")).toBe("float" as any)
  expect(variables.getVariableType("self")).toBeUndefined()
})

test("functions show the type they return, also if it depends on parameters", async () => {
  const code = await kotlin(
    fun("double", null, {
      params: [{ name: "amount", type: "int" }],
      output: math(variable("amount"), "*", value(2)),
    })
  )
  expect(code).toStartWith("fun double(amount: Int): Int {")
})
