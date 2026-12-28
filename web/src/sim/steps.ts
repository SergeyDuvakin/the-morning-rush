import { type Run, type Passenger, clamp, round } from './model'
import { incline } from './space'

export const rightLane = (x: number) => x >= 224
export const beltRate = 0.105
const clearance = 8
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
  const p = r.player
  for (const a of r.people) {
    if (a.told > 0 && !--a.told) a.yielding = 100
    if (a.yielding) a.yielding--
    let speed = a.yielding ? 0.34 : rightLane(a.x) ? beltRate : a.id === 1 ? 0.069 : 0.155
    const gap = (p.y - a.y) * d
    if (rightLane(p.x) === rightLane(a.x) && gap > 0) speed = Math.min(speed, Math.max(0, gap - clearance))
    for (const b of r.people) {
      if (rightLane(b.x) !== rightLane(a.x)) continue
      const room = (b.y - a.y) * d
      if (room > 0 && (b.y - (d > 0 ? 180 : 93)) * d < 0) speed = Math.min(speed, Math.max(0, room - clearance))
    }
    a.home.y = a.y = round(clamp(a.y + d * speed, 74, 199))
  }
  const nextX = clamp(p.x + p.vx / 36, 192, 256)
  const right = rightLane(nextX)
  if (
    right === rightLane(p.x) ||
    !r.people.some((a) => rightLane(a.x) === right && Math.abs(a.y - p.y) < clearance)
  )
    p.x = nextX
  else p.vx = 0
  const front = ahead(r)
  const room = front ? Math.max(0, (front.y - p.y) * d - clearance) : 2
  const speed = rightLane(p.x) ? beltRate + Math.max(0, (p.vy * d) / 360) : Math.max(0, (p.vy * d) / 198)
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
