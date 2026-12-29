import { clamp, type Run } from './model'

export const phase = (r: Run) => Math.max(0, r.elapsed - r.extra.crossingHold) % 600
export const redFor = (r: Run) => (r.schedule && r.route !== 'R01' ? 180 + (r.seed % 7) * 27 : 240)
export const green = (r: Run) => phase(r) >= redFor(r)
export const lightTime = (r: Run) => Math.ceil(((green(r) ? 600 : redFor(r)) - phase(r)) / 60)
export function atCrossing(x: number) {
  return x >= 174 && x <= 262
}
export function keepClear(r: Run) {
  if (
    phase(r) === 599 &&
    ((r.crossed && atCrossing(r.player.x)) ||
      r.people.some((p) => (p.x > 166 && p.x < 270) || (p.home.x > 165 && p.home.x < 271)))
  )
    r.extra.crossingHold++
}
// Автомобили стоят перед стоп-линией. После старта сначала разгон, затем движение с постоянной скоростью.
// К следующему циклу новая очередь подъезжает с края экрана и плавно тормозит.
export type Car = {
  lane: number
  x: number
  y: number
  direction: 1 | -1
  paint: number
  waiting: boolean
  id: number
}
function makeCar(): Car {
  return { lane: 0, x: 0, y: 0, direction: 1, paint: 0, waiting: false, id: 0 }
}
export class TrafficBuffer {
  // Три цикла, две полосы, до двух машин на полосе.
  readonly slots = Array.from({ length: 12 }, makeCar)
  readonly frame: Car[] = []
}
export function traffic(r: Run, buffer?: TrafficBuffer) {
  const result = buffer?.frame ?? []
  result.length = 0
  const tick = Math.max(0, r.elapsed - r.extra.crossingHold)
  const cycle = Math.floor(tick / 600)
  for (let k = Math.max(0, cycle - 1); k <= cycle + 1; k++) {
    for (let lane = 0; lane <= 1; lane++) {
      const direction = lane === 0 ? 1 : -1
      const length = redFor(r) >= 226 ? 2 : 1
      for (let i = 0; i < length; i++) {
        const origin = lane === 0 ? 87 : 183
        const start = tick - k * 600 - 11 * lane - 22 * i
        const until = Math.max(0, k * 600 - tick - 50 + 16 * i)
        const speed = lane === 0 ? 1.66 : 1.88
        const delta =
          start < 0
            ? -speed * (until > 100 ? until - 50 : (until * until) / 200)
            : start < 46
              ? (speed * start * start) / 92
              : speed * (start - 23)
        const y = origin + direction * (delta - 58 * i)
        if (y < -25 || y > (lane === 0 ? 950 : 560)) continue
        const car = buffer?.slots[result.length] ?? makeCar()
        car.lane = lane
        car.x = lane === 0 ? 200 : 235
        car.y = y
        car.direction = direction
        car.paint = (k * 3 + lane + 2 * i + (r.seed % 5)) % 5
        car.waiting = start < 0
        car.id = k * 4 + lane * 2 + i
        result.push(car)
      }
    }
  }
  return result
}
// До поворота путь сужается в перспективе. На дуге скорость и касательная
// совпадают с прямыми в обоих концах. Встречные потоки не пересекаются.
export function junction(distance: number, direction: number, point = { x: 0, y: 0, yaw: 0 }) {
  const d = distance - 183
  const side = -direction
  if (d < 0) {
    const y = 152 + d * (0.68 + d * 0.00115)
    const spread = 20 - 13 * (1 - Math.exp((-d * d) / 11000))
    point.x = 218 + side * spread
    point.y = y
    point.yaw = 0
    return point
  }
  const yaw = Math.min(Math.PI / 2, d / 36)
  const extra = Math.max(0, d - 18 * Math.PI)
  point.x = 218 + side * (20 + 36 * (1 - Math.cos(yaw)) + extra)
  point.y = 152 + 24.48 * Math.sin(yaw)
  point.yaw = yaw
  return point
}

type Walker = Run['people'][number]
export function waitingAtLight(r: Run, p: Walker) {
  if (green(r) && phase(r) < 425) return false
  return p.lane === 1 ? p.home.x === 165 : p.lane === -1 && p.home.x === 271
}
export function sidewalk(r: Run, p: Walker) {
  if (!green(r) || !p.lane || waitingAtLight(r, p)) {
    if (p.home.x < 218) {
      p.home.x = Math.min(165, p.home.x)
      p.x = Math.min(166, p.x)
    } else {
      p.home.x = Math.max(271, p.home.x)
      p.x = Math.max(270, p.x)
    }
  }
  if (atCrossing(p.x)) p.y = clamp(p.y, 117, 154)
}
export function walkerStreet(r: Run, p: Walker) {
  const d = p.lane
  if (!d) return
  const edge = d === 1 ? 165 : 271
  const gap = d * (edge - p.home.x)
  const closed = !green(r) || phase(r) >= 425
  const onRoad = gap < 0 && gap > -107
  const speed = onRoad ? 0.83 : p.kind === 8 ? 0.69 : 0.36 + (p.id % 4) * 0.043
  p.home.x += d * (closed && gap >= 0 ? Math.min(gap, speed) : speed)
  const from = d === 1 ? 118 : 157,
    to = d === 1 ? 145 : 125
  const align = clamp(Math.min(50 - gap, 164 + gap) / 50, 0, 1)
  p.home.y = from + (to - from) * align
}
