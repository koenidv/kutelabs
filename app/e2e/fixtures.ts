import { test as base, expect, type Page } from "@playwright/test"
import { readdirSync, readFileSync } from "node:fs"
import { codeFor } from "../../server/test/fakeGoogle"

const root = new URL("../src/content/challenges/", import.meta.url).pathname

export type Lesson = { id: string; data: any }

/** All lessons that are part of the site in production */
export const lessons: Lesson[] = readdirSync(root, { withFileTypes: true })
  .filter(it => it.isDirectory())
  .filter(it => !JSON.parse(readFileSync(`${root}${it.name}/section.json`, "utf8")).devOnly)
  .flatMap(section =>
    readdirSync(root + section.name)
      .filter(file => file.endsWith(".json") && file !== "section.json")
      .map(file => ({
        id: `${section.name}/${file.replace(".json", "")}`,
        data: JSON.parse(readFileSync(`${root}${section.name}/${file}`, "utf8")),
      }))
  )

export const lesson = (id: string) => lessons.find(it => it.id === id)!

/** Fails on uncaught errors, and never talks to analytics */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on("pageerror", e => {
        // Chrome reports skipped transitions between pages as errors, they have no effect
        if (!/^Transition was/.test(e.message)) errors.push(e.message)
      })
      await page.route(/posthog|sentry\.io/, route => route.abort())
      await use()
      expect(errors, "uncaught errors on the page").toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

export async function openLesson(page: Page, id: string) {
  await page.goto(`/learn/${id}`, { waitUntil: "domcontentloaded" })
  await page.waitForFunction(
    () => (document.querySelector("editor-mixed") as any)?.getKotlin?.().length > 0
  )
}

export async function loadSolution(page: Page, id: string) {
  await page.evaluate(state => (document.querySelector("editor-mixed") as any).load(state), {
    initialDrawerBlocks: [],
    ...lesson(id).data.solution,
  })
}

export const kotlin = (page: Page): Promise<string> =>
  page.evaluate(() =>
    (document.querySelector("editor-mixed") as any)
      .getKotlin()
      .map((line: { text: string }) => line.text)
      .join("\n")
  )

/**
 * Drags a block from the drawer to a connector of the last block of a type, using the real mouse
 * @param target block type and connector, e.g. `function:inner`
 */
export async function dragBlock(
  page: Page,
  type: string,
  target: `${string}:${"inner" | "after" | "input"}`
) {
  const { from, to } = await page.evaluate(
    ([type, target]) => {
      const editor = document.querySelector("editor-mixed") as any
      const blocks: any[] = [...editor.blockRegistry._blocks.values()]
      const [targetType, on] = target!.split(":")
      const { connectors } = blocks
        .filter(it => !it.block.isInDrawer && it.block.type === targetType)
        .at(-1).block
      const connector =
        on === "after"
          ? connectors.after
          : on === "inner"
            ? connectors.inners[0]
            : connectors.inputExtensions[0]
      const workspace = editor.workspaceRef.value.getScreenCTM()

      const element = editor.shadowRoot.querySelector(`#drawer .block-${type}`)
      const drawer = element.ownerSVGElement.getScreenCTM()
      const before = blocks.find(it => it.block.isInDrawer && it.block.type === type).block
        .connectors.before.globalPosition
      const box = element.querySelector("path").getBoundingClientRect()
      const from = [box.x + box.width * 0.35, type === "expression" ? box.bottom - 17 : box.y + 4]
      const x = connector.globalPosition.x + (from[0]! - drawer.e) / drawer.a - before.x
      const y = connector.globalPosition.y + (from[1]! - drawer.f) / drawer.d - before.y
      return { from, to: [x * workspace.a + workspace.e + 6, y * workspace.d + workspace.f + 5] }
    },
    [type, target]
  )
  await page.mouse.move(from[0]!, from[1]!)
  await page.mouse.down()
  await page.mouse.move(to[0]!, to[1]!, { steps: 12 })
  await page.mouse.up()
}

/** Position and size of every separate stack of blocks in the workspace */
export const stacks = (page: Page) =>
  page.evaluate(() => {
    const editor = document.querySelector("editor-mixed") as any
    const workspace = editor.workspaceRef.value.getScreenCTM()
    return (editor.blockRegistry.root.blocks as any[]).map(({ block, position }) => {
      const areas = block.allConnectedRecursive.map((it: any) => editor.blockRegistry.getRegistered(it))
      return {
        x: position.x as number,
        y: position.y as number,
        right: Math.max(...areas.map((it: any) => it.globalPosition.x + it.size.fullWidth)),
        bottom: Math.max(...areas.map((it: any) => it.globalPosition.y + it.size.fullHeight)),
        screenX: position.x * workspace.a + workspace.e,
      }
    })
  })

export const run = (page: Page) => page.getByRole("button", { name: "Run your code" })
export const celebration = (page: Page) => page.locator(".celebration")

/** Signs in with a made-up Google account, the dialog has to be open. The same email is the same person. */
export async function signIn(page: Page, name: string, email = `${crypto.randomUUID()}@example.com`) {
  const google = "https://accounts.google.com/**"
  await page.route(google, route => {
    const asked = new URL(route.request().url()).searchParams
    const back = new URL(asked.get("redirect_uri")!)
    back.searchParams.set("state", asked.get("state")!)
    back.searchParams.set("code", codeFor({ sub: email, email, name: `${name} Example`, given_name: name }))
    return route.fulfill({ status: 302, headers: { Location: back.href } })
  })
  const returned = page.waitForEvent("load")
  await page.getByRole("button", { name: "Continue with Google" }).click()
  await returned
  await page.unroute(google)
  return email
}
