import type { Page } from "@playwright/test"
import {
  celebration,
  expect,
  lesson,
  loadSolution,
  openLesson,
  run,
  signIn,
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
  const email = await signIn(page, "Kit")
  await expect(page.getByRole("button", { name: "Kit" })).toBeVisible()
  await expect(check(page, hello)).toBeVisible()

  // the same person on another device
  const other = await (await browser.newContext()).newPage()
  await other.goto("/learn")
  await expect(check(other, hello)).toBeHidden()
  await openAccount(other, /^Sign in/)
  await signIn(other, "Kit", email)
  await expect(check(other, hello)).toBeVisible()
  await other.context().close()
})

test("Boozle uses the name from the first lesson", async ({ page, browser }) => {
  const first = "introduction/whats-this"
  await openLesson(page, first)
  await loadSolution(page, first) // Flo
  await run(page).click()
  await expect(celebration(page)).toContainText(", Flo!")
  await page.goto("/learn")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Flo")

  await openAccount(page, /^Sign in/)
  const email = await signIn(page, "Florian")
  await expect(page.getByRole("button", { name: "Flo", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Flo!")
  await page.waitForLoadState("networkidle")

  const other = await (await browser.newContext()).newPage()
  await other.goto("/learn")
  await openAccount(other, /^Sign in/)
  await signIn(other, "Florian", email)
  await expect(other.getByRole("button", { name: "Flo", exact: true })).toBeVisible()
  await expect(other.getByRole("heading", { level: 1 })).toContainText("Flo!")
  await other.context().close()
})

test("the next person on a device starts fresh", async ({ page }) => {
  await finish(page, hello)
  await page.goto("/learn")
  await openAccount(page, /^Sign in/)
  await signIn(page, "Ada")
  await openAccount(page, /^Ada$/)
  await page.getByRole("button", { name: "Sign out" }).click()
  await expect(page.getByRole("button", { name: /^Sign in/ })).toBeVisible()
  await expect(check(page, hello)).toBeHidden()

  await openAccount(page, /^Sign in/)
  await signIn(page, "Bob")
  await expect(page.getByRole("button", { name: "Bob" })).toBeVisible()
  await expect(check(page, hello)).toBeHidden()
})

test("an account can be deleted", async ({ page }) => {
  await page.goto("/learn")
  await openAccount(page, /^Sign in/)
  await signIn(page, "Pip")
  await openAccount(page, /^Pip$/)
  await page.getByRole("button", { name: "Delete account" }).click()
  await page.getByRole("button", { name: "Delete my account" }).click()
  await expect(page.getByRole("button", { name: /^Sign in/ })).toBeVisible()
})

test("coming back from Google without signing in explains what happened", async ({ page }) => {
  await page.goto("/learn")
  await openAccount(page, /^Sign in/)
  await page.route("https://accounts.google.com/**", route => {
    const asked = new URL(route.request().url()).searchParams
    const back = `${asked.get("redirect_uri")}?error=access_denied&state=${asked.get("state")}`
    return route.fulfill({ status: 302, headers: { Location: back } })
  })
  await page.getByRole("button", { name: "Continue with Google" }).click()
  await expect(page.getByRole("alert")).toContainText("weren't signed in")
  await expect(page).toHaveURL(/\/learn\/?$/)
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeEnabled()
})

test("real Kotlin needs an account, then it can be typed", async ({ page }) => {
  const id = "pure-code/println"
  await page.goto(`/learn/${id}`)
  await expect(page.getByRole("dialog")).toContainText("free account")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeVisible()
  await signIn(page, "Kit")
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
