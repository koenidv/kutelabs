import { describe, expect, test } from "bun:test"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { generateNavigationMap, sortChallenges } from "../../src/navigation/navigationUtils"
import { missingBlocks, typedTexts } from "./available"
import { languageOf, runCode, runMixed, type Outcome } from "./harness"

/*
 * Checks every lesson that learners get (not the ones in sections with devOnly):
 * - it follows the schema, and lessons are ordered without gaps
 * - the solution passes all tests, the starting state does not
 * - the solution only uses blocks that are available
 * - the story tells what to type, quizzes have exactly one right answer
 *
 * Lessons with Kotlin need the public Kotlin Playground: KOTLIN_PLAYGROUND=1 bun test app/test/lessons
 */

const KOTLIN = Boolean(process.env["KOTLIN_PLAYGROUND"])
const ROOT = join(dirname(import.meta.path), "../..")
const CHALLENGES = join(ROOT, "src/content/challenges")

/** Lessons that are done as soon as they are run, so the start state may pass */
const MAY_PASS_AT_START = ["first-steps/what-happened"]

type Item = { id: string; data: any }
const read = (path: string) => JSON.parse(readFileSync(path, "utf8"))
const items: Item[] = readdirSync(CHALLENGES, { withFileTypes: true })
  .filter(it => it.isDirectory())
  .flatMap(dir =>
    readdirSync(join(CHALLENGES, dir.name))
      .filter(it => it.endsWith(".json"))
      .map(file => ({
        id: `${dir.name}/${file.replace(/\.json$/, "")}`,
        data: read(join(CHALLENGES, dir.name, file)),
      }))
  )
const sections = items.filter(it => it.id.endsWith("/section"))
const devSections = new Set(sections.filter(it => it.data.devOnly).map(it => it.id.split("/")[0]))
const lessons = items.filter(
  it => !it.id.endsWith("/section") && !devSections.has(it.id.split("/")[0])
)

// schema

async function loadAjv() {
  const candidates = [
    "ajv/dist/2020",
    join(ROOT, "../node_modules/yaml-language-server/node_modules/ajv/dist/2020.js"),
  ]
  for (const path of candidates) {
    try {
      const mod = await import(path)
      return new mod.default({ strict: false, allErrors: true, validateFormats: false })
    } catch {
      // try the next one
    }
  }
  throw new Error("Needs ajv 8 (ajv/dist/2020) to validate schemas, e.g. `bun add -d ajv`")
}

async function createValidators() {
  const ajv = await loadAjv()
  const schemaFiles = [
    "../editor-mixed/src/schema/connector.schema.json",
    "../editor-mixed/src/schema/blocks.schema.json",
    "../editor-mixed/src/schema/editor.schema.json",
    "src/schema/editor-code.schema.json",
    "src/schema/postcard.schema.json",
    "src/schema/editor-quiz.schema.json",
    "src/schema/section.schema.json",
    "src/schema/challenge.schema.json",
  ]
  // $ids in the schemas are not always where the file is, but references are relative to the file
  for (const file of schemaFiles) {
    const schema = read(join(ROOT, file))
    schema.$id = `https://kutelabs.test/${relative(join(ROOT, ".."), join(ROOT, file))}`
    ajv.addSchema(schema)
  }
  const get = (file: string) => ajv.getSchema(`https://kutelabs.test/${file}`)!
  return {
    challenge: get("app/src/schema/challenge.schema.json"),
    section: get("app/src/schema/section.schema.json"),
  }
}
const validators = await createValidators()

const withoutSchemaKey = ({ $schema: _, ...rest }: any) => rest
const errorsOf = (validate: any) =>
  (validate.errors ?? [])
    .filter((it: any) => !["anyOf", "oneOf", "if", "then", "allOf", "$ref"].includes(it.keyword))
    .slice(0, 8)
    .map((it: any) => `${it.instancePath} ${it.message}`)

