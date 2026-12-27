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
// Проекция к тоннелю. Капот и фары видны у выезжающих машин, багажник и стопы у встречных.
export function cars({ rect, c }: Brush, r: Run) {
  c.save()
  c.beginPath()
  c.rect(183, 61, 72, 103)
  c.clip()
  for (const car of traffic(r).sort((a, b) => a.y - b.y)) {
    const front = car.direction === 1
    const z = car.y + 25,
      y = 57 + z * 0.13 + z * z * 0.00194
    const scale = 0.35 + (y - 55) * 0.0076
    const x = 218 + (front ? -1 : 1) * (7 + (y - 63) * 0.16)
    const [shade, body, light] = palettes[car.paint]!
    const part = (u: number, v: number, w: number, h: number, color: string) => {
      const x0 = Math.round(x + u * scale),
        y0 = Math.round(y + v * scale)
      rect(
        x0,
        y0,
        Math.max(1, Math.round(x + (u + w) * scale) - x0),
        Math.max(1, Math.round(y + (v + h) * scale) - y0),
        color
      )
    }
    part(-14, 6, 30, 9, '#1714259d')
    for (const i of [-12, 7]) part(i, 6, 5, 8, black)
    part(-14, -6, 28, 17, black)
    part(-11, -13, 22, 10, black)
    part(-9, -16, 18, 4, black)
    part(-10, -13, 20, 5, shade)
    part(-9, -15, 18, 4, body)
    part(-8, -15, 15, 2, light)
    part(-10, -11, 20, 9, black)
    part(-9, -10, 18, 8, '#385474')
    part(-8, -9, 16, 2, '#83adc7')
    part(-7, -7, 4, 3, '#5e83a3')
    part(3, -7, 4, 5, '#202339')
    part(-13, -3, 26, 12, shade)
    part(-12, -3, 24, 7, body)
    part(-11, -3, 22, 2, light)
    part(-12, 7, 24, 2, black)
    part(-4, 7, 8, 2, '#e1d3be')
    for (const i of [-1, 1]) {
      part(i * 14 - 2, -6, 4, 3, black)
      part(i * 14 - 1, -6, 2, 1, body)
      part(i * 9 - 3, 2, 6, 4, black)
      part(i * 9 - 2, 2, 5, 3, front ? '#fff5b0' : car.waiting ? '#ff3e47' : '#982235')
      if (front) part(i * 9 - 3, 12, 7, 3, '#ffe09650')
    }
    if (front) part(-5, 3, 10, 2, black)
    else part(-4, -2, 8, 1, car.waiting ? '#ff3850' : shade)
    if (car.paint === 2) part(-4, -17, 8, 3, black)
  }
  c.restore()
}

// Ближний проспект проходит над проулком. Встречные потоки разделены по высоте и скорости.
export function boulevard({ draw, rect }: Brush, t: number) {
  rect(0, 161, 448, 46, '#2d293f')
  rect(0, 162, 448, 4, '#9b7270')
  for (let x = 0; x < 448; x += 26) rect(x, 162, 24, 2, '#ffe0ab')
  rect(0, 168, 448, 39, '#43435a')
  rect(0, 168, 448, 5, '#38354c')
  for (let x = 0; x < 448; x += 43) rect(x, 185, 26, 2, '#dab798')
  const fleet = ['car_sedan', 'car_hatch', 'taxi', 'car_van']
  for (let lane = 0; lane < 2; lane++) {
    const scale = lane ? 1.09 : 0.85
    for (let i = 0; i < 4; i++) {
      const name = fleet[(i + lane) % 4]!
      const x = lane ? ((t * 1.63 + i * 217 + 103) % 868) - 96 : 458 - ((t * 1.16 + i * 191 + 15) % 764)
      const y = lane ? 205 : 184
      rect(x + 3, y - 4, (name === 'car_hatch' ? 48 : 56) * scale, 5, '#18182bb0')
      draw('tr', name, x, y - (name === 'car_van' ? 30 : name === 'taxi' ? 26 : 24) * scale, !lane, scale)
    }
  }
}
