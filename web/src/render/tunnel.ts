import { type Brush } from './art'
import { clamp, type Run } from '../sim/model'
import { incline } from '../sim/space'
import { speech } from './speech'
const ink = '#14172e',
  metal = '#73829a',
  light = '#fff1bc',
  red = '#aa3847',
  gold = '#ffd063'
const coats = ['#ba445d', '#4e9a95', '#5676b9', '#d67a46', '#498979', '#565782', '#daa345', '#6286a4']
function back(b: Brush, id: number, x: number, y: number, w: number, walk: number) {
  const { rect } = b
  const s = w / 32
  const box = (u: number, v: number, dx: number, dy: number, c: string) =>
    rect(x + u * s, y + v * s, Math.max(1, dx * s), Math.max(1, dy * s), c)
  const coat = coats[id % coats.length]!,
    hair = ['#783c36', '#30283f', '#9a543b', '#d79b53'][id % 4]!
  for (const k of [-1, 1]) {
    const foot = k * walk
    box(k * 5 - 4, -17, 8, 17 - foot, ink)
    box(k * 5 - 3, -15, 5, 11 - foot, '#3e425f')
    box(k * 5 - 3, -3 - foot, 6, 2, '#766579')
  }
  box(-13, -34, 26, 21, ink)
  box(-11, -36, 22, 25, ink)
  box(-12, -33, 24, 17, coat)
  box(-10, -35, 20, 20, coat)
  box(-11, -33, 22, 2, '#fff1c744')
  box(9, -31, 2, 14, '#29173777')
  for (const d of [-1, 1]) box(d * 9 - 1, -31, 2, 17, '#271b3988')
  if (id % 2 === 0) {
    box(-8, -30, 16, 19, ink)
    box(-7, -28, 14, 15, '#34425a')
    box(-6, -28, 12, 2, metal)
    box(-6, -22, 12, 8, ink)
    box(-5, -21, 10, 5, '#4e5471')
    box(-4, -21, 4, 1, gold)
  } else {
    box(-10, -35, 20, 5, '#863451')
    box(-9, -32, 7, 10, '#c24e55')
    box(-8, -27, 5, 2, gold)
  }
  box(-10, -49, 20, 15, ink)
  box(-8, -52, 16, 20, ink)
  box(-11, -46, 22, 8, ink)
  box(-10, -43, 20, 4, '#e3a06b')
  box(-9, -49, 18, 9, hair)
  box(-7, -51, 14, 16, hair)
  box(-6, -50, 11, 2, '#ffeaa754')
  box(5, -48, 3, 11, '#1c102940')
  box(-7, -36, 14, 2, '#24173077')
  if (id % 3 === 0) {
    box(-10, -49, 20, 7, '#284671')
    box(-7, -52, 14, 6, '#426b94')
    box(-9, -45, 18, 2, '#719bb1')
    box(-4, -45, 8, 3, ink)
  }
}
// Проекция вдоль наклонной плоскости. Один коэффициент для ступеней, поручней и пассажиров.
export function tunnel(b: Brush, r: Run, t: number) {
  const { rect, sign, c } = b,
    d = incline(r),
    down = d > 0,
    p = r.player
  const progress = clamp((down ? p.y - 101 : 172 - p.y) / 71, 0, 1)
  const h = down ? 86 : 24,
    end = h + 18 + Math.max(0, progress - 0.81) * 175
  const shift = (224 - p.x) * 1.95
  const u = (y: number) => (y - h) / (208 - h)
  const center = (v: number) => 224 + shift * v
  const phase = t ? progress * 6 : 0
  const line = (x: number, y: number, X: number, Y: number, width: number, color: string) => {
    c.beginPath()
    c.moveTo(Math.round(x), Math.round(y))
    c.lineTo(Math.round(X), Math.round(Y))
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  rect(0, 0, 448, 207, down ? '#25223d' : '#253553')
  // Эмалированные панели свода и рёбра с разной глубиной светотени.
  for (let j = 12; j >= 0; j--) {
    const z = 1 / (0.37 + (j + 1 - (phase % 1)) * 0.52),
      w = 193 * z,
      height = (down ? 83 : 50) * z
    const x = center(z * 0.55),
      y = h + z * 79
    const arch = (delta: number, col: string, width: number) => {
      c.beginPath()
      c.moveTo(x - w - delta, y)
      c.lineTo(x - w - delta, h - height * 0.32)
      c.lineTo(x - w * 0.76 - delta, h - height * 0.8)
      c.lineTo(x - w * 0.5, h - height - delta)
      c.lineTo(x + w * 0.5, h - height - delta)
      c.lineTo(x + w * 0.76 + delta, h - height * 0.8)
      c.lineTo(x + w + delta, h - height * 0.32)
      c.lineTo(x + w + delta, y)
      c.lineWidth = width
      c.strokeStyle = col
      c.stroke()
    }
    arch(0, ink, Math.max(2, 20 * z))
    arch(0, down ? '#80637b' : '#486789', Math.max(1, 13 * z))
    arch(4 * z, '#f8ceac80', Math.max(1, 3 * z))
    for (const side of [-1, 1]) {
      const a = x + side * w * 0.91,
        l = h - height * 0.36
      rect(a - 10 * z, l - 13 * z, 20 * z, 40 * z, '#ffe9b528')
      rect(a - 5 * z, l - 11 * z, 10 * z, 31 * z, ink)
      rect(a - 3 * z, l - 9 * z, 6 * z, 26 * z, light)
      rect(a - 2 * z, l - 6 * z, 3 * z, 18 * z, '#fff')
    }
  }
  const far = u(end),
    mid = center(far),
    width = far * 169
  rect(mid - width - 4, end - 36, 2 * width + 8, 38, ink)
  rect(mid - width, end - 34, 2 * width, 35, down ? '#daa470' : '#8fcde0')
  rect(mid - width, end - 31, 2 * width, 13, down ? '#ffefb0' : '#ffded1')
  for (let x = mid - width + 3; x < mid + width - 3; x += 10) {
    rect(x, end - 17, 6, 16, down ? '#70485c' : '#68718e')
    rect(x + 1, end - 15, 4, 5, light)
  }
  rect(mid - width, end - 3, width * 2, 4, light)
  // На спуске видна проступь, на подъёме выше подступёнок.
  for (let y = Math.round(end); y <= 207; y++) {
    const v = u(y),
      x = center(v),
      w = 153 * v
    const stripe = (side: number, offset: number, width: number, col: string) => {
      const start = x + side * w * (1 + offset)
      rect(side > 0 ? start : start - w * width, y, w * width + 1, 1, col)
    }
    const pitch = (9 / v + (t ? progress * 31 : 0)) % 1
    rect(
      x - w,
      y,
      w * 2 + 1,
      1,
      pitch < 0.1 ? '#e1c8b0' : pitch < (down ? 0.76 : 0.42) ? '#747a91' : pitch < 0.82 ? '#41465e' : '#262940'
    )
    for (const side of [-1, 1]) {
      stripe(side, 0, 1, '#34334b')
      stripe(side, 0.06, 0.24, '#64748b')
      stripe(side, 0.09, 0.04, '#b2bfd2')
      stripe(side, 0.25, 0.05, ink)
      stripe(side, -0.045, 0.04, gold)
      if (pitch < (down ? 0.75 : 0.42))
        for (let k = 1; k < 11; k++) stripe(side, -1 + k * 0.085, 0.011, '#242f4c88')
    }
    rect(x - 1, y, 2, 1, '#eace8899')
  }
  for (const s of [-1, 1]) {
    const X = (v: number) => center(v) + s * v * 165
    for (const [dy, w, col] of [
      [0, 18, ink],
      [-3, 12, red],
      [-8, 4, '#ff9b80'],
      [13, 3, '#f4dfb9']
    ] as const)
      line(X(far), end - 6, X(2), h + (208 - h - 31) * 2 + dy, w, col)
    for (let j = 0; j < 10; j++) {
      const v = 1 / (0.4 + (j + 1 - (phase % 1)) * 0.65)
      if (v < far) continue
      const x = center(v) + s * v * 201,
        y = h + (208 - h - 26) * v
      rect(x - 15 * v, y - 40 * v, 30 * v, 46 * v, '#ffe79418')
      rect(x - 4 * v, y - 32 * v, 8 * v, 35 * v, ink)
      rect(x - 2 * v, y - 30 * v, 4 * v, 27 * v, metal)
      rect(x - 8 * v, y - 37 * v, 16 * v, 16 * v, ink)
      rect(x - 6 * v, y - 35 * v, 12 * v, 12 * v, light)
      rect(x - 4 * v, y - 34 * v, 8 * v, 7 * v, '#ffffee')
    }
  }
  let say: { x: number; y: number; line: number } | undefined
  for (const a of [...r.people].sort((a, b) => (b.y - a.y) * d)) {
    const gap = (a.y - p.y) * d
    if (gap <= 0 || (a.y - (down ? 180 : 93)) * d >= 0) continue
    const v = 12 / (gap + 10),
      x = center(v) + (a.x - 224) * v * 1.95,
      y = h + (208 - h) * v
    const w = (down ? 90 : 72) * v
    c.save()
    c.globalAlpha = clamp(Math.min(gap / 5, (down ? 180 - a.y : a.y - 93) / 7), 0, 1)
    rect(x - w * 0.39, y - 4 * v, w * 0.82, 7 * v, '#15132688')
    back(b, a.kind, x, y, w, a.x < 224 && t ? Math.sin(t * 0.21 + a.id) * 1.7 : 0)
    c.restore()
    if (r.extra.speaker?.id === a.id) say = { x, y: y - w * 1.64, line: r.extra.speaker.line }
  }
  if (!say) sign(down ? 'К ПОЕЗДАМ' : 'В ГОРОД', 190, 31, 68, down ? '#a02c46' : '#106051')
  if (say) speech(b, r, say.x, say.y, say.line)
  const side = p.x >= 224
  if (side) {
    c.save()
    c.translate(Math.round(shift + 62) - 42, 0)
    rect(348, 165, 52, 42, ink)
    rect(353, 169, 42, 38, '#42547f')
    rect(358, 169, 34, 11, '#8894b7')
    rect(339, 144, 41, 27, ink)
    rect(342, 141, 34, 26, ink)
    rect(342, 148, 34, 19, '#cd8062')
    for (let j = 0; j < 4; j++) {
      rect(345 + 7 * j, 144 + j, 6, 15, '#efad79')
      rect(345 + 7 * j, 145 + j, 5, 6, '#ffe1a0')
    }
    rect(338, 154, 15, 11, '#ffc586')
    c.restore()
  }
  rect(168, 185, 112, 15, ink)
  rect(172, 196, 104, 2, '#59596c')
  rect(172, 196, 104 * progress, 2, gold)
  for (const i of [0, 1]) {
    const sel = Number(side) === i
    sign(i ? 'ЛЕНТА' : 'ПЕШКОМ', 171 + i * 54, 181, 51, sel ? gold : '#29344b', sel ? ink : light)
  }
}
