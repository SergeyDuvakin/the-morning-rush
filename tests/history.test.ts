import { it, expect } from 'vitest'
import { createRun, arrive, restart } from '../web/src/sim/plan'
import { routeIds } from '../web/src/content/catalog'
import { planDay } from '../web/src/sim/timetable'
import { scheduledPlans } from '../web/src/sim/rules'
import { idle, runSchema } from '../web/src/sim/model'
import { step } from '../web/src/sim/step'

for (const v of [1, ...scheduledPlans] as const)
  it(
    'План ' + v + ' • четыре сезона, восемь маршрутов, продолжение и повтор',
    () => {
      for (const [i, id] of routeIds.entries())
        for (const day of [1, 7, 13, 19]) {
          const r = createRun('ranked', 101 + i, day, 1, 'gena', undefined, '', id)
          r.planVersion = v
          r.schedule = v === 1 ? undefined : planDay(id, day, r.seed, v)
          if (r.schedule) r.left = r.total = r.schedule.seconds * 60
          arrive(r, r.plan.indexOf('car'))
          for (let n = 0; n < 36; n++) step(r, { ...idle, x: 1 })
          const restored = runSchema.parse(JSON.parse(JSON.stringify(r)))
          for (let n = 0; n < 48; n++) {
            const input = { x: n < 32 ? 1 : 0, y: -0.2 }
            step(r, input)
            step(restored, input)
          }
          expect(restored).toEqual(r)
          const again = restart(restored, 2)
          expect(again.planVersion).toBe(v)
          expect(again.schedule).toEqual(r.schedule)
          expect(again.left).toBe(r.total)
          expect(again.extra.readTicks).toBeUndefined()
        }
    },
    15000
  )
