import { tunnel } from './tunnel'
import type { Motion } from './motion'
import type { Brush } from './art'
import { panels } from './panels'
import { type Run, clamp, door, opening, boardingTicks, doorOpen } from '../sim/model'
import { frost, seasons } from './season'
import { stopInterval, stopOpens, season } from '../sim/timetable'
import { rideLength, busAge, busArrived, inStation, incline } from '../sim/space'
import { seating } from './bench'
const ink = '#1b1b32',
  cream = '#fff1bc',
  mint = '#7affc3',
  gold = '#ffd356'

export function railDoors(b: Brush, r: Run) {
  const final = doorOpen(r),
    yielding = inStation(r)
  const signal = final ? mint : yielding ? '#ff8b67' : r.elapsed >= opening(r) - 180 ? gold : '#c6bef0'
  const dt = yielding ? (r.elapsed % stopInterval) - stopOpens : r.elapsed - opening(r)
  const progress =
    yielding || final
      ? clamp(Math.min(dt + 1, (yielding ? stopInterval - stopOpens : boardingTicks(r)) - dt) / 12, 0, 1)
      : 0
  const first = r.zone === 'platform' ? 165 : 131
  panels(b, first, progress, yielding ? signal : '#c6bef0')
  panels(b, door.x, progress, signal)
  // Метка принадлежит порогу каждой секции. Её координаты не зависят от игрока и камеры.
  if (r.zone === 'car' && r.mode !== 'tutorial') {
    const color = final ? mint : yielding ? '#ff8b67' : gold
    for (const side of [-1, 1]) {
      b.rect(door.x + side * 13 - 3, door.y - 1, 7, 3, ink)
      b.rect(door.x + side * 13 - 2, door.y, 5, 1, color)
    }
    b.rect(door.x - 10, door.y + 3, 20, 2, color)
  }
  const top = 32
  b.sign('№ 1', first - 19, top, 38, ink, cream)
  if (yielding) b.sign('ПРОПУСТИ', 300, top, 62, '#923651')
  else
    b.sign(
      final ? (r.zone === 'car' ? 'ВЫХОД' : 'ВХОД') : '№ 2',
      309,
      top,
      44,
      final ? '#106148' : ink,
      final ? cream : gold
    )
}
export function busInterior(b: Brush, r: Run, t: number) {
  const { rect, sign } = b
  const s = season(r.dayId)
  const local = Math.max(0, busAge(r)),
    brake = rideLength(r) - 120
  const age = local < brake ? (local * 300) / brake : 300 + local - brake
  const dist = age >= 360 ? 330 : age > 300 ? 300 + (age - 300) - (age - 300) ** 2 / 120 : age
  rect(0, 0, 448, 98, '#a5bcbc')
  rect(0, 0, 448, 36, '#273750')
  for (let i = 0; i < 6; i++) {
    const x = 4 + i * 75
    rect(x, 44, 69, 42, ink)
    rect(x + 2, 46, 65, 37, seasons[s].horizon)
    b.c.save()
    b.c.beginPath()
    b.c.rect(x + 2, 46, 65, 37)
    b.c.clip()
    for (let j = 0; j < 4; j++) {
      const left = x - 39 + j * 39 - ((t ? dist * 1.35 : 0) % 39)
      rect(left, 52, 36, 31, s === 'Зима' ? '#596c8e' : '#815872')
      if (s === 'Зима') rect(left, 50, 36, 3, frost)
      for (let k = 0; k < 4; k++) rect(left + 4 + k * 8, 57, 6, 12, k === 0 ? '#ffdd8d' : '#3e445d')
      rect(left, 75, 35, 3, cream)
    }
    b.c.restore()
    rect(x + 10, 46, 4, 37, '#ffffe423')
    rect(x + 5, 37, 44, 3, cream)
  }
  rect(0, 86, 448, 10, '#387161')
  rect(0, 41, 448, 2, gold)
  for (let x = 28; x < 448; x += 47) {
    rect(x, 43, 2, 10, ink)
    rect(x - 3, 51, 9, 6, gold)
    rect(x - 1, 52, 5, 3, ink)
  }
  seating(b, r)
  panels(b, 331, clamp((age - 360) / 12, 0, 1), age >= 360 ? mint : gold, '#648b8a')
  sign(busArrived(r) ? 'ВЫХОД' : 'ДВЕРЬ', 307, 32, 48, ink, busArrived(r) ? mint : cream)
}

export function stairway(b: Brush, r: Run, t: number, equipped: readonly number[], frame?: Motion) {
  const { rect, sign } = b
  const d = incline(r)
  rect(0, 0, 448, 207, ink)
  if (!d) {
    for (let x = -28; x < 448; x += 64) {
      rect(x, 31, 61, 65, '#605571')
      rect(x + 4, 36, 53, 56, '#49455f')
      rect(x + 6, 42, 43, 4, cream)
      for (let j = 0; j < 13; j++) rect(x + 5 - j, 46 + 4 * j, 45 + 2 * j, 4, '#ffd77b16')
    }
    rect(0, 97, 448, 33, '#928092')
    for (let j = 0; j < 3; j++) {
      const y = 98 + j * 11
      rect(0, y, 448, 2, '#d7ad94')
      for (let x = (j % 2) * 13; x < 448; x += 36) rect(x, y + 2, 2, 9, '#67596d')
    }
    rect(0, 133, 448, 45, '#67687f')
    for (let x = -21 + (Math.floor((t * 17) / 60) % 15); x < 448; x += 15) {
      for (let i = 0; i < 42; i += 2) {
        rect(x + i * 0.22, 133 + i, 3, 2, ink)
        rect(x + 3 + i * 0.22, 133 + i, 2, 2, '#b5b6be')
        if (i % 6 === 0) rect(x + 5 + i * 0.22, 133 + i, 10, 1, '#49445b')
      }
    }
    for (const y of [92, 175]) {
      rect(0, y, 448, 8, ink)
      rect(0, y, 448, 4, '#b54354')
      rect(0, y, 448, 1, '#ff9390')
      for (let x = 0; x < 448; x += 47) rect(x, y + 5, 23, 2, cream)
    }
    rect(0, 130, 448, 2, gold)
    for (let x = 0; x < 448; x += 40) rect(x, 132, 22, 1, ink)
    sign('ПЕШКОМ →', 85, 53, 70, '#176451')
    sign('ЛЕНТА →', 288, 53, 64, '#953d54')
    return
  }
  tunnel(b, r, t, false, equipped, frame)
}
