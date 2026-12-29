import type { Brush } from './art'
import type { Run } from '../sim/model'
import { traffic, junction, TrafficBuffer, type Car } from '../sim/traffic'

const vehicles = new TrafficBuffer()
const byDepth = (a: Car, b: Car) => a.y - b.y
const position = { x: 0, y: 0, yaw: 0 }
const axles = [-15, 15],
  tyres = [-10, 10],
  lamps = [-10, 5]
const palettes = [
  ['#264d76', '#427db0', '#9adae4'],
  ['#953543', '#d95342', '#ff9c74'],
  ['#8a671f', '#ffc549', '#fff5a2'],
  ['#68788b', '#bbcfd1', '#fffbed'],
  ['#1b6359', '#3aa597', '#95e1bd']
] as const
const black = '#171e34'
import { camera } from '../sim/space'
import { lettering } from './letters'

// Компактная объёмная модель в локальных координатах кузова.
// Место и угол вычисляются по одной длине пути, включая обе дуги примыкания.
export function cars({ rect, c }: Brush, r: Run) {
  const view = camera(r)
  c.save()
  c.beginPath()
  c.rect(view, 61, 448, 129)
  c.clip()
  for (const car of traffic(r, vehicles).sort(byDepth)) {
    const { x, y, yaw } = junction(car.y, car.direction, position)
    if (x < view - 34 || x > view + 482) continue
    const [shade, body, light] = palettes[car.paint]!
    const d = car.direction
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    const s = Math.min(1, 0.34 + (y - 60) * 0.0071)
    function px(u: number, v: number) {
      return Math.round(x + s * (-sin * u + cos * v))
    }
    function py(u: number, v: number, h: number) {
      return Math.round(y + s * (0.39 * d * (cos * u + sin * v) - h))
    }
    function poly(
      color: string,
      u: number,
      v: number,
      z: number,
      u2: number,
      v2: number,
      z2: number,
      u3: number,
      v3: number,
      z3: number,
      u4: number,
      v4: number,
      z4: number
    ) {
      c.beginPath()
      c.lineTo(px(u, v), py(u, v, z))
      c.lineTo(px(u2, v2), py(u2, v2, z2))
      c.lineTo(px(u3, v3), py(u3, v3, z3))
      c.lineTo(px(u4, v4), py(u4, v4, z4))
      c.closePath()
      c.fillStyle = color
      c.fill()
    }
    function plane(color: string, u: number, v: number, w: number, h: number, z: number) {
      poly(color, u, v, z, u + w, v, z, u + w, v + h, z, u, v + h, z)
    }
    function face(color: string, u: number, v: number, h: number, w: number, height: number) {
      poly(color, u, v, h, u, v + w, h, u, v + w, h + height, u, v, h + height)
    }
    function side(color: string, v: number, u: number, h: number, w: number, height: number) {
      poly(color, u, v, h, u + w, v, h, u + w, v, h + height, u, v, h + height)
    }
    plane('#10132a92', -25, -12, 52, 25, -1)
    for (const a of axles)
      for (const b of tyres) {
        rect(px(a, b) - 4 * s, py(a, b, 1) - 4 * s, 8 * s, 7 * s, black)
      }
    plane(black, -25, -12, 50, 24, 12)
    plane(body, -24, -11, 48, 22, 12)
    plane(light, 15, -10, 8, 20, 12)
    side(black, d * 12, -25, 2, 50, 10)
    side(shade, d * 12, -24, 3, 48, 8)
    side(body, d * 12, -24, 6, 48, 5)
    side(light, d * 12, -24, 10, 48, 1)
    for (const a of axles) {
      side(black, d * 12, a - 4, 0, 8, 7)
      side('#9696a1', d * 12, a - 2, 2, 4, 3)
    }
    face(black, d * 25, -12, 2, 24, 10)
    face(shade, d * 25, -11, 4, 22, 7)
    face(body, d * 25, -11, 7, 22, 4)
    for (const a of lamps) face(d === 1 ? '#fff5b0' : car.waiting ? '#ff3e47' : '#982235', d * 25, a, 7, 5, 3)
    face(black, d * 25, -5, 7, 10, 2)
    face('#f4dfa5', d * 25, -3, 3, 6, 2)
    poly(black, -16, 11 * d, 12, -10, 9 * d, 21, 7, 9 * d, 21, 15, 11 * d, 12)
    poly('#637e98', -14, 11 * d, 13, -9, 9 * d, 20, 6, 9 * d, 20, 12, 11 * d, 13)
    side(black, d * 10, -3, 12, 2, 9)
    poly(black, 15 * d, -11, 12, 15 * d, 11, 12, 7 * d, 9, 21, 7 * d, -9, 21)
    poly('#42607b', 14 * d, -9, 13, 14 * d, 9, 13, 8 * d, 8, 20, 8 * d, -8, 20)
    poly('#9bc4ce', 10 * d, -8, 18, 10 * d, 8, 18, 8 * d, 8, 20, 8 * d, -8, 20)
    plane(black, -10, -10, 18, 20, 21)
    plane(body, -9, -9, 16, 18, 21)
    plane(light, 5, -9, 2, 18, 21)
  }
  c.restore()
}

