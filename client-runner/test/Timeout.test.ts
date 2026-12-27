import { expect, test } from "bun:test"
import { Timeout } from "../src/Timeout"

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

test("elapses after the given time", async () => {
  let elapsed = false
  new Timeout().start(20).then(() => (elapsed = true))
  await sleep(5)
  expect(elapsed).toBe(false)
  await sleep(40)
  expect(elapsed).toBe(true)
})

test("the original promise still resolves after pausing and resuming", async () => {
  const timeout = new Timeout()
  let elapsed = false
  timeout.start(30).then(() => (elapsed = true))
  timeout.pause()
  await sleep(60)
  expect(elapsed).toBe(false)
  timeout.resume()
  await sleep(60)
  expect(elapsed).toBe(true)
})

test("never elapses after a reset, even when resumed", async () => {
  const timeout = new Timeout()
  let elapsed = false
  timeout.start(10).then(() => (elapsed = true))
  timeout.pause()
  timeout.reset()
  timeout.resume()
  await sleep(30)
  expect(elapsed).toBe(false)
})
