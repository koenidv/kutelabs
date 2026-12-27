/** Boozle's parts, traced from public/images/character_boozle_{lock,kotlin,rainbow}. */
import { C, W, parse, ring } from "./brush.mjs"

// ---------------------------------------------------------------- hands

export const HANDS = {
  // Fist closed around the edge of something, as on the padlock
  grip: "-34,-38 -37,-8 -26,34 0,45 24,40 36,16 28,-12 13,-27! -3,-28! -12,-50",
  // Mitten, fingers up, thumb to the right
  open: "-30,46 -46,8 -52,-32 -40,-54 -24,-44! -18,-68 0,-74 12,-52! 24,-64 38,-50 37,-14 52,-30 69,-20 62,8 42,34 26,48",
  // Finger pointing up
  point: "-34,34 -40,2 -30,-24 -14,-32 -14,-74 4,-92 22,-76 20,-30 38,-16 42,12 28,38 0,46",
}

export function hand(d, { x, y, kind = "grip", r = 0, flip = false, s = 1 }) {
  d.at({ x: x, y: y, ox: 0, oy: 0, r, flip, s }, () => {
    d.shape(HANDS[kind], C.face)
    if (kind === "open") d.line("-24,-44 -21,-22", W * 0.7)
    if (kind === "open") d.line("12,-52 10,-26", W * 0.7)
  })
}

// ---------------------------------------------------------------- arms

/** Smooth samples along a sparse centre line of [x, y, halfWidth]. */
function sample(pts, per = 14) {
  const out = []
  const at = i => pts[Math.max(0, Math.min(pts.length - 1, i))]
  for (let i = 0; i < pts.length - 1; i++)
    for (let k = 0; k < per; k++) {
      const t = k / per
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
      const cr = j => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3)
      out.push([cr(0), cr(1), p1[2] + (p2[2] - p1[2]) * t])
    }
  out.push(at(pts.length - 1))
  return out
}

/** A sleeve along a centre line, first point inside the body. Returns where the wrist ends up. */
function sleeve(d, pts, isLeft) {
  const c = sample(pts)
  const side = sign => {
    const raw = c.map((p, i) => {
      const a = c[Math.max(0, i - 1)],
        b = c[Math.min(c.length - 1, i + 1)]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [p[0] - (sign * (b[1] - a[1]) * p[2]) / l, p[1] + (sign * (b[0] - a[0]) * p[2]) / l]
    })
    // On the inside of a bend the offset folds over itself: drop those points
    const clean = raw.filter(q => c.every(p => Math.hypot(q[0] - p[0], q[1] - p[1]) > p[2] * 0.93))
    const thin = clean.filter((_, i) => i % 5 === 0 && i < clean.length - 3)
    const e = raw[raw.length - 1]
    return [...thin, [e[0], e[1], 1]]
  }
  // The top edge starts under the hood, so shoulder and hood always meet
  const edge = [...side(1), ...side(-1).reverse()]
  if (isLeft) edge.unshift([322, 512])
  else edge.push([672, 502])
  d.open(isLeft ? [[480, 540, 1], ...edge] : [...edge, [520, 540, 1]], edge, C.hoodie)
}

/** Hand sitting in the end of a sleeve, pointing the way the arm does. */
function wrist(spec) {
  const [a, b] = spec.path.slice(-2)
  const l = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  const h = spec.hand ?? {}
  const reach = h.kind === "open" ? 32 : 20
  const r = (Math.atan2(u[1], u[0]) * 180) / Math.PI + 90
  return { x: b[0] + u[0] * reach, y: b[1] + u[1] * reach, r, s: 1.12, ...h }
}

const DOWN = {
  L: {
    edge: "265,497 230,565 212,615 205,700 210,760 230,805 265,832 300,825 345,785",
    fill: "265,497! 230,565 212,615 205,700 210,760 230,805 265,832 300,825 345,785! 390,700! 400,520!",
    side: "310,825 306,905",
    crease: ["317,667 317,697", "297,718 322,700 362,690"],
  },
  R: {
    edge: "728,489 762,511 795,565 815,615 821,675 815,760 795,805 755,828 715,815 665,770",
    fill: "728,489! 762,511 795,565 815,615 821,675 815,760 795,805 755,828 715,815 665,770! 630,700! 600,520!",
    side: "702,812 713,880",
    crease: ["696,646 706,688", "726,701 694,686 660,672"],
  },
}
const SIDE_UP = { L: "300,650 304,740 310,830 306,905", R: "708,650 704,740 703,812 713,880" }

