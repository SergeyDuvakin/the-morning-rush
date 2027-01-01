import type { RouteId } from '../content/catalog'
import type { Timetable } from './timetable'
import type { Run } from './model'
import { currentPlan, bridgeSeconds } from './rules'

// Время на пересадки и действия. Вынужденную поездку до своей станции прибавляем отдельно.
const previous: Record<RouteId, number> = {
  R01: 38,
  R02: 40,
  R03: 54,
  R04: 45,
  R05: 49,
  R06: 53,
  R07: 54,
  R08: 78
}
const activeSeconds: Record<RouteId, number> = {
  R01: 40,
  R02: 45,
  R03: 59,
  R04: 56,
  R05: 51,
  R06: 56,
  R07: 57,
  R08: 87
}
// Калибровка по времени вне обязательных перегонов на двух сериях по 100 дней.
// Пятый план учитывает медленный ряд и перестроение под нагрузкой на обоих уклонах.
const commute: Record<RouteId, number> = {
  R01: 48,
  R02: 64,
  R03: 73,
  R04: 68,
  R05: 71,
  R06: 68,
  R07: 76,
  R08: 108
}
const rush: Record<RouteId, number> = {
  R01: 41,
  R02: 73,
  R03: 76,
  R04: 71,
  R05: 79,
  R06: 72,
  R07: 85,
  R08: 117
}
export function paceLimit(id: RouteId, schedule: Timetable, version: number = currentPlan) {
  const ride = schedule.service.reduce((s, stage) => s + (stage.stops.length ? stage.doorAt / 60 : 0), 0)
  if (version >= 6) return Math.min(schedule.seconds - 1, ride + rush[id])
  const limits = version >= 5 ? commute : version === 4 ? activeSeconds : previous
  return limits[id] + ride
}
export function paceResult(r: Run) {
  if (!r.schedule || r.planVersion < 3 || r.status !== 'office') return null
  const limit = paceLimit(r.route, r.schedule, r.planVersion)
  const time = Math.ceil(
    (r.tick -
      (r.extra.readTicks ?? 0) +
      r.penalties +
      (r.route === 'R08' && r.extra.fork === 2 && r.index > r.plan.indexOf('transfer')
        ? bridgeSeconds * 60
        : 0)) /
      60
  )
  return { time, limit, met: time <= limit }
}
