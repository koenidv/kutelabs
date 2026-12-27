/**
 * The pen. Everything is authored on a 1000×1000 sheet (the size the original
 * Boozle artwork was traced at) and written out at 400×400.
 *
 * The original outline is a stamped brush: a thick line with a bumpy edge. We
 * get that by drawing each path as a solid stroke and stamping round dots along
 * it with an irregular dash pattern. It stays one short path, so files are small.
 *
 * Points are written as "x,y x,y ..."; a trailing "!" makes a point a hard corner.
 */
const OUT = 0.4

export const C = {
  ink: "#000",
  face: "#B4F8A0",
  hoodie: "#72D195",
  shade: "#52AC74",
  horn: "#F3FFE6",
  yellow: "#FFC524",
  purple: "#7A37FF",
  pink: "#E0557B",
  lilac: "#C9AEFF",
  cream: "#FFFBEC",
  blue: "#7CC8FF",
}

export const W = 19.5

function rng(seed) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function parse(p) {
  if (Array.isArray(p)) return p
  return p
    .trim()
    .split(/\s+/)
    .map(t => {
      const corner = t.endsWith("!")
      const [x, y] = t.replace("!", "").split(",").map(Number)
      if (Number.isNaN(x) || Number.isNaN(y)) throw new Error(`bad point "${t}"`)
      return corner ? [x, y, 1] : [x, y]
    })
}

const n = v => {
  const s = (Math.round(v * 10) / 10).toString().replace(/^(-?)0\./, "$1.")
  return s === "-0" ? "0" : s
}
const join = nums => nums.map(n).reduce((a, b) => a + (a && !b.startsWith("-") ? " " : "") + b, "")

export class Drawing {
  constructor(name) {
    this.name = name
    this.rand = rng(name)
    this.stack = []
    this.defs = []
    this.body = []
    this.ids = 0
    this.weight = 1 // thinner pen for small figures
  }

  /** Move, scale, rotate (degrees, around ox/oy) or mirror everything drawn in fn. */
  at(t, fn) {
    this.stack.push({ x: 0, y: 0, s: 1, r: 0, ox: 500, oy: 500, flip: false, ...t })
    fn()
    this.stack.pop()
    return this
  }

  map([x, y, c]) {
    for (let i = this.stack.length - 1; i >= 0; i--) {
      const t = this.stack[i]
      let dx = (x - t.ox) * t.s * (t.flip ? -1 : 1)
      let dy = (y - t.oy) * t.s
      const a = (t.r * Math.PI) / 180
      x = t.ox + t.x + dx * Math.cos(a) - dy * Math.sin(a)
      y = t.oy + t.y + dx * Math.sin(a) + dy * Math.cos(a)
    }
    return [x, y, c]
  }
  get scale() {
    return this.stack.reduce((a, t) => a * t.s, 1)
  }

