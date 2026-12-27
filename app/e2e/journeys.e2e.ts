import type { Page } from "@playwright/test"
import {
  celebration,
  dragBlock,
  expect,
  kotlin,
  lesson,
  lessons,
  loadSolution,
  openLesson,
  run,
  stacks,
  test,
} from "./fixtures"

const hello = "first-steps/hello-world"

test("the program on the landing page runs", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "Run", exact: true }).click()
  await expect(page.getByText("Hi, I'm Boozle!", { exact: true })).toBeVisible()
  await page.getByRole("link", { name: "Start learning" }).click()
  await expect(page).toHaveURL(/\/learn/)
})

test("a missing block is explained, and doesn't finish the lesson", async ({ page }) => {
  await openLesson(page, hello)
  await run(page).click()
  await expect(page.getByText(/Nothing was printed yet/)).toBeVisible()
  await expect(celebration(page)).toBeHidden()
})

test("finishing a lesson is remembered and leads to the next one", async ({ page }) => {
  await openLesson(page, hello)
  await loadSolution(page, hello)
  await run(page).click()
  await expect(celebration(page)).toBeVisible()
  await page.goto("/learn")
  const card = page.locator(`[data-lesson="${hello}"]`)
  await expect(card.locator(".check")).toBeVisible()
  await expect(page.locator("#continue")).toContainText("Continue where you left off")
})

test("the header shows which lessons are really done", async ({ page }) => {
  await openLesson(page, "first-steps/order-of-steps")
  const lessons = page.getByRole("navigation").getByRole("link")
  await expect(lessons).toHaveCount(4)
  await expect(page.getByRole("link", { name: /, done$/ })).toHaveCount(0)
  await loadSolution(page, "first-steps/order-of-steps")
  await run(page).click()
  await expect(page.getByRole("link", { name: /, done$/ })).toHaveCount(1)
  await lessons.first().click()
  await expect(page).toHaveURL(/what-happened/)
})

test("ready-made blocks never cover each other", async ({ page }) => {
  for (const { id, data } of lessons) {
    if (!(data.editor.initialBlocks?.length > 1)) continue
    await openLesson(page, id)
    await page.waitForTimeout(150)
    const all = await stacks(page)
    all.forEach((a, index) =>
      all.slice(index + 1).forEach(b => {
        const isApart = a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y
        expect(isApart, `blocks of ${id}`).toBe(true)
      })
    )
  }
})

test("blocks in the drawer stand between the studs", async ({ page }) => {
  await openLesson(page, "decisions/if")
  const positions = await page.evaluate(() => {
    const { blockRegistry } = document.querySelector("editor-mixed") as any
    return blockRegistry.drawer.blocks.map(({ block }: any) => {
      const { x, y } = blockRegistry.getRegistered(block).globalPosition
      return { x, y }
    })
  })
  expect(positions.length).toBeGreaterThan(2)
  // the base is 4 pixels below the top of a block, the studs repeat every 16
  for (const { x, y } of positions) expect([(x + 4) % 16, (y + 4) % 16]).toEqual([0, 0])
})

test("a field grows with its block while typing", async ({ page }) => {
  await openLesson(page, hello)
  await loadSolution(page, hello)
  await page.waitForTimeout(400) // the blocks are arranged first
  const field = page.locator(".donotdrag").filter({ has: page.locator("input") }).last()
  const before = (await field.boundingBox())!
  await page.mouse.click(before.x + 20, before.y + before.height / 2)
  const typedInto = page.locator("input:focus")
  await expect(typedInto).toHaveValue("Hello World")
  await page.keyboard.press("End")
  await page.keyboard.type(" and all the little frogs")
  await expect(typedInto).toHaveValue(/little frogs/)
  await expect
    .poll(async () => {
      const [shown, below] = [(await typedInto.boundingBox())!, (await field.boundingBox())!]
      return below.width > before.width && Math.abs(shown.width - below.width) < 2
    })
    .toBe(true)
})

test("long programs aren't stopped on slow computers", async ({ page }) => {
  test.setTimeout(90_000)
  await openLesson(page, "loops/frog-choir")
  await loadSolution(page, "loops/frog-choir")
  await page.getByRole("button", { name: /^Fast speed/ }).click()
  const devtools = await page.context().newCDPSession(page)
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: 8 })
  await run(page).click()
  await expect(celebration(page)).toBeVisible({ timeout: 60_000 })
})

test("only the section with the next lesson is open", async ({ page }) => {
  await openLesson(page, hello)
  await loadSolution(page, hello)
  await run(page).click()
  await expect(celebration(page)).toBeVisible()
  await page.goto("/learn")
  await expect(page.locator("details[open]")).toHaveCount(1)
  await expect(page.locator("details[open]")).toContainText("First steps")
})

