/** Serves the production build for the browser tests, like the static hosting does */
const dist = new URL("../dist", import.meta.url).pathname
const port = Number(process.env["E2E_PORT"] ?? 4331)

Bun.serve({
  port,
  async fetch(request) {
    const path = decodeURIComponent(new URL(request.url).pathname)
    if (path.includes("..")) return new Response(null, { status: 400 })
    for (const candidate of [path, `${path.replace(/\/$/, "")}/index.html`]) {
      const file = Bun.file(dist + candidate)
      if (!candidate.endsWith("/") && (await file.exists())) return new Response(file)
    }
    return new Response(Bun.file(`${dist}/404.html`), { status: 404 })
  },
})
console.info(`Serving the build on http://localhost:${port}`)
