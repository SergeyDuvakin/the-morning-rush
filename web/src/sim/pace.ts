import { journeys } from '../content/catalog'
import type { RouteId } from '../content/catalog'
import type { Timetable } from './timetable'
import type { Run } from './model'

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
export function paceLimit(id: RouteId, schedule: Timetable, version = 5) {
  return (
    (version >= 5
      ? journeys[id].reduce((s, z) => s + (z === 'exit' || z === 'escalator' ? 3 : z === 'platform' ? 2 : 0), 0)
      : 0) +
    (version >= 4 ? activeSeconds : previous)[id] +
    schedule.service.reduce((s, stage) => s + (stage.stops.length ? stage.doorAt / 60 : 0), 0)
  )
}
export function paceResult(r: Run) {
  if (!r.schedule || r.planVersion < 3 || r.status !== 'office') return null
  const limit = paceLimit(r.route, r.schedule, r.planVersion)
  const time = Math.ceil((r.tick + r.penalties) / 60)
  return { time, limit, met: time <= limit }
}
