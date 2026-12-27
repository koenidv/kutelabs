import { celebration, expect, loadSolution, openLesson, run, stacks, test } from "./fixtures"

const hello = "first-steps/hello-world"

test("a lesson can be finished on a phone", async ({ page }) => {
  await openLesson(page, hello)
  await page.getByRole("button", { name: "Build" }).tap()
  await loadSolution(page, hello)
  await run(page).tap()
  await expect(celebration(page)).toBeVisible()
})

test("a failed run explains itself next to the blocks", async ({ page }) => {
  await openLesson(page, hello)
  await run(page).tap()
  await expect(page.locator(".messagebox")).toContainText("Nothing was printed yet")
  await expect(page.getByRole("button", { name: /Something isn't right yet/ })).toBeVisible()
})

test("ready-made blocks are below each other, and on the screen", async ({ page }) => {
  await openLesson(page, "decisions/else-if")
  await page.getByRole("button", { name: "Build" }).tap()
  await page.waitForTimeout(400)
  const [main, ...questions] = await stacks(page)
  expect(questions).toHaveLength(2)
  for (const it of questions) {
    expect(it.x).toBe(main!.x)
    expect(it.screenX).toBeLessThan(page.viewportSize()!.width / 2)
  }
})

for (const path of [
  "/",
  "/learn",
  `/learn/${hello}`,
  "/learn/variables/types-quiz",
  "/learn/final/done",
  "/nope",
]) {
  test(`${path} doesn't scroll sideways`, async ({ page }) => {
    await page.goto(path)
    const { content, screen } = await page.evaluate(() => ({
      content: document.documentElement.scrollWidth,
      screen: window.innerWidth,
    }))
    expect(content).toBeLessThanOrEqual(screen)
  })
}
