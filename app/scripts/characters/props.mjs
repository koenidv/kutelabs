/** Small shared props: blocks, letters, stars. */
import { C, W, parse, ring } from "./brush.mjs"

/** Letters and symbols as pen strokes in a 60×100 cell. */
const GLYPHS = {
  1: ["10,24 34,4! 34,100"],
  2: ["6,26 16,6 36,2 54,16 50,42 28,70 6,98! 56,98"],
  3: ["8,12 30,2 52,16 46,40 26,48! 50,58 54,82 32,100 6,90"],
  7: ["4,4! 56,4! 34,48 22,100"],
  "?": ["6,26 14,6 34,0 54,14 52,36 34,52 30,72", "30,100 31,100"],
  "!": ["30,0 30,66", "30,98 31,98"],
  H: ["6,2 6,100", "54,0 54,98", "6,50 54,48"],
  i: ["30,40 30,98", "30,8 31,8"],
  s: ["50,48 32,38 12,46 16,62 42,72 48,88 28,100 6,92"],
  c: ["52,52 34,38 12,48 6,70 16,94 36,100 54,88"],
  o: ["30,38 10,48 6,72 18,96 38,98 54,82 52,54 30,38"],
  r: ["10,40 12,99", "12,62 28,42 50,44"],
  e: ["8,70! 52,66! 46,44 28,38 10,50 6,74 18,96 38,100 54,88"],
  z: ["6,42! 52,40! 8,98! 56,96!"],
  "{": ["46,0 28,8 28,36 10,50! 28,62 28,92 46,100"],
  "}": ["14,0 32,8 32,36 50,50! 32,62 32,92 14,100"],
  "<": ["50,14 8,50! 50,88"],
  ">": ["10,14 52,50! 10,88"],
  "/": ["48,2 12,98"],
  ";": ["30,40 31,40", "32,78 30,92 20,104"],
}

/** Write text; h is the height of a capital. fill gives outlined, coloured letters. */
export function write(d, text, x, y, h, { w = W, fill, inner = 24, gap = 0.26, r = 0 } = {}) {
  const k = h / 100
  d.at({ x, y, ox: 0, oy: 0, r }, () => {
    let cx = 0
    for (const ch of text) {
      const narrow = "i!;".includes(ch)
      const strokes = GLYPHS[ch].map(g => parse(g).map(([a, b, c]) => [cx + (a - (narrow ? 18 : 0)) * k, b * k, c]))
      if (fill) {
        strokes.forEach(p => d.line(p, inner + W * 2))
        strokes.forEach(p => d.line(p, inner, fill))
      } else strokes.forEach(p => d.line(p, w))
      cx += ((narrow ? 26 : 60) + gap * 100) * k
    }
  })
}

/** Coding block with the notch on top and the tab below. */
export function block(d, x, y, w, h, color, { notch = true, tab = true, bar } = {}) {
  const r = 16
  const top = notch ? `${x + 50},${y}! ${x + 60},${y + 20}! ${x + 104},${y + 20}! ${x + 114},${y}! ` : ""
  const bot = tab ? `${x + 114},${y + h}! ${x + 104},${y + h + 20}! ${x + 60},${y + h + 20}! ${x + 50},${y + h}! ` : ""
  d.shape(
    `${x + r},${y}! ${top}${x + w - r},${y}! ${x + w},${y + r}! ${x + w},${y + h - r}! ${x + w - r},${y + h}! ${bot}${x + r},${y + h}! ${x},${y + h - r}! ${x},${y + r}!`,
    color
  )
  if (bar) d.line([[x + 48, y + h * 0.6], [x + w * bar, y + h * 0.6 - 2]], 22, C.cream)
}

export function star(d, x, y, R, color, r = 0) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = ((r - 90 + i * 36) * Math.PI) / 180
    const q = i % 2 ? R * 0.52 : R
    return [x + q * Math.cos(a), y + q * Math.sin(a), 1]
  })
  d.shape(pts, color)
}

export function heart(d, x, y, s, color, w = W) {
  d.shape(
    parse("0,-22! 18,-44 44,-36 46,-8 24,22 0,46! -24,22 -46,-8 -44,-36 -18,-44").map(([a, b, c]) => [x + a * s, y + b * s, c]),
    color,
    w
  )
}

export function octagon(cx, cy, R) {
  return ring(cx, cy, R, R, 8, 22.5).map(([x, y]) => [x, y, 1])
}
