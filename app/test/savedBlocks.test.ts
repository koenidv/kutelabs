import { describe, expect, test } from "bun:test"
import { readSavedBlocks, saveBlocks } from "../src/state/savedBlocks"
import { tokenizeKotlin } from "../src/components/tokenizeKotlin"

const createStorage = () => {
  const map = new Map<string, string>()
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) }
}
const state = { initialBlocks: [{ block: { type: "function" } }], initialDrawerBlocks: [] } as any

describe("saved blocks", () => {
  test("are restored for the same lesson", () => {
    const storage = createStorage()
    saveBlocks("a", { initialBlocks: [] }, state, storage)
    expect(readSavedBlocks("a", { initialBlocks: [] }, storage)).toEqual(state)
    expect(readSavedBlocks("b", { initialBlocks: [] }, storage)).toBeNull()
  })
  test("are ignored when the lesson was changed or the data is broken", () => {
    const storage = createStorage()
    saveBlocks("a", { initialBlocks: [] }, state, storage)
    expect(readSavedBlocks("a", { initialBlocks: [1] }, storage)).toBeNull()
    storage.setItem("editor-blocks-a", "{")
    expect(readSavedBlocks("a", { initialBlocks: [] }, storage)).toBeNull()
  })
})

describe("Kotlin colors", () => {
  test("keep the whole line", () => {
    for (const line of ['    println("a \\" fun ${b}")', "for (i in 1..10) {", "var x: Int = ___", ""])
      expect(tokenizeKotlin(line).map(it => it.text).join("")).toBe(line)
  })
  test("find the parts", () => {
    expect(tokenizeKotlin('val a = max(1, "if")').filter(it => it.type !== "plain")).toEqual([
      { type: "keyword", text: "val" },
      { type: "call", text: "max" },
      { type: "number-literal", text: "1" },
      { type: "string", text: '"if"' },
    ])
  })
})
