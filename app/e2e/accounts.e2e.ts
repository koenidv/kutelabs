import type { Page } from "@playwright/test"
import {
  celebration,
  expect,
  lesson,
  loadSolution,
  openLesson,
  run,
  signUp,
  test,
} from "./fixtures"

const hello = "first-steps/hello-world"
const check = (page: Page, id: string) => page.locator(`[data-lesson="${id}"] .check`)
const openAccount = (page: Page, name: RegExp) => page.getByRole("button", { name }).first().click()

async function finish(page: Page, id: string) {
  await openLesson(page, id)
  await loadSolution(page, id)
  await run(page).click()
  await expect(celebration(page)).toBeVisible()
}

test("guests don't get cookies, and take their progress into a new account", async ({
  page,
  browser,
}) => {
  await finish(page, hello)
  expect(await page.context().cookies()).toEqual([])

  await page.goto("/learn")
  await openAccount(page, /^Sign in/)
  const { email, password } = await signUp(page, "Kit")
  await expect(page.getByRole("button", { name: "Kit" })).toBeVisible()
  await expect(check(page, hello)).toBeVisible()

  // the same person on another device
  const other = await (await browser.newContext()).newPage()
  await other.goto("/learn")
  await expect(check(other, hello)).toBeHidden()
  await openAccount(other, /^Sign in/)
  await other.getByRole("button", { name: "I have an account" }).click()
  await other.getByLabel("Email").fill(email)
  await other.getByLabel("Password").fill("not my password")
  await other.locator("form").getByRole("button", { name: "Sign in" }).click()
  await expect(other.getByRole("alert")).toContainText("don't match")
  await other.getByLabel("Password").fill(password)
  await other.locator("form").getByRole("button", { name: "Sign in" }).click()
  await expect(check(other, hello)).toBeVisible()
  await other.context().close()
})

test("the next person on a device starts fresh", async ({ page }) => {
  await finish(page, hello)
  await page.goto("/learn")
  await openAccount(page, /^Sign in/)
  await signUp(page, "Ada")
  await openAccount(page, /^Ada$/)
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page.getByRole("button", { name: /^Sign in/ })).toBeVisible()
  await expect(check(page, hello)).toBeHidden()

  await openAccount(page, /^Sign in/)
  await signUp(page, "Bob")
  await expect(page.getByRole("button", { name: "Bob" })).toBeVisible()
  await expect(check(page, hello)).toBeHidden()
})

test("an account can be deleted", async ({ page }) => {
  await page.goto("/learn")
  await openAccount(page, /^Sign in/)
  const { password } = await signUp(page, "Pip")
  await openAccount(page, /^Pip$/)
  await page.getByRole("button", { name: "Delete account" }).click()
  await page.getByLabel(/Your password/).fill("wrong password")
  await page.getByRole("button", { name: "Delete my account" }).click()
  await expect(page.getByRole("alert")).toContainText("not your password")
  await page.getByLabel(/Your password/).fill(password)
  await page.getByRole("button", { name: "Delete my account" }).click()
  await expect(page.getByRole("button", { name: /^Sign in/ })).toBeVisible()
})

test("real Kotlin needs an account, then it can be typed", async ({ page }) => {
  const id = "pure-code/println"
  await page.goto(`/learn/${id}`)
  await expect(page.getByRole("dialog")).toContainText("free account")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeVisible()
  await signUp(page, "Kit")
  await expect(page.getByRole("dialog")).toBeHidden()

  const editor = page.locator(".prism-code-editor textarea")
  await expect(editor).toHaveValue(/fun main/)
  await editor.press("ControlOrMeta+a")
  await editor.pressSequentially("// hi")
  await expect(editor).toHaveValue("// hi")
  await page.getByRole("button", { name: /^Start over/ }).click()
  await expect(editor).toHaveValue(/fun main/)

  test.skip(!process.env["E2E_KOTLIN"], "needs the Kotlin Playground")
  await editor.fill(lesson(id).data.solution.code)
  await run(page).click()
  await expect(celebration(page)).toBeVisible({ timeout: 30_000 }) // compiled by another server
})
