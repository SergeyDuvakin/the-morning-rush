import { it, expect } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { idle, runSchema, door } from '../web/src/sim/model'
import { fork } from '../web/src/sim/forks'
import { instruction } from '../web/src/sim/goals'
import { rideLength } from '../web/src/sim/space'
import { laneY } from '../web/src/sim/timetable'
import { cityGoal } from '../web/src/sim/city'
import { routeIds, type RouteId, type Zone } from '../web/src/content/catalog'
import { unlock, fresh } from '../web/src/domain/profile'
function at(route: RouteId, zone: Zone) {
  const r = createRun('ranked', 25, 20, 1, 'serega', undefined, '', route)
  arrive(r, r.plan.indexOf(zone))
  return r
}
it('Семь развилок сохраняются и не срабатывают второй раз. На МЦД один маршрут', () => {
  const zones: Zone[] = ['platform', 'street1', 'car', 'bus', 'street2', 'platform', 'street1', 'car']
  for (const [index, route] of routeIds.entries()) {
    if (route === 'R07') {
      const r = at(route, 'street1')
      expect(fork(r)).toBeNull()
      step(r, { ...idle, action: 'forkB' })
      expect(runSchema.parse(r).extra.fork).toBe(0)
      continue
    }
    const paths = [1, 2].map((n) => {
      const r = at(route, zones[index]!)
      if (r.zone === 'car') r.elapsed = 246
      if (r.zone === 'bus') {
        r.elapsed = 32
        r.extra.busStart = 1
      }
      expect(fork(r)?.options).toHaveLength(2)
      step(r, { ...idle, action: n === 1 ? 'forkA' : 'forkB' })
      const restored = runSchema.parse(JSON.parse(JSON.stringify(r)))
      expect(fork(restored)).toBeNull()
      step(restored, { ...idle, action: 'forkA' })
      expect(restored.extra.fork).toBe(n)
      if (route === 'R04') return rideLength(restored)
      if (route === 'R08') {
        arrive(restored, restored.plan.indexOf('transfer'))
        restored.player.x = 362
        step(restored, idle)
        return restored.zone
      }
      const next = restored.plan[restored.index + 1]!
      arrive(restored, restored.index + 1)
      if (route === 'R05') restored.extra.pass = true
      return next === 'transfer' ? laneY(restored) : route === 'R05' ? cityGoal(restored) : restored.player.x
    })
    expect(paths[0], route).not.toEqual(paths[1])
  }
})
it('Торможение и выход в автобусе видны без звука на обеих остановках', () => {
  for (const route of [1, 2]) {
    const r = at('R04', 'bus')
    r.extra.busStart = 1
    r.extra.fork = route
    r.elapsed = 1 + rideLength(r) - 180
    expect(instruction(r)).toContain('Тормозим')
    expect(step(r, idle).some((e) => e.cue === 'alarm')).toBe(true)
    r.elapsed = 1 + rideLength(r) - 60
    expect(instruction(r)).toContain('выходим')
    expect(step(r, idle).some((e) => e.cue === 'door')).toBe(true)
  }
})
it('Путь у задней двери меняет вход в переход. Нельзя получить короткий путь из другого вагона', () => {
  for (const dx of [-448, 0]) {
    const r = at('R06', 'car')
    r.people = []
    r.extra.fork = 2
    r.elapsed = r.schedule!.service[r.index]!.doorAt + 2
    Object.assign(r.player, door, { x: door.x + dx })
    step(r, { ...idle, action: 'Выйти' })
    expect(r.zone).toBe('transfer')
    expect(r.player.x).toBe(dx === 0 ? 82 : 240)
  }
})
it('Бесплатное открытие Вари при 980 очках. Уже открытый герой остаётся доступным', () => {
  const p = fresh()
  p.career = 979
  unlock(p)
  expect(p.owned).not.toContain('varya')
  p.career = 980
  unlock(p)
  expect(p.owned).toContain('varya')
  p.career = 0
  unlock(p)
  expect(p.owned).toContain('varya')
})
it('Текст о выходе не меняет направления на границе вагонов', () => {
  for (const id of ['R01', 'R06', 'R07'] as const) {
    const r = at(id, 'car')
    arrive(r, id === 'R06' ? r.plan.lastIndexOf('car') : r.plan.indexOf('car'))
    r.elapsed = 88
    r.extra.charged = true
    r.player.x = 2
    const hint = instruction(r)
    expect(hint).toContain('№ 2')
    r.player.x = -2
    expect(instruction(r)).toEqual(hint)
  }
})
