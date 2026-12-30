import { type Run, type Passenger, clamp, round } from './model'
import { incline } from './space'

export const rightLane = (x: number) => x >= 224
// 71 единица на весь пролёт, шаг измеряется в 1/1024 единицы.
export const beltRate = 75 / 1024
export const riseRate = (r: Run) => (r.planVersion < 6 ? 0.105 : beltRate)
const clearance = 8
// Левый ряд — неподвижная лестница. В начатых поездках храним прежний темп.
const walkFactor = 1.24
export function laneFree(r: Run, right: boolean) {
  for (const a of r.people) if (rightLane(a.x) === right && Math.abs(a.y - r.player.y) < clearance) return false
  return true
}
export function canRequest(r: Run) {
  const a = ahead(r, 9)
  return !!a && !a.told && !a.yielding && !r.askCool
}
export function stairHint(r: Run) {
  const down = incline(r) > 0
  const arrow = down ? '↓' : '↑'
  const right = rightLane(r.player.x)
  if (right && laneFree(r, false)) return 'Для обгона ← затем ' + arrow
  if (canRequest(r)) return 'Тесно · жми «Пропустите»'
  if (right) return 'Лента везёт ' + arrow + ' · слева занято'
  return down ? 'Держи стик вниз ↓' : 'Держи стик вверх ↑'
}
export function ahead(r: Run, distance = 12) {
  const d = incline(r)
  let best: Passenger | undefined
  for (const a of r.people) {
    const gap = (a.y - r.player.y) * d
    if (rightLane(a.x) === rightLane(r.player.x) && gap > 0 && gap <= distance) {
      best = a
      distance = gap
    }
  }
  return best
}
// Обе полосы используют один продольный масштаб. Просьба ускоряет очередь до ближайшего просвета.
export function rideSteps(r: Run, d: number) {
  const p = r.player,
    rate = riseRate(r)
  const pace = r.planVersion >= 6 && r.extra.briskSteps ? walkFactor : 1
  for (const a of r.people) {
    if (a.told > 0 && !--a.told) a.yielding = 100
    if (a.yielding) a.yielding--
    let speed = a.yielding ? 0.23 : rightLane(a.x) ? rate : (a.id === 1 ? 0.08 : 0.132) * pace
    const gap = (p.y - a.y) * d
    if (rightLane(p.x) === rightLane(a.x) && gap > 0) speed = Math.min(speed, Math.max(0, gap - clearance))
    for (const b of r.people) {
      if (rightLane(b.x) !== rightLane(a.x)) continue
      const room = (b.y - a.y) * d
      if (room > 0 && (b.y - (d > 0 ? 180 : 93)) * d < 0) speed = Math.min(speed, Math.max(0, room - clearance))
    }
    const was = a.y
    a.home.y = a.y = round(clamp(a.y + d * speed, 74, 199))
    const distance = Math.abs(a.y - was) - (rightLane(a.x) ? rate : 0)
    a.gait = distance > 0.01 ? 4 : 0
    if (a.gait) a.stride = ((a.stride ?? 0) + distance * 5) % 16
  }
  const nextX = clamp(p.x + p.vx / 36, 192, 256)
  const right = rightLane(nextX)
  if (right === rightLane(p.x) || laneFree(r, right)) p.x = nextX
  else p.vx = 0
  const front = ahead(r)
  const room = front ? Math.max(0, (front.y - p.y) * d - clearance) : 2
  const speed = rightLane(p.x)
    ? rate + Math.max(0, (p.vy * d) / 1040)
    : clamp((p.vy * d) / 345, 0, 0.158) * pace
  p.y += d * Math.min(speed, room)
}
export function clearLane(r: Run, pushed: boolean) {
  const a = ahead(r, 15)
  if (!a || a.told || a.yielding) return false
  if (pushed) a.yielding = 75
  else a.told = 18
  r.extra.speaker = { id: a.id, until: r.tick + 84, line: pushed ? (a.id + r.tally.pushHits) % 5 : 5 }
  return true
}