function delivery(b: Brush, x: number, y: number, flip: boolean) {
  // Направление кузова меняется, надпись на ближнем борту рисуется отдельно.
  b.draw('tr', 'car_van', x, y, flip)
  const left = x + (flip ? 23 : 5)
  b.rect(left, y + 5, 36, 11, '#fffae2')
  lettering(b.c, 'ПИЦЦА', left + 1, y + 7, 34, '#c02b34')
}

export function boulevard(b: Brush, r: Run, t: number) {
  const { draw, rect } = b
  const view = camera(r)
  const junctionHere = r.zone === 'street1'
  rect(view, 161, 448, 46, '#43435a')
  const curb = (x: number, w: number) => {
    rect(x, 161, w, 7, '#2d293f')
    rect(x, 162, w, 4, '#9b7270')
    for (let i = 0; i < w; i += 26) rect(x + i, 162, Math.min(24, w - i), 2, '#ffe0ab')
    rect(x, 168, w, 4, '#38354c')
  }
  if (junctionHere) {
    curb(-448, 610)
    curb(274, 184)
    for (let i = 0; i < 9; i++) {
      const cut = 9 - Math.round(Math.sqrt(81 - i * i))
      const half = 44 + cut
      rect(218 - half, 153 + i, 2 * half, 1, '#43435a')
      for (const d of [-1, 1]) rect(217 + d * half, 153 + i, 3, 1, '#edc399')
    }
    rect(166, 161, 104, 4, '#43435a')
  } else curb(-448, 896)
  for (let x = -430; x < 448; x += 43) rect(x, 185, 26, 2, '#dab798')
  if (junctionHere) cars(b, r)
  // При зелёном основной поток идёт вдоль проспекта, пока поворачивающие ждут.
  if (junctionHere) {
    const time = (r.elapsed - r.extra.crossingHold) % 600
    const x = Math.round(492 - (time - 198) * 2.56)
    if (x >= view - 68 && x <= view + 448) delivery(b, x, 154, true)
  }
  const fleet = ['car_sedan', 'car_hatch', 'taxi', 'car_van']
  for (let lane = junctionHere ? 1 : 0; lane < 2; lane++) {
    const scale = lane ? 1 : 0.87
    for (let i = 0; i < 6; i++) {
      const name = fleet[(i + lane) % 4]!
      const x = Math.round(
        lane ? ((t * 1.63 + i * 177 + 83) % 1062) - 546 : 468 - ((t * 1.23 + i * 177 + 15) % 1062)
      )
      if (x > view + 448 || x < view - 68) continue
      const y = lane ? 205 : 184
      rect(x + 3, y - 4, (name === 'car_hatch' ? 48 : 56) * scale, 5, '#18182bb0')
      if (name === 'car_van') delivery(b, x, y - 30, !lane)
      else draw('tr', name, x, y - (name === 'taxi' ? 26 : 24) * scale, !lane, scale)
    }
  }
}
