import { findIncomplete } from "@kutelabs/editor-mixed/src/compile/findIncomplete"
import { describe, expect, test } from "bun:test"
import { fun, load, op, print, value } from "./program"
import { programs } from "./programs"

const messages = async (...blocks: any[]) =>
  findIncomplete((await load(...blocks)).blockRegistry.root!).map(it => it.message)

describe("incomplete programs", () => {
  programs.forEach(it =>
    test(`${it.name} is complete`, async () => expect(await messages(...it.blocks)).toEqual([]))
  )

  test("reports every empty input once", async () => {
    expect(await messages(fun("main", print(undefined as any)))).toEqual([
      "Something is missing here. Connect a value to the empty spot.",
    ])
    expect(await messages(fun("main", print(op("Join", undefined as any, value("b")))))).toHaveLength(1)
    expect(await messages(fun("main", print(op("Join"))))).toEqual(["This block needs 2 more values."])
  })

  test("variables without a value", async () => {
    expect(
      await messages(
        fun("main", { type: "variable_init", data: { name: "snacks", type: "int" } } as any)
      )
    ).toEqual(["\"snacks\" is still empty. Connect a value to it."])
  })
})
