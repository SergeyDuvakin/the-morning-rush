import { passengerMass } from './rules'
import { legIndex, stopInterval, stopOpens } from './timetable'
import { clamp, doors, type Run, type Passenger, type Point } from './model'

// Вся геометрия в координатах мира. Камера никогда не меняет столкновения или запись повтора.
export function extension(r: Run) {
  if (r.planVersion < 4) return 0
  if (r.zone === 'street1') return r.route === 'R01' ? 336 : 448
  if (r.zone === 'street2') return r.route === 'R01' ? 216 : 312
  return r.zone === 'car' ? 448 : 0
}
export function camera(r: Run) {
  const size = extension(r)
  return size ? Math.round(clamp(r.extra.view ?? r.player.x - (r.zone === 'car' ? 188 : 150), -size, 0)) : 0
}
// Плавное слежение в тиках симуляции. Внутри окна камера остаётся совершенно неподвижной.
export function follow(r: Run) {
  const size = extension(r)
  if (!size) return
  const x = r.extra.view ?? camera(r)
  const anchor = r.zone === 'car' ? 188 : 150
  const d = r.player.x - anchor - x
  const error = d - clamp(d, -42, 42)
  r.extra.view = clamp(x + clamp(error * 0.15, -2.5, 2.5), -size, 0)
}
export const outdoors = (r: Run) =>
  r.zone === 'street1' || r.zone === 'street2' || (r.zone === 'bus' && !r.extra.busStart)
export const barrier = (r: Run) => (r.zone === 'street1' ? -84 : -46)
export const lowerDetour = (r: Run) => r.route !== 'R01' && r.schedule?.fastLane === 'lower'
export function detour(r: Run) {
  const x = barrier(r)
  return extension(r) > 0 && outdoors(r) && r.player.x < x + 53 && r.player.x > x - 132
}
export const passY = (r: Run) => (lowerDetour(r) ? 157 : 114)
export function aroundWorks(r: Run, p: Point) {
  const x = barrier(r)
  // Порог проверки и граница остановки совпадают, иначе следующий шаг снова входит в препятствие.
  if (Math.abs(p.x - x) >= 27) return
  const bottom = lowerDetour(r)
  if (bottom ? p.y >= 147 : p.y <= 125) return
  if (Math.abs(p.x - x) > 22) p.x = x + Math.sign(p.x - x) * 27
  else p.y = bottom ? 147 : 125
}

export function incline(r: Run) {
  if (r.planVersion < 4) return 0
  if (r.zone === 'exit' && r.route !== 'R01') return -1
  if (r.zone === 'escalator' && ['R02', 'R05', 'R07', 'R08'].includes(r.route)) return 1
  return 0
}
export const inclineGoal = (r: Run) => ({ x: r.player.x < 224 ? 192 : 256, y: incline(r) > 0 ? 173 : 100 })
// У последнего перегона своя длительность. Его нельзя делить на фиктивные остановки.
export function intermediateLeg(r: Run) {
  if (r.zone !== 'car' || r.mode === 'quick' || r.mode === 'tutorial') return false
  const stops = r.schedule?.service[r.index]?.stops
  return stops?.length ? legIndex(r) < stops.length - 1 : (legIndex(r) + 1) * stopInterval < doors(r)
}
export function inStation(r: Run) {
  return r.elapsed % stopInterval >= stopOpens && intermediateLeg(r)
}
// Для каждой двери один слот толпы освобождается, затем его занимает другой пассажир.
export function doorway(r: Run, a: Passenger) {
  if (!r.schedule || !intermediateLeg(r)) return 0
  const side = a.id === 5 || a.id === 6 ? 0 : r.planVersion >= 4 && (a.id === 7 || a.id === 8) ? -448 : null
  if (side === null) return 0
  return side + (a.id % 2 ? 131 : 331)
}
export function exchange(r: Run, a: Passenger) {
  const x = doorway(r, a)
  const t = r.elapsed % stopInterval
  if (!x || t < 382) return false
  const start = t < 582
  const leaving = t < 646
  const tx = start
    ? x + (a.id % 2 ? -4 : 4)
    : leaving
      ? x
      : x + clamp((t - 680) * 0.45, 0, 18) * (a.id % 2 ? -1 : 1)
  const ty = start
    ? 119
    : leaving
      ? Math.max(83, 119 - Math.max(0, t - 582) * 0.76)
      : Math.min(149, 83 + (t - 650) * 0.93)
  if (t === 646) {
    a.kind = (a.kind + 3 + (a.id % 5)) % 12
    a.mass = passengerMass(a.kind)
    a.offset = a.yielding = a.told = 0
    a.gait = a.turn = a.stride = 0
    a.facing = a.id % 2 ? 1 : -1
  }
  a.home.x = tx
  a.home.y = ty
  a.x += clamp(tx - a.x, -1.45, 1.45)
  a.y += clamp(ty - a.y, -1.12, 1.12)
  if (t === stopInterval - 1) {
    a.home.x = x + (a.id % 2 ? -32 : 27)
    a.home.y = 149
  }
  return true
}
export const exchanging = (r: Run, a: Passenger) => r.elapsed % stopInterval >= 382 && !!doorway(r, a)
export const busAge = (r: Run) => r.elapsed - r.extra.busStart
export const BUS_RIDE = 420
export const shortRide = (r: Run) => r.route === 'R04' && r.extra.fork === 2
export const busDestination = (r: Run) => (shortRide(r) ? 'Двор' : 'Метро')
export const rideLength = (r: Run) => (shortRide(r) ? 300 : BUS_RIDE)
export const busArrived = (r: Run) => busAge(r) >= rideLength(r) - 60
export const onBus = (r: Run) => r.zone === 'bus' && !!r.extra.busStart
export function sway(r: Run) {
  if (onBus(r)) {
    const t = busAge(r)
    return t < 60
      ? Math.sin((t * Math.PI) / 60)
      : t >= rideLength(r) - 120 && t < rideLength(r) - 60
        ? -Math.sin(((t - rideLength(r) + 120) * Math.PI) / 60)
        : 0
  }
  if (r.zone !== 'car' || r.mode === 'quick' || r.mode === 'tutorial' || r.elapsed >= doors(r)) return 0
  const t = r.elapsed % stopInterval
  return t >= stopOpens && t < stopOpens + 30
    ? -Math.sin(((t - stopOpens) * Math.PI) / 30)
    : t >= 600 && t < 624
      ? 0.38 * Math.sin(((t - 600) * Math.PI) / 24)
      : 0
}
