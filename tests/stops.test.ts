import { expect, it } from 'vitest'
import { arrive, createRun } from '../web/src/sim/plan'
import { inStation, doorway } from '../web/src/sim/space'
import { doors, doorOpen } from '../web/src/sim/model'
import { asForecast, lineStop } from '../web/src/sim/timetable'
import { routeIds } from '../web/src/content/catalog'

it('В каждом вагоне двери открываются только на станциях расписания', () => {
  const kinds = new Set<string>()
  for (const id of routeIds) {
    for (let seed = 21; seed <= 26; seed++) {
      const r = createRun('ranked', seed, 20, 1, 'gena', undefined, '', id)
      for (const [i, zone] of r.plan.entries()) {
        if (zone !== 'car') continue
        arrive(r, i)
        kinds.add(r.plan[i - 1]!)
        const stops = r.schedule!.service[i]!.stops
        const rider = r.people.find((a) => a.id === 5)!
        for (let j = 0; j < stops.length; j++) {
          r.elapsed = j * 720 + 600
          const middle = j < stops.length - 1
          expect(inStation(r)).toBe(middle)
          expect(!!doorway(r, rider)).toBe(middle)
          expect(lineStop(r)?.current).toBe(stops[j])
          expect(lineStop(r)?.left).toBe(middle ? stops.length - j - 1 : 1)
          expect(lineStop(r)?.destination).toBe(stops.at(-1))
          expect(doorOpen(r)).toBe(false)
        }
        r.elapsed = doors(r)
        expect(doorOpen(r)).toBe(true)
        expect(lineStop(r)?.left).toBe(0)
        expect(inStation(r)).toBe(false)
      }
    }
  }
  for (const type of ['platform', 'mcd', 'mck']) expect(kinds.has(type)).toBe(true)
})
it('Отсчёт до промежуточной остановки заканчивается с открытием дверей', () => {
  const r = createRun('ranked', 25, 20, 1, 'gena', undefined, '', 'R01')
  arrive(r, r.plan.indexOf('car'))
  r.elapsed = 569
  expect(lineStop(r)?.remaining).toBe(1)
  r.elapsed = 570
  expect(lineStop(r)?.remaining).toBe(0)
})

it('На выходных в парке и на даче та же погода, что на улице в тот же день', () => {
  for (let day = 1; day <= 40; day++) {
    const trip = createRun('ranked', 25, day, 1, 'gena', undefined, '', 'R01')
    for (const chapter of [1, 2]) {
      const weekend = createRun('weekend', 25, day, 1, 'gena', undefined, '', 'R01', chapter)
      expect(asForecast(weekend)).toEqual(asForecast(trip))
    }
  }
})