function arm(d, side, spec) {
  if (spec === "none") return
  if (spec === "hold") {
    const a = DOWN[side]
    d.open(a.fill, a.edge, C.hoodie)
    a.crease.forEach(c => d.line(c))
    return
  }
  sleeve(d, spec.path, side === "L")
  spec.crease?.forEach(c => d.line(c))
}

// ---------------------------------------------------------------- head

function eye(d, x, y, rx, ry, mood) {
  if (mood === "happy") return d.line(`${x - rx * 0.85},${y + 14} ${x - rx * 0.5},${y - 22} ${x},${y - 34} ${x + rx * 0.5},${y - 22} ${x + rx * 0.85},${y + 14}`, W * 1.1)
  if (mood === "closed") return d.line(`${x - rx * 0.85},${y - 2} ${x - rx * 0.45},${y + 22} ${x},${y + 30} ${x + rx * 0.45},${y + 22} ${x + rx * 0.85},${y - 2}`, W * 1.1)
  d.ellipse(x, y, rx - 9, ry - 9, C.ink)
  if (mood === "half") {
    // Heavy lid: skin over the top half
    d.fill(`${x - rx - 6},${y - 2}! ${x - rx},${y - ry - 10}! ${x + rx},${y - ry - 10}! ${x + rx + 6},${y - 2}!`, C.face)
    d.line(`${x - rx - 2},${y - 2} ${x},${y - 8} ${x + rx + 2},${y - 2}`)
    return
  }
  const k = rx / 50 - (rx < 40 ? 0.06 : 0)
  d.glint(x, y, [[-34 * k, -9], [-26 * k, -23], [-16 * k, -31], [-5 * k, -33]], rx < 40 ? 11 : 13)
}

const MOUTHS = {
  none: () => {},
  line: d => d.line("456,459 490,464 531,457", W * 0.85),
  smile: d => d.line("448,450 466,470 494,478 522,470 540,449", W * 0.85),
  smirk: d => d.line("462,462 495,466 524,456 536,444", W * 0.85),
  wavy: d => d.line("452,464 468,454 484,464 500,472 516,462 534,456", W * 0.85),
  o: d => d.line("494,463 495,474", 40),
  open: d => {
    d.shape("448,450! 494,456 540,449! 530,484 494,502 460,486", C.ink, W * 0.8)
    d.fill("474,489 494,480 514,488 494,497", C.pink)
  },
}

function face(d, { eyes = "open", mouth = "line", dx = 0, dy = 0, brows } = {}) {
  d.at({ x: dx, y: dy, ox: 0, oy: 0 }, () => {
    // Turning the head makes the far eye a little narrower
    eye(d, 419, 330, 51 - Math.max(0, -dx) * 0.15, 53, eyes)
    eye(d, 561, 331, 48 - Math.max(0, dx) * 0.15, 52, eyes)
    d.line("480,411 488,418 500,418 507,410", W * 0.68)
    MOUTHS[mouth](d)
    if (brows === "worried") d.line("384,262 410,250", W * 0.7).line("572,250 600,264", W * 0.7)
    if (brows === "up") d.line("395,252 418,243 440,250", W * 0.7).line("540,250 562,243 586,252", W * 0.7)
  })
}

export function hood(d) {
  // Outer hood, meeting in a V under the chin
  d.shape("307,275 275,290 250,320 232,360 227,400 240,445 260,485 295,515 350,540 410,560 470,582 512,612! 556,580 635,535 690,505 725,480 752,430 758,380 750,330 725,297 692,287 500,240", C.hoodie)
  d.shape("312,290 282,320 270,355 270,400 290,450 330,487 385,530 440,560 500,566 560,558 600,528 645,490 675,460 707,410 718,370 710,330 688,302 500,250", C.shade)
}

export function head(d, f) {
  d.shape("390,155 425,132 460,120 500,117 537,122 575,142 610,166 650,205 678,250 673,300 670,350 657,415 632,475 600,515 545,550 500,555 460,552 400,535 355,498 332,460 317,400 314,350 317,300 312,250 340,200", C.face)
  // Horns with their folds of skin
  d.fill("340,175! 355,166 370,151 393,157 402,175 401,200! 370,240!", C.face).fill("311,243! 313,270 332,285 355,274! 350,240!", C.face)
  d.line("352,168 370,151 393,157 402,175 401,200").line("311,243 313,270 332,285 355,274")
  d.shape("277,46 287,84 302,118 332,150 364,174 383,187! 378,215 363,243 345,257 322,242 292,212 270,175 255,135 250,95 257,62", C.horn)
  d.fill("650,170! 640,162 611,167 597,185 598,202! 640,240!", C.face).fill("687,250! 685,279 660,291 638,285 625,270! 650,240!", C.face)
  d.line("646,162 611,167 597,185 598,202").line("687,250 685,279 660,291 638,285 625,270")
  d.shape("695,34 712,48 727,90 728,135 720,175 700,220 682,250 662,267 642,257 622,230 615,198! 642,175 662,140 680,100 687,55", C.horn)
  face(d, f)
}

