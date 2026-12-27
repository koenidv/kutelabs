/**
 * Writes all lessons in ./sections to app/src/content/challenges.
 * Run with: bun app/test/lessons/author/build.ts [section files, e.g. loops functions]
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { lessonToJson, sectionToJson, type Lesson, type Section } from "./dsl"

const OUT = join(dirname(import.meta.path), "../../../src/content/challenges")

export type SectionModule = { section: Section; lessons: Lesson[] }

const files = [
  "introduction",
  "firstSteps",
  "variables",
  "decisions",
  "loops",
  "functions",
  "melting",
  "realKotlin",
  "final",
  "dev",
]

const only = process.argv.slice(2)
for (const file of files) {
  if (only.length > 0 && !only.includes(file)) continue
  let mod: SectionModule
  try {
    mod = (await import(`./sections/${file}`)).default
  } catch (e: any) {
    if (e?.code === "ERR_MODULE_NOT_FOUND" || String(e).includes("Cannot find module")) continue
    throw e
  }
  const dir = join(OUT, mod.section.id)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, "section.json"), JSON.stringify(sectionToJson(mod.section), null, 2) + "\n")
  for (const lesson of mod.lessons) {
    if (lesson.section !== mod.section.id)
      throw new Error(`${lesson.id} says section ${lesson.section}, but is in ${mod.section.id}`)
    writeFileSync(join(dir, `${lesson.id}.json`), JSON.stringify(lessonToJson(lesson), null, 2) + "\n")
  }
  console.log(`${mod.section.id}: ${mod.lessons.length} lessons`)
}
