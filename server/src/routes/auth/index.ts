import { Hono } from "hono"
import { auth, authOptions } from "../../auth"

const app = new Hono()

app.get("/options", c => c.json(authOptions))
app.on(["GET", "POST"], "/*", c => auth.handler(c.req.raw))

export default app
