import { Hono } from "hono"
import { requireUser } from "../../auth"
import { listCompleted, markCompleted } from "../../db/userRepo"
import { parseChallengeIds } from "../../validation/userInput"

const app = new Hono<{ Variables: { userId: string } }>().use((c, next) => requireUser(c, next))

/**
 * Adds completed lessons to the account and returns all of them, so a device can catch up in both directions.
 * This does NOT verify if a lesson exists or was actually completed, users are free to cheat their own motivation.
 */
app.post("/progress", async c => {
  const body = await c.req.json().catch(() => null)
  const completed = parseChallengeIds(body?.completed)
  if (completed === null) return c.json({ error: "No valid lesson ids provided" }, 400)

  await markCompleted(c.get("userId"), completed)
  return c.json({ completed: await listCompleted(c.get("userId")) })
})

export default app
