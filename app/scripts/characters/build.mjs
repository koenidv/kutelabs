/** node scripts/characters/build.mjs [name ...]: writes src/assets/characters/*.svg */
import { mkdirSync, writeFileSync } from "node:fs"
import { Drawing } from "./brush.mjs"
import { drawings } from "./drawings.mjs"

const out = new URL("../../src/assets/characters/", import.meta.url)
mkdirSync(out, { recursive: true })
const only = process.argv.slice(2)
for (const [name, draw] of Object.entries(drawings)) {
  if (only.length && !only.includes(name)) continue
  const d = new Drawing(name)
  draw(d)
  const svg = d.svg()
  writeFileSync(new URL(`${name}.svg`, out), svg)
  console.log(name.padEnd(12), `${(svg.length / 1024).toFixed(1)} KB`)
}
