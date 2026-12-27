import { describe, expect, test } from "bun:test"
import {
  MAX_BULK_CHALLENGES,
  parseChallengeId,
  parseChallengeIds,
  parseNickname,
} from "../../../src/validation/userInput"

describe("userInput", () => {
  test("challenge id", () => {
    expect(parseChallengeId("intro/1")).toBe("intro/1")
    expect(parseChallengeId("  a ")).toBe("a")
    for (const bad of ["", "   ", 5, null, undefined, {}, "x".repeat(201)])
      expect(parseChallengeId(bad)).toBeNull()
  })

  test("challenge ids accept an empty list and dedupe", () => {
    expect(parseChallengeIds([])).toEqual([])
    expect(parseChallengeIds(["a", "b", "a"])).toEqual(["a", "b"])
  })

  test("challenge ids reject invalid input", () => {
    expect(parseChallengeIds(undefined)).toBeNull()
    expect(parseChallengeIds("a")).toBeNull()
    expect(parseChallengeIds(["a", 1])).toBeNull()
    expect(parseChallengeIds(["a", ""])).toBeNull()
    expect(
      parseChallengeIds(Array.from({ length: MAX_BULK_CHALLENGES + 1 }, (_, i) => `c${i}`))
    ).toBeNull()
  })

  test("nickname", () => {
    expect(parseNickname("  Ada ")).toBe("Ada")
    for (const bad of ["", "  ", 1, null, "x".repeat(51), "a\nb", "a\u0000b"])
      expect(parseNickname(bad)).toBeNull()
  })
})