describe("content structure", () => {
  test("there are lessons", () => expect(lessons.length).toBeGreaterThan(30))

  test("every section has a section.json", () => {
    const folders = new Set(items.map(it => it.id.split("/")[0]))
    for (const folder of folders) expect(sections.map(it => it.id)).toContain(`${folder}/section`)
  })

  test("sections have unique orders", () => {
    const orders = sections.map(it => it.data.order)
    expect(new Set(orders).size).toBe(orders.length)
  })

  test("sections follow the plan", () => {
    const visible = sections.filter(it => !it.data.devOnly).sort((a, b) => a.data.order - b.data.order)
    expect(visible.length).toBe(9)
    expect(visible[visible.length - 1].id).toBe("final/section")
  })

  test("the schema rejects what it should", () => {
    expect(validators.challenge({ story: { order: 1 } })).toBe(false)
    expect(validators.section({ title: 3 })).toBe(false)
  })

  test("section drawings exist", () => {
    for (const it of sections.filter(s => s.data.character))
      expect(existsSync(join(ROOT, "src/assets/characters", `${it.data.character}.svg`))).toBe(true)
  })

  test("sections validate", () => {
    for (const it of sections) {
      const validate = validators.section
      expect(validate(withoutSchemaKey(it.data)) ? [] : errorsOf(validate)).toEqual([])
    }
  })

  test("orders are unique within a section", () => {
    const bySection = Map.groupBy(lessons, it => it.id.split("/")[0])
    for (const [section, list] of bySection) {
      const orders = list.map(it => it.data.story.order)
      expect(new Set(orders).size, `orders in ${section}: ${orders}`).toBe(orders.length)
    }
  })

  test("there is a complete path from the first lesson to the postcard", () => {
    const sorted = sortChallenges(
      items.filter(it => !devSections.has(it.id.split("/")[0])) as any
    ).filter(it => it.type === "challenge")
    const map = generateNavigationMap(sorted)
    expect(sorted.length).toBe(lessons.length)
    expect(sorted[0].id).toBe("introduction/whats-this")
    expect(sorted[sorted.length - 1].id).toBe("final/done")
    let current = map.get(sorted[0].id)!
    const walked = [sorted[0].id]
    while (current.next) {
      walked.push(current.next.id)
      current = map.get(current.next.id)!
    }
    expect(walked).toEqual(sorted.map(it => it.id))
    expect(map.get("final/done")!.next).toBeNull()
    expect(map.get("introduction/whats-this")!.previous).toBeNull()
  })

  test("titles are unique", () => {
    const titles = lessons.map(it => it.data.story.title)
    expect(titles.filter((it, i) => titles.indexOf(it) !== i)).toEqual([])
  })
})

// planning, so that lessons that need Kotlin are known when the tests are defined

type Plan = { lesson: Item; kind: "mixed" | "code" | "quiz" | "postcard"; kotlin: boolean }
const plans: Plan[] = []
for (const lesson of lessons) {
  const editor = lesson.data.editor
  if (editor.type === "mixed") {
    const solution = lesson.data.solution?.initialBlocks ?? editor.initialBlocks
    const language = await languageOf(lesson.data, solution)
    const startLanguage = await languageOf(lesson.data, editor.initialBlocks)
    plans.push({ lesson, kind: "mixed", kotlin: language === "kt" || startLanguage === "kt" })
  } else {
    plans.push({ lesson, kind: editor.type, kotlin: editor.type === "code" })
  }
}

