import { it, expect } from 'vitest'
import { routeIds, routes, heroIds, fromIndex } from '../web/src/content/catalog'
import { fresh, unlock, selectRoute, buyHero, bonus, quickReward } from '../web/src/domain/profile'
import { settle, outcome } from '../web/src/domain/result'
import { migrate } from '../web/src/storage/migrate'
import { parseProfile } from '../web/src/storage/store'
import { createRun, restart, arrive } from '../web/src/sim/plan'
it('T02 T11 • one resolver for eight routes, exact thresholds', () => {
  expect(new Set(routeIds.map((id) => routes[id].idx)).size).toBe(8)
  expect(heroIds.length).toBe(8)
  for (const id of routeIds) {
    expect(fromIndex(routes[id].idx)).toBe(id)
    for (const key of ['days', 'points'] as const)
      for (const d of [-1, 0, 1]) {
        const p = fresh()
        p[key === 'days' ? 'days' : 'career'] = Math.max(0, routes[id][key] + d)
        unlock(p)
        expect(selectRoute(p, id)).toBe(id === 'R01' || d >= 0)
      }
  }
  const p = fresh()
  p.run = createRun('ranked', 7, 1, 1)
  p.open.push('R02')
  expect(selectRoute(p, 'R02')).toBe(false)
  expect(p.run).not.toBeNull()
  expect(selectRoute(p, 'R02', true)).toBe(true)
  expect(p.run).toBeNull()
})
it('T03 • career points and previous rights agree', () => {
  for (const career of [2449, 2450, 2816]) {
    const p = migrate(JSON.stringify({ v: 1, tbest: { 1: career } }))
    expect(p.owned.includes('baba')).toBe(career >= 2450)
  }
  const p = fresh()
  p.wallet.coins = 120
  expect(buyHero(p, 'varya')).toBe(true)
  expect(p.wallet.coins).toBe(75)
  buyHero(p, 'varya')
  expect(p.wallet.coins).toBe(75)
})
it('T04 T12 • settle once, practice, exact star boundary', () => {
  const p = fresh(),
    r = createRun('ranked', 0, 1, 1)
  p.run = r
  Object.assign(r.tally, { score: 280, bestComfort: 3, courtesy: 1, scandals: 1 })
  r.status = 'office'
  r.left = 1740
  expect(outcome(r)).toMatchObject({ points: 577, stars: 1, coins: 8 })
  r.left = 1800
  settle(p, r)
  settle(p, r)
  const practice = restart(r, 2, true)
  practice.status = 'office'
  settle(p, practice)
  expect(p).toMatchObject({ career: 580, days: 1, streak: 1, wallet: { coins: 34 } })
  const next = createRun('ranked', 3, 2, 3)
  next.status = 'office'
  p.run = next
  settle(p, next)
  expect(p.streak).toBe(2)
})
it('T13 • monotone calendar and five quick rewards', () => {
  const p = fresh()
  bonus(p, '2026-01-02')
  bonus(p, '2026-01-01')
  for (let a = 1; a <= 8; a++) {
    const r = createRun('quick', 0, 1, a)
    r.status = 'escaped'
    r.tick = 361
    quickReward(p, r)
    quickReward(p, r)
  }
  expect(p.wallet.coins).toBe(40)
})
it('T22 • migrate older builds, protect unknown, retain exact source', () => {
  for (const sv of [undefined, 1, 2, 3]) {
    const raw = JSON.stringify({
      v: 1,
      sv,
      career: 16,
      tbest: { 4: 1500 },
      streak: { n: 2 },
      routes: { cur: 2, days: 2 },
      dayN: 99,
      heroes: { owned: ['gena'] },
      unlockedBaba: true,
      hero: 'gena',
      wallet: { coins: 27, tokens: 0 },
      vol: { music: 43 },
      segSave: { idx: 2, seed: 1 },
      day: { seed: 1 }
    })
    const p = migrate(raw)
    expect(p).toEqual(migrate(raw))
    expect(parseProfile(p)).toEqual(p)
    expect(p).toMatchObject({
      career: 1500,
      days: 2,
      hero: 'gena',
      wallet: { coins: 27, tokens: 0 },
      route: 'R02',
      legacy: raw,
      migration: { issue: 'ambiguous' }
    })
  }
  expect(() => migrate('{"v":1,"sv":9}')).toThrow()
  expect(() => parseProfile({ ...fresh(), schema: 5 })).toThrow()
  const p = fresh()
  p.run = createRun('ranked', 1, 1, 1)
  arrive(p.run, 3)
  p.run.zone = 'car'
  expect(() => parseProfile(p)).toThrow()
})

import { catalog, catalogSchema } from './contracts/catalog'
import { scheduledPlans, currentPlan } from '../web/src/sim/rules'
import { timetableSchema, planDay } from '../web/src/sim/timetable'
import { exportProfile } from '../web/src/storage/store'
it('build catalog covers every route, outfit and valid branch', () => {
  expect(catalogSchema.parse(catalog)).toEqual(catalog)
  for (const damage of [
    (x: typeof catalog) => {
      x.routes.R02.idx = x.routes.R01.idx
    },
    (x: typeof catalog) => {
      x.routes.R03.min = x.routes.R03.max + 1
    },
    (x: typeof catalog) => {
      x.heroes.tima.price = -1
    },
    (x: typeof catalog) => {
      x.fit.gena.sleeve = 'blue'
    },
    (x: typeof catalog) => {
      x.journeys.R07.splice(1, 1)
    },
    (x: typeof catalog) => {
      x.choices.R01.zone = 'mck'
    },
    (x: typeof catalog) => {
      Object.assign(x.choices, { R07: x.choices.R01 })
    }
  ]) {
    const broken = structuredClone(catalog)
    damage(broken)
    expect(catalogSchema.safeParse(broken).success).toBe(false)
  }
})
it('each timetable covers every segment in every scheduled plan and season', () => {
  expect(currentPlan).toBe(scheduledPlans.at(-1))
  for (const route of routeIds)
    for (const version of scheduledPlans)
      for (const day of [1, 6, 11, 16]) {
        const schedule = timetableSchema.parse(planDay(route, day, 149, version))
        expect(schedule.service).toHaveLength(catalog.journeys[route].length)
        expect(schedule.seconds).toBeGreaterThan(0)
        for (const [i, leg] of schedule.service.entries())
          expect(leg.stops.length > 0).toBe(catalog.journeys[route][i] === 'car')
      }
})
it('export only a profile that can be imported, including an active trip', () => {
  const p = fresh()
  p.run = createRun('ranked', 11, 1, 1)
  expect(parseProfile(JSON.parse(exportProfile(p)))).toEqual(parseProfile(p))
  p.run.zone = 'car'
  expect(() => exportProfile(p)).toThrow()
})
