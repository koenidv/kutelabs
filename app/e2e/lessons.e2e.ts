import { celebration, expect, lessons, loadSolution, openLesson, run, test } from "./fixtures"

test.describe("every lesson can be finished", () => {
  for (const { id, data } of lessons) {
    if (data.editor.type !== "mixed") continue

    test(id, async ({ page }) => {
      // Kotlin has to be transpiled by the API, set E2E_API=1 if it's running
      test.skip(data.environment.language !== "js" && !process.env["E2E_API"], "needs the API")
      await openLesson(page, id)
      await loadSolution(page, id)
      await page.getByRole("button", { name: /^Fast speed/ }).click()
      await run(page).click()
      await expect(celebration(page)).toBeVisible({ timeout: 40_000 })
    })
  }
})

test.describe("every lesson opens", () => {
  for (const { id, data } of lessons) {
    test(id, async ({ page }) => {
      const response = await page.goto(`/learn/${id}`)
      expect(response?.status()).toBe(200)
      await expect(page).toHaveTitle(
        new RegExp(data.story.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      )
      const broken = await page.locator("img").evaluateAll(all =>
        Promise.all(
          all.map(async it => {
            const img = it as HTMLImageElement
            img.loading = "eager"
            await img.decode().catch(() => {})
            return img.naturalWidth ? null : img.src
          })
        )
      )
      expect(broken.filter(Boolean)).toEqual([])
    })
  }
})