const isTrivial = (fn: string) => /^\(\)\s*=>\s*true;?$/.test(fn.trim())
const words = (text: string) => text.replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length
const squash = (text: string) => text.replace(/[`*_]/g, "").replace(/\s+/g, " ").trim()

for (const { lesson, kind, kotlin } of plans) {
  const { id, data } = lesson
  describe(id, () => {
    test("is valid against the schema", () => {
      const validate = validators.challenge
      expect(validate(withoutSchemaKey(data)) ? [] : errorsOf(validate)).toEqual([])
    })

    test("is written for learners", () => {
      const { story } = data
      const text: string = story.dialog.static
      expect(text.toLowerCase()).not.toContain("todo")
      if (kind !== "postcard") {
        const descriptions = data.tests.flatMap((set: any) => Object.values(set.run).map((t: any) => t.description))
        const everything = JSON.stringify([story, data.goal, data.hints, descriptions])
        expect(JSON.stringify([everything, data.tests]), 'say "Output", there is no Logs tab').not.toMatch(/\bLogs?\b/)
        expect(everything, "no HTML in texts").not.toMatch(/<\/?[a-z][^>]*>/i)
        expect(everything, "American spelling").not.toMatch(/colour|favourite|neighbour|centre\b/i)
      }
      expect(JSON.stringify(story)).not.toContain("promise.webp")
      expect(story.character, "needs a character").toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(
        existsSync(join(ROOT, "src/assets/characters", `${story.character}.svg`)),
        `no drawing src/assets/characters/${story.character}.svg`
      ).toBe(true)
      expect(story.imageStart).toBeUndefined()
      expect(story.imageEnd === undefined || kind === "mixed" && id === "introduction/whats-this").toBe(true)
      expect(story.title.length).toBeLessThanOrEqual(40)
      expect(story.description.length).toBeGreaterThan(10)
      expect(story.color).toMatch(/^#[0-9a-fA-F]{6}$/)
      if (kind !== "postcard") {
        expect(typeof data.goal, "needs a goal").toBe("string")
        expect(data.goal.split(" ").length).toBeLessThanOrEqual(25)
        expect(data.goal.endsWith("!") && data.goal.split("!").length > 2).toBe(false)
        const count = words(text)
        expect(count, `story has ${count} words`).toBeGreaterThanOrEqual(25)
        expect(count, `story has ${count} words`).toBeLessThanOrEqual(120)
        expect((text.match(/!/g) ?? []).length, "too many exclamation marks").toBeLessThanOrEqual(2)
      }
      if (kind === "mixed" || kind === "code") {
        expect(data.hints?.length ?? 0, "needs hints").toBeGreaterThanOrEqual(2)
        expect(data.hints.every((it: string) => it.trim().length > 10)).toBe(true)
      }
    })

    test("tests explain what is off", () => {
      for (const set of data.tests) {
        for (const [testId, test] of Object.entries<any>(set.run)) {
          expect(test.description.length, `${testId} needs a description`).toBeGreaterThan(5)
          if (isTrivial(test.function)) continue
          const hasMessage = /(["'`])(?:(?!\1)[^\\]|\\.){20,}\1/.test(test.function)
          expect(hasMessage, `${testId} should return a message that explains what is off`).toBe(true)
        }
      }
      if (kind === "mixed" || kind === "code")
        expect(Object.keys(data.tests[0]?.run ?? {}).length, "needs tests").toBeGreaterThan(0)
    })

    if (kind === "quiz") {
      test("quiz has exactly one right answer per question, all explained", () => {
        for (const q of data.editor.questions) {
          expect(q.options.filter((it: any) => it.correct).length).toBe(1)
          for (const option of q.options) expect(option.explanation.trim().length).toBeGreaterThan(10)
        }
      })
      return
    }
    if (kind === "postcard") return

    test("has a reference solution", () => {
      expect(data.solution, "needs a solution").toBeDefined()
      if (kind === "mixed") expect(data.solution.initialBlocks.length).toBeGreaterThan(0)
      else expect(data.solution.code.trim().length).toBeGreaterThan(0)
    })

    if (kind === "mixed") {
      const editor = data.editor
      const solution = data.solution?.initialBlocks ?? []

      test("the solution only uses available blocks", () => {
        expect(missingBlocks(editor.initialBlocks, editor.initialDrawerBlocks, solution)).toEqual([])
      })

      test("what has to be typed is in the story", () => {
        const text = squash(`${data.story.dialog.static}\n${data.goal ?? ""}`)
        const typed = typedTexts(editor.initialBlocks, solution)
        for (const it of typed)
          for (const line of it.split("\n").map(l => l.trim()).filter(Boolean))
            expect(text, `"${line}" should be in the story or goal`).toContain(squash(line))
      })

      test("every function has room: blocks do not overlap at the start", () => {
        const roots = editor.initialBlocks.filter((it: any) => it.block.type === "function")
        const mains = roots.filter((it: any) => it.block.data.name === (editor.mainFunction ?? "main"))
        for (const it of mains) {
          expect(it.coordinates.x).toBeLessThan(400)
          expect(it.coordinates.y).toBeLessThan(300)
        }
        const spots = roots.map((it: any) => `${Math.round(it.coordinates.x / 40)},${Math.round(it.coordinates.y / 40)}`)
        expect(new Set(spots).size).toBe(spots.length)
      })
    } else {
      test("what has to be typed is in the story", () => {
        const text = squash(`${data.story.dialog.static}\n${data.goal ?? ""}`)
        const starting: string = data.editor.initialValue
        const literals = (data.solution?.code ?? "").match(/"((?:[^"\\]|\\.)*)"/g) ?? []
        for (const literal of literals)
          if (!starting.includes(literal))
            expect(text, `${literal} should be in the story or goal`).toContain(
              squash(literal.slice(1, -1))
            )
      })
    }

    const run = async (which: "solution" | "start"): Promise<Outcome | "needs-kotlin"> => {
      if (kind === "mixed") {
        const blocks = which === "solution" ? data.solution.initialBlocks : data.editor.initialBlocks
        return runMixed(data, blocks, KOTLIN)
      }
      if (!KOTLIN) return "needs-kotlin"
      return runCode(data, which === "solution" ? data.solution.code : data.editor.initialValue)
    }
    const skip = kotlin && !KOTLIN
    const timeout = kotlin ? 120_000 : 20_000
    const report = (outcome: Outcome) =>
      JSON.stringify({ error: outcome.error, tests: outcome.tests, logs: outcome.logs }, null, 1)

    test.skipIf(skip)(
      "the solution passes all tests",
      async () => {
        const outcome = await run("solution")
        if (outcome === "needs-kotlin") throw new Error("needs the Kotlin Playground")
        expect(outcome.passed, report(outcome)).toBe(true)
      },
      timeout
    )

    test.skipIf(skip)(
      "the starting state does not pass",
      async () => {
        if (MAY_PASS_AT_START.includes(id)) return
        const outcome = await run("start")
        if (outcome === "needs-kotlin") throw new Error("needs the Kotlin Playground")
        expect(outcome.passed, "passes without doing anything").toBe(false)
      },
      timeout
    )
  })
}