  /** Smooth curve through the points, as path data in output units. */
  d(input, closed, wobble = 1.6) {
    let pts = parse(input).map(p => this.map(p))
    // Long straight edges get extra points, so rulers never show
    const dense = []
    const last = closed ? pts.length : pts.length - 1
    pts.forEach((p, i) => {
      dense.push(p)
      const q = pts[(i + 1) % pts.length]
      if (i >= last || !p[2] || !q[2]) return
      const len = Math.hypot(q[0] - p[0], q[1] - p[1])
      const parts = Math.floor(len / 75)
      for (let k = 1; k < parts; k++) {
        const f = k / parts
        dense.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f])
      }
    })
    const j = () => (this.rand() - 0.5) * 2 * wobble
    pts = dense.map(([x, y, c]) => [(x + j()) * OUT, (y + j()) * OUT, c])
    const N = pts.length
    const get = i => (closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))])
    const r1 = v => Math.round(v * 10) / 10
    let cx = r1(pts[0][0]),
      cy = r1(pts[0][1])
    let out = `M${join([cx, cy])}`
    for (let i = 0; i < (closed ? N : N - 1); i++) {
      const p0 = get(i - 1),
        p1 = get(i),
        p2 = get(i + 1),
        p3 = get(i + 2)
      const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
      const tan = (a, b, c) => {
        // centripetal-ish tangent, limited so uneven spacing never overshoots
        const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1
        return [((c[0] - a[0]) / l) * len * 0.34, ((c[1] - a[1]) / l) * len * 0.34]
      }
      const t1 = p1[2] || (!closed && i === 0) ? [(p2[0] - p1[0]) / 3, (p2[1] - p1[1]) / 3] : tan(p0, p1, p2)
      const t2 = p2[2] || (!closed && i === N - 2) ? [(p2[0] - p1[0]) / 3, (p2[1] - p1[1]) / 3] : tan(p1, p2, p3)
      const ex = r1(p2[0]),
        ey = r1(p2[1])
      out += `c${join([p1[0] + t1[0] - cx, p1[1] + t1[1] - cy, p2[0] - t2[0] - cx, p2[1] - t2[1] - cy, ex - cx, ey - cy])}`
      cx = ex
      cy = ey
    }
    return out + (closed ? "z" : "")
  }

  /** Fill without an outline. */
  fill(pts, color) {
    this.body.push(`<path fill="${color}" d="${this.d(pts, true, 0.5)}"/>`)
    return this
  }

  /** The bumpy brush line. */
  ink(d, w = W, color = C.ink, fill = "none") {
    const id = `bz-${this.name}-${++this.ids}`
    const o = w * OUT * this.weight
    const step = Math.min(o, 8) // wide strokes keep the same fine bumps
    const gap = () => n(step * (0.62 + this.rand() * 0.42))
    const dash = Array.from({ length: 5 }, () => `0 ${gap()}`).join(" ")
    const big = Array.from({ length: 3 }, () => `0 ${n(step * (1.7 + this.rand() * 2.4))}`).join(" ")
    this.defs.push(`<path id="${id}" d="${d}"/>`)
    const u = `<use href="#${id}"`
    this.body.push(
      `<g fill="none" stroke="${color}">` +
        `${u}${fill === "none" ? "" : ` fill="${fill}"`} stroke-width="${n(o - 0.8)}"/>` +
        `${u} stroke-width="${n(o + 0.25)}" stroke-dasharray="${dash}"/>` +
        `${u} stroke-width="${n(o + 0.8)}" stroke-dasharray="${big}"/></g>`
    )
    return this
  }

  line(pts, w = W, color = C.ink) {
    return this.ink(this.d(pts, false), w, color)
  }
  shape(pts, fill, w = W, color = C.ink) {
    return this.ink(this.d(pts, true), w, color, fill)
  }
  /** Fill one region but only ink part of its edge (joins without a seam). */
  open(fillPts, linePts, fill, w = W) {
    return this.fill(fillPts, fill).line(linePts, w)
  }
  ellipse(cx, cy, rx, ry, fill, w = W, color = C.ink) {
    return this.shape(ring(cx, cy, rx, ry), fill, w, color)
  }
  /** A coloured line with the black outline around it: letters, handles, straps. */
  tube(pts, color, inner = 26, edge = W) {
    const path = this.d(pts, false)
    return this.ink(path, inner + edge * 2, C.ink).ink(path, inner, color)
  }
  dot(x, y, w, color = C.ink) {
    return this.line([[x, y], [x + 0.6, y + 0.6]], w, color)
  }
  /** Clean white glint; always top-left of the eye, whatever the mirroring. */
  glint(cx, cy, pts, w) {
    const [mx, my] = this.map([cx, cy])
    const s = this.scale
    const saved = this.stack
    this.stack = []
    const d = this.d(pts.map(([x, y]) => [mx + x * s, my + y * s]), false, 0.4)
    this.stack = saved
    this.body.push(`<path fill="none" stroke="#FFFFF2" stroke-width="${n(w * s * OUT)}" d="${d}"/>`)
  }

  svg() {
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" stroke-linecap="round" stroke-linejoin="round">` +
      `<defs>${this.defs.join("")}</defs>${this.body.join("")}</svg>\n`
    )
  }
}

export function ring(cx, cy, rx, ry = rx, count = 10, from = 0) {
  return Array.from({ length: count }, (_, i) => {
    const a = ((from + (i * 360) / count) * Math.PI) / 180
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
}
export function arc(cx, cy, rx, ry, a0, a1, count = 8) {
  return Array.from({ length: count }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / (count - 1)) * Math.PI) / 180
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
}
/** Rectangle with softened corners, in the slightly crooked way of the padlock. */
export function box(x, y, w, h, r = 22) {
  return parse(
    `${x + r},${y}! ${x + w - r},${y}! ${x + w - r * 0.25},${y + r * 0.25} ${x + w},${y + r}! ${x + w},${y + h - r}! ${x + w - r * 0.25},${y + h - r * 0.25} ` +
      `${x + w - r},${y + h}! ${x + r},${y + h}! ${x + r * 0.25},${y + h - r * 0.25} ${x},${y + h - r}! ${x},${y + r}! ${x + r * 0.25},${y + r * 0.25}`
  )
}
