import { Hono } from "hono"
import { deleteUser, ensureUser } from "../../db/userRepo"
import { env } from "../../env"
import { verifySvixSignature } from "../../webhook/svixVerify"

const app = new Hono()

app.post("/clerk", async c => {
  const secret = env.CLERK_WEBHOOK_SECRET
  if (!secret) {
    // fail closed, an unauthenticated webhook could delete any user
    console.error("CLERK_WEBHOOK_SECRET is not set, rejecting webhook request")
    c.status(503)
    return c.json({ error: "Webhook is not configured" })
  }

  // the signature covers the exact bytes, so verify before parsing
  const rawBody = await c.req.text()
  const verified = verifySvixSignature(
    secret,
    {
      id: c.req.header("svix-id"),
      timestamp: c.req.header("svix-timestamp"),
      signature: c.req.header("svix-signature"),
    },
    rawBody
  )
  if (!verified) {
    c.status(401)
    return c.json({ error: "Invalid signature" })
  }

  let data: any
  try {
    data = JSON.parse(rawBody)
  } catch {
    data = null
  }
  if (!data || data.object !== "event") {
    c.status(400)
    return c.json({ error: "Invalid webhook event" })
  }

  const clerkId = data.data?.id
  if (data.type === "user.created" || data.type === "user.deleted") {
    if (typeof clerkId !== "string" || !clerkId) {
      c.status(400)
      return c.json({ error: "Invalid clerk id" })
    }
    // a failing db call returns 500, so that clerk retries the delivery
    if (data.type === "user.created") await ensureUser(clerkId)
    else await deleteUser(clerkId)
  }

  return c.text("ok")
})

export default app
