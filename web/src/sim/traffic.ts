import type { Run } from './model'

export const phase = (r: Run) => Math.max(0, r.elapsed - r.extra.crossingHold) % 600
export const redFor = (r: Run) => (r.schedule && r.route !== 'R01' ? 180 + (r.seed % 7) * 27 : 240)
export const green = (r: Run) => phase(r) >= redFor(r)
export const lightTime = (r: Run) => Math.ceil(((green(r) ? 600 : redFor(r)) - phase(r)) / 60)
export function atCrossing(x: number) {
  return x >= 174 && x <= 262
}
export function keepClear(r: Run) {
  if (phase(r) === 599 && ((r.crossed && atCrossing(r.player.x)) || r.people.some((p) => atCrossing(p.x))))
    r.extra.crossingHold++
}
// Автомобили стоят перед стоп-линией. После старта сначала разгон, затем движение с постоянной скоростью.
// К следующему циклу новая очередь подъезжает с края экрана и плавно тормозит.
export function traffic(r: Run) {
  const result: {
    lane: number
    x: number
    y: number
    direction: 1 | -1
    paint: number
    waiting: boolean
    id: number
  }[] = []
  const tick = Math.max(0, r.elapsed - r.extra.crossingHold)
  const cycle = Math.floor(tick / 600)
  for (let k = cycle; k <= cycle + 1; k++) {
    for (const lane of [0, 1]) {
      const direction = lane === 0 ? 1 : -1
      const length = redFor(r) >= 226 ? 2 : 1
      for (let i = 0; i < length; i++) {
        const origin = lane === 0 ? 87 : 183
        const start = tick - k * 600 - 11 * lane - 22 * i
        const arrival = Math.min(1, Math.max(0, (tick - k * 600 + 160 - 16 * i) / 110))
        const speed = lane === 0 ? 1.66 : 1.88
        const delta =
          start < 0
            ? -138 * (1 - arrival) ** 2
            : start < 46
              ? (speed * start * start) / 92
              : speed * (start - 23)
        const y = origin + direction * (delta - 58 * i)
        if (y < -25 || y > 232) continue
        result.push({
          lane,
          x: lane === 0 ? 200 : 235,
          y,
          direction,
          paint: (k * 3 + lane + 2 * i + (r.seed % 5)) % 5,
          waiting: start < 0,
          id: k * 4 + lane * 2 + i
        })
      }
    }
  }
  return result
}
// Ожидающие остаются за кромкой тротуара, включая смещения от контактов и толчков.
export function waitingAtLight(r: Run, p: Run['people'][number]) {
  if (green(r) && phase(r) <= 465) return false
  return p.lane === 1 ? p.home.x >= 165 && p.home.x < 166 : p.lane === -1 && p.home.x <= 271 && p.home.x > 270
}
export function sidewalk(r: Run, p: Run['people'][number]) {
  if (!green(r) || !p.lane) {
    if (p.home.x < 218) {
      p.home.x = Math.min(165, p.home.x)
      p.x = Math.min(166, p.x)
    } else {
      p.home.x = Math.max(271, p.home.x)
      p.x = Math.max(270, p.x)
    }
  } else {
    if (p.home.x <= 165) p.x = Math.min(166, p.x)
    if (p.home.x >= 271) p.x = Math.max(270, p.x)
    if (atCrossing(p.x)) p.y = Math.max(117, Math.min(154, p.y))
  }
}
export function walkerStreet(r: Run, p: Run['people'][number]) {
  const d = p.lane
  if (!d) return
  if (waitingAtLight(r, p)) {
    p.home.x = d === 1 ? 165 : 271
    p.home.y = d === 1 ? 144 : 125
    return
  }
  if (p.home.x > 164 && p.home.x < 272) {
    p.home.y = d === 1 ? 144 : 125
    if (green(r)) p.home.x += d * 0.52
  } else p.home.y = p.id % 2 ? 116 : 159
}
