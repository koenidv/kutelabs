import {
  restoreBlockIds,
  standardizeBlockIds,
} from "@kutelabs/server/src/transpile/standardizeBlockIds"
import { describe, test, expect, spyOn } from "bun:test"

describe("standardizeBlockIds", () => {
  describe("standardization", () => {
    test("removes original ids", () => {
      const code = `markBlock("a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1");\ntest();\nmarkBlock("b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1");\mtest();`
      const { code: standardized } = standardizeBlockIds(code)
      expect(standardized).not.toMatch(/a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1/)
      expect(standardized).not.toMatch(/b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1/)
    })

    test("output is independent of block ids in code", () => {
      const code1 = `markBlock("a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1");\ntest();\nmarkBlock("b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1");\mtest();`
      const code2 = `markBlock("b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1");\ntest();\nmarkBlock("c1c1c1c1-c1c1-c1c1-c1c1-c1c1c1c1c1c1");\mtest();`
      const { code: standardized1 } = standardizeBlockIds(code1)
      const { code: standardized2 } = standardizeBlockIds(code2)
      expect(standardized1).toBe(standardized2)
    })

    test("does not affect remaining code", () => {
      const code = `markBlock("a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1");\ntest();\nmarkBlock("b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1");\mtest();special.code();\nreturn 0;`
      const { code: standardized } = standardizeBlockIds(code)
      expect(standardized).toMatch(
        /markBlock\("[^"]+"\);\ntest\(\);\nmarkBlock\("[^\"]+"\);\mtest\(\);special.code\(\);\nreturn 0;/
      )
    })

    test("only applies in markBlock calls", () => {
      const code = `"a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1";markBlock("b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1")`
      const { code: standardized, ids } = standardizeBlockIds(code)
      expect([ids.entries()]).toHaveLength(1)
      expect(standardized).toMatch(/"a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1";markBlock\("[^\"]+"\)/)
    })
  })

  describe("standardization-restoration", () => {
    test("restored correctly after standardization", () => {
      const code = `markBlock("a1a1a1a1-a1a1-a1a1-a1a1-a1a1a1a1a1a1");\ntest();\nmarkBlock("b1b1b1b1-b1b1-b1b1-b1b1-b1b1b1b1b1b1");\mtest();`
      const { code: standardized, ids } = standardizeBlockIds(code)
      const restored = restoreBlockIds(standardized, ids)
      expect(restored).toBe(code)
    })
  })

  describe("edge cases", () => {
    const call = (id: string) => `markBlock("${id}");\n`

    test("same id is replaced everywhere, not just the first occurrence", () => {
      const code = call("aaaa") + call("bbbb") + call("aaaa") + call("aaaa")
      const { code: standardized, ids } = standardizeBlockIds(code)
      expect(ids.size).toBe(2)
      expect(standardized).not.toContain("aaaa")
      expect(restoreBlockIds(standardized, ids)).toBe(code)
    })

    test("ids that also appear elsewhere in the code only change in marking calls", () => {
      const code = `val x = "abc"\n${call("abc")}println("abc")`
      const { code: standardized, ids } = standardizeBlockIds(code)
      expect(standardized).toContain(`val x = "abc"`)
      expect(standardized).toContain(`println("abc")`)
      expect(standardized).not.toContain(`markBlock("abc")`)
      expect(restoreBlockIds(standardized, ids)).toBe(code)
    })

    test("more than nine ids restore without prefix collisions", () => {
      const original = Array.from({ length: 12 }, (_, i) => `id-${i}-x`)
      const code = original.map(call).join("")
      const { code: standardized, ids } = standardizeBlockIds(code)
      expect(restoreBlockIds(standardized, ids)).toBe(code)
    })

    test("ids with regex special characters and non hex ids", () => {
      const code = call("a.b*c") + call("Block_Z9") + "x.b*c a.b"
      const { code: standardized, ids } = standardizeBlockIds(code)
      expect(ids.size).toBe(2)
      expect(restoreBlockIds(standardized, ids)).toBe(code)
    })

    test("user code containing the placeholder is not corrupted", () => {
      const code = `val __block1 = 5\n${call("id1")}println(__block1)`
      const { code: standardized, ids } = standardizeBlockIds(code)
      expect(restoreBlockIds(standardized, ids)).toBe(code)
    })

    test("restores ids in transpiled output that is not an exact copy of the input", () => {
      const { code, ids } = standardizeBlockIds(call("real-id"))
      const output = `function main() { markBlock("${[...ids.values()][0]}"); }`
      expect(restoreBlockIds(output, ids)).toBe(`function main() { markBlock("real-id"); }`)
    })

    test("code without marking calls is unchanged", () => {
      const { code, ids } = standardizeBlockIds("fun main() {}")
      expect(code).toBe("fun main() {}")
      expect(ids.size).toBe(0)
      expect(restoreBlockIds(code, ids)).toBe("fun main() {}")
    })

    test("does not log", () => {
      const spy = spyOn(console, "log")
      const { code, ids } = standardizeBlockIds(call("a"))
      restoreBlockIds(code, ids)
      expect(spy).not.toHaveBeenCalled()
      spy.mockRestore()
    })
  })
})
