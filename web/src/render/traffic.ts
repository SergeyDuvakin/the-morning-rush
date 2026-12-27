import type { Brush } from './art'
import type { Run } from '../sim/model'
import { traffic } from '../sim/traffic'

const palettes = [
  ['#264d76', '#427db0', '#9adae4'],
  ['#953543', '#d95342', '#ff9c74'],
  ['#8a671f', '#ffc549', '#fff5a2'],
  ['#68788b', '#bbcfd1', '#fffbed'],
  ['#1b6359', '#3aa597', '#95e1bd']
] as const
const black = '#171e34'
export function cars(b: Brush, r: Run) {
  const { rect } = b
  rect(187, 110, 28, 2, '#efe5cf')
  rect(221, 159, 28, 2, '#efe5cf')
  for (const car of traffic(r)) {
    const { x, direction: d, waiting, paint } = car,
      y = Math.round(car.y)
    const [shade, body, light] = palettes[paint]!
    // У рисуемого кузова собственные оси: положительный v всегда направлен к фарам.
    const part = (u: number, v: number, w: number, h: number, c: string) =>
      rect(x + u, y + (d > 0 ? v : -v - h), w, h, c)
    rect(x - 9, y - 18, 23, 41, '#15182674')
    if (!waiting) {
      part(-9, 20, 5, 7, '#ffec9650')
      part(4, 20, 5, 7, '#ffec9650')
    }
    part(-11, -17, 22, 34, black)
    part(-9, -20, 18, 40, black)
    part(-10, -18, 20, 36, shade)
    part(-9, -17, 18, 34, body)
    for (const u of [-12, 9]) {
      part(u, 6, 3, 3, black)
      part(u, -14, 3, 7, black)
      part(u, 10, 3, 5, black)
    }
    part(-8, -14, 16, 25, black)
    part(-7, 4, 14, 6, '#37516e')
    part(-7, -13, 14, 5, '#40556e')
    part(-6, -9, 12, 14, shade)
    part(-6, -8, 12, 12, body)
    part(-5, -8, 10, 2, light)
    part(-6, 8, 7, 1, '#93b7c9')
    part(1, 6, 5, 1, '#93b7c9')
    part(-7, 12, 14, 2, light)
    part(-9, 16, 5, 2, '#fff5b0')
    part(4, 16, 5, 2, '#fff5b0')
    part(-8, -18, 5, 2, waiting ? '#ff3e47' : '#982235')
    part(3, -18, 5, 2, waiting ? '#ff3e47' : '#982235')
    part(-3, -19, 6, 2, '#ecdfc7')
    if (paint === 2) {
      part(-5, -4, 10, 5, black)
      for (let j = 0; j < 4; j++) part(-4 + j * 2, -4 + (j % 2) * 2, 2, 2, '#ffdc62')
    }
  }
}
