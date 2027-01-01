import { it, expect } from 'vitest'
import { heroIds, routeIds, journeys, outings } from '../web/src/content/catalog'
import { fresh, unlock } from '../web/src/domain/profile'
import { weekendPending, closeWeekend, collect } from '../web/src/domain/week'
import { settle } from '../web/src/domain/result'
import { step } from '../web/src/sim/step'
import { command } from '../web/src/sim/bot'
import { createRun, arrive } from '../web/src/sim/plan'
import { idle, runSchema, type Run } from '../web/src/sim/model'
import { context } from '../web/src/sim/goals'
import { parseProfile } from '../web/src/storage/store'
function finish(r: Run) {
  let last = -1
  while (r.status === 'active' && r.tick < 27000) {
    if (r.index !== last) {
      expect(runSchema.parse(r).zone).toBe(r.zone)
      last = r.index
    }
    step(r, command(r))
  }
  return r.status
}
// Один профиль проходит всю неделю и выходные последовательно, без разрыва цепочки наград.
it('T02 T25 • all zones of eight journeys with checkpoints, every hero', { timeout: 20000 }, () => {
  const p = fresh()
  p.career = 50000
  p.weekendDone = true
  unlock(p)
  for (const [i, id] of routeIds.entries()) {
    if (weekendPending(p)) closeWeekend(p, 3)
    p.route = id
    p.hero = heroIds[i]!
    const r = createRun('ranked', 8076 + i, p.days + 1, i + 1, p.hero, p.wallet, p.daily, id)
    expect(r.plan).toEqual(journeys[id])
    p.run = r
    expect(finish(r), id + ' / ' + r.zone).toBe('office')
    settle(p, r)
    expect(parseProfile(p).days).toBe(i + 1)
  }
})
it('T24 • week, three outings, no double credit, sleep and ten souvenirs', () => {
  const p = fresh()
  p.days = 5
  p.streak = p.bestStreak = 5
  expect(weekendPending(p)).toBe(true)
  closeWeekend(p, 3)
  expect(p.owned).not.toContain('tima')
  for (let n = 0; n < outings.length; n++) {
    p.days += 5
    const r = createRun('weekend', 99, p.days, 1, 'serega', p.wallet, '', 'R01', n)
    p.week.run = r
    expect(finish(r)).toBe('office')
    expect(closeWeekend(p, n)).toBe(true)
    expect(closeWeekend(p, n)).toBe(false)
  }
  expect(p.owned).toContain('tima')
  expect(p.streak).toBe(5)
  const r = createRun('ranked', 99, 1, 1)
  r.extra.coffee = r.extra.risk = true
  for (let i = 0; i < 20; i++) collect(p, r)
  expect(new Set(p.week.owned).size).toBe(10)
})
it('T25 • each lesson has a finish independent of career', () => {
  for (let chapter = 0; chapter < 4; chapter++) {
    const r = createRun('tutorial', 12, 1, 1, 'serega', undefined, '', 'R01', chapter)
    expect(finish(r), r.zone).toBe('learned')
  }
})
it('T13 • no money and duplicate gates', () => {
  const r = createRun('ranked', 50, 1, 1, 'serega', { coins: 0, tokens: 0, rides: 0, unlim: '', debt: 0 })
  arrive(r, 1)
  r.people = []
  r.player.x = 243
  const pay = { ...idle, action: context(r) }
  step(r, pay)
  step(r, pay)
  expect(r.spent.debt).toBe(1)
  expect(r.penalties).toBe(900)
})
it('T14 • courtesy preserves best comfort, boarding a second train resets current comfort', () => {
  const r = createRun('ranked', 14, 3, 1, 'varya', undefined, '', 'R03')
  arrive(r, 4)
  r.people = []
  r.elapsed = 376
  r.player.x = 215
  r.player.y = 112
  step(r, { ...idle, action: 'Сесть' })
  for (let i = 0; i < 30; i++) step(r, idle)
  step(r, { ...idle, action: 'Уступить' })
  expect(r.tally.bestComfort).toBe(3)
  expect(r.tally.courtesy).toBe(1)
  arrive(r, 7)
  expect(r.comfort).toBe(0)
  expect(r.seatGiven).toBe(false)
})
it('T13 • stairs, lift and validation', () => {
  for (const useLift of [true, false]) {
    const r = createRun('ranked', 257, 6, 9, 'serega', undefined, '', 'R08')
    arrive(r, r.plan.indexOf('office'))
    r.people = []
    r.player.x = 152
    step(r, { ...idle, action: 'Пропуск' })
    r.player.x = 302
    r.player.y = useLift ? 112 : 158
    r.elapsed = 410
    step(r, { ...idle, action: context(r) })
    if (!useLift) for (let i = 0; i < 550; i++) step(r, { x: 1, y: 0 })
    expect(r.status).toBe('office')
  }
})