// ---------------------------------------------------------------- whole figure

/**
 * Boozle from the front, cut off below like the originals.
 * arms: [left, right], each "hold", "none" or { path, hand }.
 * end: where the torso stops; lower it when a prop in front should hide the hem.
 * prop: drawn over the body and under the hands.
 */
export function boozle(d, { x = 0, y = 0, s = 1, r = 0, tilt = 0, arms = ["hold", "hold"], hands, face: f, prop, body = true, end = 1060 } = {}) {
  d.at({ x, y, s, r, ox: 500, oy: 1000 }, () => {
    const [l, rt] = arms
    if (body) {
      d.fill(`390,530! 610,520! 700,650! 706,760 712,880 712,${end}! 320,${end}! 307,905 306,830 304,650!`, C.hoodie)
      d.line(`${l === "hold" ? DOWN.L.side : SIDE_UP.L} 320,${end}`).line(`${rt === "hold" ? DOWN.R.side : SIDE_UP.R} 712,${end}`)
    }
    arm(d, "L", l)
    arm(d, "R", rt)
    hood(d)
    d.at({ r: tilt, ox: 500, oy: 520 }, () => head(d, f))
    prop?.()
    const hs = hands ?? [l === "hold" ? { x: 373, y: 742 } : l.path && wrist(l), rt === "hold" ? { x: 643, y: 738, flip: true } : rt.path && { flip: true, ...wrist(rt) }]
    hs.forEach(h => h && hand(d, h))
  })
}

// ---------------------------------------------------------------- three-quarter head

/** Head turned to the left, from the rainbow picture. Mirror it with d.at({ flip: true }). */
export function sideHead(d, { eyes = "open", mouth = "smile", hood: h = true } = {}) {
  if (h) {
    d.shape("300,625 245,655 230,705 245,755 290,795 380,812 450,828 560,828 715,830 780,790 807,730 812,670 800,605 765,555 725,530 500,520", C.hoodie)
    d.line("665,726 560,765 500,795 450,828", W * 0.9).line("712,632 720,668 714,705", W * 0.8)
  }
  // far horn sits behind the skull
  d.shape("345,111 356,126 362,165 377,197 396,216! 370,240 350,272! 330,240 320,200 322,150 332,122", C.horn)
  d.line("415,212 390,220 365,245 347,280")
  d.shape("420,217 450,202 485,191 525,187 565,195 600,210 640,235 675,285 690,350 687,430 690,500 645,595 610,640 555,687 480,715 435,722 375,712 330,670 306,610 295,555 292,505 300,450 312,400 324,362 355,295 385,245", C.face)
  d.fill("640,450! 690,436 727,490 727,530 695,587 640,575!", C.face)
  d.line("641,447 660,436 687,435 715,455 728,490 727,530 715,570 695,587 670,590 640,575 622,547").line("694,527 685,547 665,552", W * 0.8)
  d.line("592,262 600,235 617,227 648,226").line("630,344 655,353 680,347 697,322")
  d.shape("731,107 745,120 750,150 745,190 730,240 705,290 680,320 650,335 620,307 607,270! 635,245 655,222 690,170 715,122", C.horn)
  eye(d, 316, 410, 35, 46, eyes)
  eye(d, 454, 417, 43, 51, eyes)
  d.line("351,500 352,512 360,522", W * 0.68)
  if (mouth === "smile") d.line("330,582 350,606 384,614 418,600 432,576", W * 0.85)
  if (mouth === "line") d.line("336,592 370,598 412,592", W * 0.85)
  if (mouth === "o") d.line("362,594 363,606", 42)
  if (mouth === "open") {
    d.shape("330,576! 384,586 438,572! 424,624 380,644 344,622", C.ink, W * 0.8)
    d.fill("358,628 384,614 408,622 382,636", C.pink)
  }
}

export { parse, ring }
