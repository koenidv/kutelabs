import { getAuth } from "@hono/clerk-auth"
import { Hono } from "hono"
import {
  getNickname,
  isCompleted,
  listCompleted,
  markCompleted,
  setNickname,
} from "../../db/userRepo"
import { parseChallengeId, parseChallengeIds, parseNickname } from "../../validation/userInput"

const app = new Hono()

/** Body parse errors are the client's fault, so they should not end up as a 500 */
async function readJson(c: { req: { json: () => Promise<unknown> } }): Promise<any> {
  return c.req.json().catch(() => null)
}

/**
 * called to mark a challenge as completed for progress tracking
 * this does NOT verify if the challenge was actually completed, users are free to cheat their own motivation
 * this also does not check if a challenge actually exists
 */
app.post("/challenge/completed", async c => {
  const auth = getAuth(c)
  if (!auth?.userId) {
    c.status(401)
    return c.json({ error: "Unauthorized" })
  }

  const body = await readJson(c)
  const challengeId = parseChallengeId(body?.challengeId)
  if (challengeId === null) {
    c.status(400)
    return c.json({ error: "No valid challenge id provided" })
  }

  await markCompleted(auth.userId, [challengeId])
  return c.json({ completedIds: await listCompleted(auth.userId) })
})

/**
 * Marks a list of challenges as completed for a user
 * Returns the full list of completed challenges
 */
app.post("/challenge/completed/bulk", async c => {
  const auth = getAuth(c)
  if (!auth?.userId) {
    c.status(401)
    return c.json({ error: "Unauthorized" })
  }

  const body = await readJson(c)
  const challengeIds = parseChallengeIds(body?.challengeIds)
  if (challengeIds === null) {
    c.status(400)
    return c.json({ error: "No valid challenge ids provided" })
  }

  await markCompleted(auth.userId, challengeIds)
  return c.json({ completedIds: await listCompleted(auth.userId) })
})

/**
 * Gets a list of all completed challenges for a user
 */
app.get("/challenge/completed", async c => {
  const auth = getAuth(c)
  if (!auth?.userId) {
    c.status(401)
    return c.json({ error: "Unauthorized" })
  }

  return c.json({ completedIds: await listCompleted(auth.userId) })
})

/**
 * Gets if a given challenge is completed for a user
 */
app.get("/challenge/completed/:challengeId{.+}", async c => {
  const auth = getAuth(c)
  if (!auth?.userId) {
    c.status(401)
    return c.json({ error: "Unauthorized" })
  }

  const challengeId = parseChallengeId(c.req.param("challengeId"))
  if (challengeId === null) {
    c.status(400)
    return c.json({ error: "No valid challenge id provided" })
  }

  return c.json({ completed: await isCompleted(auth.userId, challengeId) })
})

/**
 * Set nickname for user
 * Nicknames are independent of the Clerk/SSO name
 */
app.post("/name", async c => {
  const auth = getAuth(c)
  if (!auth?.userId) {
    c.status(401)
    return c.json({ error: "Unauthorized" })
  }

  const body = await readJson(c)
  const name = parseNickname(body?.name)
  if (name === null) {
    c.status(400)
    return c.json({ error: "No valid name provided" })
  }

  await setNickname(auth.userId, name)
  return c.json({ nickname: name })
})

/**
 * Gets a users nickname
 */
app.get("/name", async c => {
  const auth = getAuth(c)
  if (!auth?.userId) {
    c.status(401)
    return c.json({ error: "Unauthorized" })
  }

  return c.json({ nickname: await getNickname(auth.userId) })
})

export default app