/** Builds the program like a person does */
async function buildHelloWorld(page: Page) {
  await dragBlock(page, "expression", "function:inner")
  await expect.poll(() => kotlin(page)).toContain("println(")
  await dragBlock(page, "value", "expression:input")
  await expect.poll(() => kotlin(page)).toContain('println("')
  await page.locator("editor-mixed .block-value:not(#drawer *) input").last().click({ force: true }) // the editor handles taps itself, in a layer above
  await page.waitForTimeout(100) // the field is focused with the next frame
  await page.keyboard.type("Hello World")
  await expect.poll(() => kotlin(page)).toContain('println("Hello World")')
}

test("a program can be built by dragging and typing", async ({ page }) => {
  await openLesson(page, hello)
  await buildHelloWorld(page)
  await page.keyboard.press("ControlOrMeta+Enter")
  await expect(celebration(page)).toBeVisible()
})

test("names stay the same when a changed lesson is opened again", async ({ page }) => {
  const id = "introduction/whats-this"
  const names = () =>
    page.locator("editor-mixed").evaluate((e: any) => JSON.stringify(e.serialize()).match(/"name":"[^"]*"/g))
  await openLesson(page, id)
  const original = await names()
  expect(original).toContain('"name":"main"')
  await page.waitForTimeout(400) // the blocks are arranged first

  const main = (await page.locator("editor-mixed").getByText("main", { exact: true }).boundingBox())!
  const [x, y] = [main.x + main.width + 60, main.y + main.height / 2]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 30, y + 30, { steps: 5 })
  await page.mouse.up()
  await expect
    .poll(() => page.evaluate(id => localStorage.getItem(`editor-blocks-${id}`), id))
    .not.toBeNull()

  for (let i = 0; i < 2; i++) {
    await openLesson(page, id)
    await page.waitForTimeout(300)
    expect(await names()).toEqual(original)
  }
})

test("blocks are still there after a reload, and can be reset", async ({ page }) => {
  await openLesson(page, hello)
  const initial = await kotlin(page)
  await buildHelloWorld(page)
  await page.waitForTimeout(300) // saving is delayed a little
  await page.reload()
  await expect.poll(() => kotlin(page).catch(() => "")).toContain("Hello World")
  await page.getByRole("button", { name: "Start over" }).click()
  await expect.poll(() => kotlin(page)).toBe(initial)
  await page.getByRole("button", { name: "Undo" }).click()
  await expect.poll(() => kotlin(page)).toContain("Hello World")
})

test("hints appear one by one", async ({ page }) => {
  await openLesson(page, hello)
  const { hints } = lesson(hello).data
  await expect(page.getByText(hints[0])).toBeHidden()
  await page.getByRole("button", { name: /hint/i }).click()
  await expect(page.getByText(hints[0])).toBeVisible()
  await expect(page.getByText(hints[1])).toBeHidden()
})

test("the quiz can be solved after a wrong answer", async ({ page }) => {
  const id = "variables/types-quiz"
  await page.goto(`/learn/${id}`)
  const { questions } = lesson(id).data.editor
  for (const [index, question] of questions.entries()) {
    await expect(
      page.getByRole("heading", { name: question.question ?? question.text })
    ).toBeVisible()
    const answers = page.locator("main li button")
    const right = question.options.findIndex((it: any) => it.correct)
    const wrong = question.options.findIndex((it: any) => !it.correct)
    if (index === 0) {
      await expect(async () => {
        await answers.nth(wrong).click() // might not be interactive yet
        await expect(page.getByText("Not quite.")).toBeVisible({ timeout: 500 })
      }).toPass()
    }
    await answers.nth(right).click()
    await page.getByRole("button", { name: /Next question|Finish/ }).click()
  }
  await expect(celebration(page)).toBeVisible()
})

test("the postcard can be flipped by keyboard", async ({ page }) => {
  await page.goto("/learn/final/done")
  const turn = page.getByRole("button", { name: "Turn the postcard over" })
  await expect(async () => {
    await turn.press("Enter", { timeout: 500 }) // might not be interactive yet
    await expect(turn).toBeHidden({ timeout: 500 })
  }).toPass()
  await expect(page.getByText("Boozle out!").first()).toBeVisible()
})

test("unknown pages are friendly", async ({ page }) => {
  const response = await page.goto("/nope")
  expect(response?.status()).toBe(404)
  await page.getByRole("link", { name: "Go to the lessons" }).click()
  await expect(page).toHaveURL(/\/learn/)
})

test("lessons work without the server", async ({ page }) => {
  await page.route(
    url => url.port === "3331",
    route => route.abort()
  )
  await openLesson(page, hello)
  await loadSolution(page, hello)
  await run(page).click()
  await expect(celebration(page)).toBeVisible()
  await page.goto("/learn")
  await expect(page.locator(`[data-lesson="${hello}"] .check`)).toBeVisible()
})
