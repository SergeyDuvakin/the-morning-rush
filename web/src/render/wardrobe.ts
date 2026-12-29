import type { Brush } from './art'
import type { Run, Passenger } from '../sim/model'
import { season } from '../sim/timetable'
const ink = '#201a32'
const scarves = ['#ee6257', '#4bcabd', '#ffbe54', '#7eb8ed']
export function outerwear({ rect }: Brush, r: Run, x: number, y: number, d: number, id: number) {
  const time = season(r.dayId)
  const tone = scarves[id % 4]!
  if (time === 'Лето') return
  if (time === 'Весна') {
    rect(x - 4, y - 22, 9, 2, ink)
    rect(x - 3, y - 22, 7, 1, tone)
    rect(x - 1, y - 20, 2, 5, tone)
    return
  }
  rect(x - 6, y - 23, 13, 5, ink)
  rect(x - 5, y - 23, 11, 4, tone)
  rect(x - 4, y - 23, 7, 1, '#ffffff77')
  rect(x - 3 * d - 2, y - 19, 4, 7, ink)
  rect(x - 3 * d - 2, y - 20, 3, 7, tone)
  if (time === 'Зима') {
    for (const i of [-1, 1]) {
      rect(x + i * 5 - 1, y - 18, 3, 7, '#27244e88')
      rect(x + i * 5 - 1, y - 13, 3, 2, tone)
    }
    rect(x - 4, y - 11, 9, 1, ink)
  }
}
export function luggage({ rect }: Brush, a: Passenger, x: number, y: number, d: number, moving: boolean) {
  if (a.kind !== 2 && a.kind !== 5 && a.kind !== 6 && a.kind !== 7) return
  if (a.id % 3 !== 0) return
  const u = x - d * 10,
    v = y - (moving ? Math.round(Math.sin(((a.stride ?? 0) * Math.PI) / 8)) : 0)
  rect(u - 2, v - 14, 6, 6, ink)
  rect(u, v - 12, 2, 3, '#e6bf9a')
  rect(u - 5, v - 11, 12, 10, ink)
  rect(u - 4, v - 10, 10, 8, a.kind === 6 ? '#965136' : '#40516d')
  rect(u - 4, v - 10, 10, 2, '#d7ad86')
  rect(u, v - 9, 2, 3, '#ffda88')
  rect(u + 3 * d - 2, v - 15, 4, 3, '#f8bc85')
}
export function lap({ rect }: Brush, r: Run, x: number, y: number) {
  if (r.hero === 'serega' || r.hero === 'rustam' || r.hero === 'varya') {
    rect(x + 7, y - 14, 10, 15, ink)
    rect(x + 8, y - 13, 8, 12, r.hero === 'rustam' ? '#d64476' : r.hero === 'varya' ? '#7061bb' : '#4c85bb')
    rect(x + 9, y - 9, 6, 2, '#ecddaf')
    rect(x + 9, y - 6, 6, 4, '#1f355a66')
  }
  if (r.hero === 'lena') {
    rect(x + 3, y - 19, 5, 8, ink)
    rect(x + 4, y - 18, 3, 6, '#ffe7a9')
    rect(x + 2, y - 19, 7, 2, '#562d34')
  }
}
