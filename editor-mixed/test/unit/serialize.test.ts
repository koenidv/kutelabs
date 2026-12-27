import { History } from "@kutelabs/editor-mixed/src/history/History"
import { BlockType } from "@kutelabs/editor-mixed/src/blocks/configuration/BlockType"
import { serialize } from "@kutelabs/editor-mixed/src/schema/serializer"
import { describe, expect, test } from "bun:test"
import { kotlin, load, op, fun, print, value } from "./compile/program"
import { programs } from "./compile/programs"

const isGenerated = ({ type }: { type: BlockType }) =>
  type === BlockType.Variable || type === BlockType.FunctionInvoke

describe("saved programs", () => {
  programs.forEach(it =>
    test(it.name, async () => {
      const { blockRegistry } = await load(...it.blocks)
      const state = JSON.parse(JSON.stringify(serialize(blockRegistry, isGenerated)))
      const blocks = state.initialBlocks.map((root: any) => root.block)
      expect(await kotlin(...blocks)).toBe(it.kotlin)

      const again = await load(...blocks)
      expect(serialize(again.blockRegistry, isGenerated).initialBlocks.map(b => b.block)).toEqual(
        blocks
      )
    })
  )

  test("keeps the position of a block when an earlier input is empty", async () => {
    const program = fun("main", print(op("Join", undefined as any, value("b"))))
    const { blockRegistry } = await load(program)
    const { initialBlocks } = JSON.parse(JSON.stringify(serialize(blockRegistry, isGenerated)))
    expect(await kotlin(initialBlocks[0].block)).toBe(await kotlin(program))
  })
})

describe("history", () => {
  const state = (value: string, type = "value") =>
    ({ initialBlocks: [{ block: { type, data: { value } } }] }) as any

  test("undo and redo", () => {
    const history = new History()
    history.replace(state("a"), true)
    history.push(state("b", "x"), 0)
    history.push(state("c", "y"), 5000)
    expect(history.undo()).toEqual(state("b", "x"))
    expect(history.undo()).toEqual(state("a"))
    expect(history.undo()).toBeNull()
    expect(history.redo()).toEqual(state("b", "x"))
    history.push(state("d", "z"), 9000)
    expect(history.canRedo).toBe(false)
  })

  test("typing is undone at once, unless there was a break", () => {
    const history = new History()
    history.replace(state(""), true)
    history.push(state("h"), 10000)
    history.push(state("hi"), 10200)
    history.push(state("hi you"), 20000)
    expect(history.undo()).toEqual(state("hi"))
    expect(history.undo()).toEqual(state(""))
  })

  test("ignores states without changes", () => {
    const history = new History()
    history.replace(state("a"), true)
    expect(history.push(state("a"))).toBe(false)
    expect(history.canUndo).toBe(false)
  })
})
