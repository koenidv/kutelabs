import { celebration, expect, loadSolution, openLesson, run, test } from "./fixtures"

const hello = "first-steps/hello-world"

test("a lesson can be finished on a phone", async ({ page }) => {
  await openLesson(page, hello)
  await page.getByRole("tab", { name: "Build" }).tap()
  await loadSolution(page, hello)
  await run(page).tap()
  await expect(celebration(page)).toBeVisible()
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
