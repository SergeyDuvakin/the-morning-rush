import { z } from 'zod'
import { currentPlan, type ScheduledPlan } from './rules'
import { journeys, routes, routeNumber, station, type Zone, type RouteId } from '../content/catalog'
type Run = {
  schedule?: Timetable | undefined
  dayId: number
  index: number
  elapsed: number
  mode: string
  zone: Zone
}

// Вся случайность дня выбирается до поездки. Смена картинки, частоты кадров и времени устройства её не меняет.
export const weatherFor = (day: number) =>
  day < 3 ? 'Ясно' : day % 5 === 4 ? 'Дождь' : day % 7 === 0 ? 'Гололёд' : 'Ясно'
const climate = [
  'Ясно',
  'Ветер',
  'Туман',
  'Дождь',
  'Ясно',
  'Ясно',
  'Ветер',
  'Ясно',
  'Дождь',
  'Ясно',
  'Туман',
  'Ветер',
  'Ясно',
  'Дождь',
  'Ветер',
  'Снег',
  'Ясно',
  'Снег',
  'Гололёд',
  'Снег'
] as const
const dailyForecast = (day: number) => climate[dayIndex(day)]!
const seasons = ['Весна', 'Лето', 'Осень', 'Зима'] as const
const dayIndex = (day: number) => Math.max(0, day - 1) % climate.length
export const season = (day: number) => seasons[Math.floor(dayIndex(day) / 5)]!
const stops = [
  'Будильная',
  'Подушечная',
  'Зевково',
  'Кофейная',
  'Сонная',
  'Пересадочная',
  'Планёрная',
  'Кольцевая'
] as const
const stopSchema = z.enum(stops)
const seconds = z.int().min(0).max(600)
export const timetableSchema = z.object({
  seconds: seconds,
  forecast: z.enum(['Ясно', 'Дождь', 'Гололёд', 'Снег', 'Ветер', 'Туман']),
  news: z.enum(['peak', 'rush', 'alley', 'meeting', 'clear', 'works', 'quiet']),
  event: z.enum(['market', 'couriers', 'roadwork', 'pigeons', 'none']),
  fastLane: z.enum(['upper', 'lower']),
  tries: z.int().min(0).max(8),
  service: z
    .array(
      z.object({
        stops: z.array(stopSchema).max(5),
        doorAt: z.int().min(0).max(4500),
        rush: z.boolean(),
        reference: seconds,
        minimum: seconds,
        wait: seconds
      })
    )
    .min(1)
    .max(30)
})
export type Timetable = z.infer<typeof timetableSchema>
const base: Record<Zone, [number, number, number]> = {
  street1: [4, 7, 3],
  street2: [3, 5, 0],
  gate: [3, 5, 0],
  escalator: [3, 4, 0],
  platform: [3, 5, 1],
  car: [0, 0, 18],
  bus: [3, 5, 1],
  office: [3, 5, 2],
  transfer: [4, 6, 0],
  exit: [3, 4, 0],
  mck: [3, 5, 1],
  mcd: [3, 5, 1],
  shop: [3, 6, 0],
  park: [3, 6, 0],
  garden: [3, 6, 0]
}
const events = ['market', 'couriers', 'roadwork', 'pigeons'] as const
// Секунды вне оплаченного расписанием движения поездов. Два контрольных набора и пять типов утра.
const active: Record<RouteId, number> = {
  R01: 120,
  R02: 74,
  R03: 76,
  R04: 71,
  R05: 79,
  R06: 71,
  R07: 84,
  R08: 115
}
const reserveByMorning = [21, 6, 0, 2, 9] as const
export function allowance(id: RouteId, day: number, version: ScheduledPlan = currentPlan) {
  const age = Math.max(0, day - routes[id].days - 1)
  const index = age % reserveByMorning.length
  return version >= 7 && id !== 'R01' && index === 2 ? 2 : reserveByMorning[index]!
}
export function planDay(
  route: RouteId,
  day: number,
  seed: number,
  version: ScheduledPlan = currentPlan
): Timetable {
  const n = routeNumber(route),
    path = journeys[route],
    budget = routes[route]
  const forecast = version >= 5 ? dailyForecast(day) : weatherFor(day)
  const news =
    day < 2
      ? 'clear'
      : day >= 4 && day % 5 === 3
        ? 'meeting'
        : day % 5 === 2
          ? 'alley'
          : day < 4
            ? 'clear'
            : day % 5 === 1
              ? 'peak'
              : day % 5 === 0
                ? 'quiet'
                : forecast === 'Ясно'
                  ? 'works'
                  : 'rush'
  // Разные пары сцен для соседних дней. В день обучения нет тяжёлых событий.
  const event = day < 2 || n === 1 ? 'none' : events[2 * (day % 2) + ((seed >>> 3) % 2)]!
  const reserve = n === 1 ? 1.25 : n <= 4 ? 1.2 : 1.15
  for (let tries = 1; tries <= 9; tries++) {
    const fallback = tries === 9
    let value = (seed ^ Math.imul(day, 65537) ^ Math.imul(n, 0x71a1) ^ Math.imul(tries, 0x9e3779b9)) >>> 0
    const choice = (limit: number) => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0
      return fallback ? 0 : Math.floor((limit * value) / 4294967296)
    }
    let heavy = event === 'none' ? 0 : 1
    const service = path.map((zone, index) => {
      const [minimum, reference, delay] =
        version >= 5 && (zone === 'escalator' || zone === 'exit')
          ? ([4, 7, 0] as const)
          : version >= 5 && zone === 'platform'
            ? ([3, 7, 1] as const)
            : version >= 3 && zone === 'gate'
              ? ([5, 7, 0] as const)
              : version >= 4 && zone === 'street1'
                ? ([8, 14, 3] as const)
                : version >= 4 && zone === 'street2'
                  ? ([6, 10, 0] as const)
                  : version >= 4 && zone === 'bus'
                    ? ([3, 12, 2] as const)
                    : base[zone]
      const rail = zone === 'car'
      const rush = !fallback && heavy < 3 && n > 1 && rail && choice(3) !== 0
      if (rush) heavy++
      const count =
        rail && version >= 4 && n === 1 ? 1 : rail && n > 1 && !fallback ? 1 + choice(n < 5 ? 2 : 3) : 0
      const first = choice(4)
      const line: Timetable['service'][number]['stops'] = []
      if (rail) {
        for (let i = 0; i < count; i++) line.push(stops[(first + i) % 4]!)
        line.push(stopSchema.parse(station(path, index)))
      }
      const wait = rail
        ? 18 + (count * stopInterval) / 60
        : zone === 'platform' && n > 1
          ? delay + choice(4)
          : delay
      const doorAt = rail ? wait * 60 : zone === 'platform' ? (reference + wait) * 60 : 0
      return { minimum, reference, wait, rush, doorAt, stops: line }
    })
    const needed = Math.ceil(service.reduce((s, x) => s + x.reference + x.wait, 0) * reserve)
    if (needed > budget.max && !fallback) continue
    if (needed > budget.max) throw Error('Невыполнимый запасной план')
    // Сохраняем прежний генератор и бюджет для продолжения планов 1–5.
    const scheduled = service.reduce((total, stage) => total + (stage.stops.length ? stage.wait : 0), 0)
    const minimum = service.reduce((total, stage) => total + stage.minimum + stage.wait, 0)
    const timed = Math.max(
      Math.ceil(minimum * reserve),
      scheduled + active[route] + allowance(route, day, version)
    )
    return {
      forecast,
      news,
      event: fallback ? 'none' : event,
      fastLane: choice(2) ? 'lower' : 'upper',
      seconds: version < 6 || n === 1 ? Math.max(budget.min, needed) : timed,
      tries: fallback ? 0 : tries,
      service
    }
  }
  throw Error('Нет подходящего плана')
}
// Интервал включает посадку. До открытия дверей отсчитываем только ход поезда.
export const stopInterval = 12 * 60
export const stopOpens = 570
export const legIndex = (r: Run) => Math.floor(r.elapsed / stopInterval)
export function lineStop(r: Run) {
  const service = r.schedule?.service[r.index]
  if (!service?.stops.length) return null
  const index = Math.min(service.stops.length - 1, legIndex(r))
  const final = index === service.stops.length - 1
  const opens = final ? service.doorAt : index * stopInterval + stopOpens
  return {
    index,
    names: service.stops,
    current: service.stops[index]!,
    final,
    destination: service.stops[service.stops.length - 1]!,
    left: service.stops.length - index - Number(r.elapsed >= opens),
    remaining: Math.max(0, Math.ceil((opens - r.elapsed) / 60))
  }
}
export const asForecast = (r: Run) =>
  r.schedule?.forecast ?? (r.mode === 'weekend' ? dailyForecast(r.dayId) : weatherFor(r.dayId))
export const laneY = (r: Run & { planVersion: number; route: RouteId; extra: { fork: number } }) =>
  (r.planVersion >= 6 && r.route === 'R03' ? r.extra.fork === 2 : r.schedule?.fastLane === 'lower') ? 157 : 110
export function nextBeat(r: Run) {
  if (r.mode === 'quick' || r.mode === 'tutorial' || r.zone !== 'car') return false
  return r.elapsed % stopInterval === stopOpens
}
export function serviceHint(r: Run) {
  const current = lineStop(r)
  if (!current || current.final) return ''
  const time = r.elapsed % stopInterval
  if (time >= stopOpens) return '«' + current.current + '» · дай выйти'
  if (time < 152 && current.index > 0) return 'Дальше «' + current.current + '» · ' + current.remaining + ' с'
  return ''
}
