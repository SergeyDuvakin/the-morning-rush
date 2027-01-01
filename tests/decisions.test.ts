import { it, expect } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { fork, choose } from '../web/src/sim/forks'
import { instruction } from '../web/src/sim/goals'
import { idle, pole, runSchema } from '../web/src/sim/model'
import { bridgeSeconds } from '../web/src/sim/rules'
import { stopOpens, stopInterval } from '../web/src/sim/timetable'
function trip(id: 'R04' | 'R06' | 'R08', z: 'car' | 'transfer' | 'bus') {
  const r = createRun('ranked', 25, 20, 1, 'varya', undefined, '', id)
  arrive(r, r.plan.indexOf(z))
  return r
}
it('У остановки выбор можно прочитать до посадки. Пешком остановка не засчитывается', () => {
  const r = trip('R04', 'bus')
  r.player.x = 241
  expect(fork(r)?.options[1]).toContain('2 с')
  expect(choose(r, 'forkB')).toBe(true)
  r.extra.waiting = 1
  step(r, idle)
  expect(r.zone).toBe('gate')
  expect(r.extra.fork).toBe(0)
})
it('На мосту цена видна до списания и за переход взимается один раз', () => {
  const r = trip('R08', 'transfer')
  r.extra.fork = 2
  expect(instruction(r)).toContain('−' + bridgeSeconds)
  r.player.x = 362
  const before = r.left
  step(r, idle)
  expect(r.zone).toBe('mck')
  step(r, idle)
  expect(r.left).toBe(before - bridgeSeconds * 60 - 2)
})
it('В правом вагоне короткий выход на МЦК требует вернуться влево', () => {
  const r = trip('R06', 'car')
  r.extra.fork = 2
  r.elapsed = 46
  expect(instruction(r)).toContain('←')
})
it('У поручня опора полсекунды до торможения оплачивается ровно один раз, прежний план и финал исключены', () => {
  for (const [age, hold, version, points] of [
    [stopOpens, 30, 8, 3],
    [stopOpens, 29, 8, 0],
    [stopOpens, 30, 7, 0],
    [stopOpens + stopInterval * 5, 30, 8, 0]
  ] as const) {
    const r = trip('R08', 'car')
    Object.assign(r.player, pole)
    r.comfort = 1
    r.hold = hold
    r.elapsed = r.tick = age
    r.planVersion = version
    const start = r.tally.score
    step(r, idle)
    step(r, idle)
    expect(r.tally.score - start).toBe(points)
    if (points) expect(runSchema.safeParse(r).success).toBe(true)
  }
})
it('МЦД проверяет билет 2 секунды, один бонус за весь маршрут. Валидатор работает сразу', () => {
  for (const n of [1, 2]) {
    let r = createRun('ranked', 25, 20, 1, 'varya', undefined, '', 'R07')
    r.extra.fork = n
    arrive(r, r.plan.indexOf('mcd'))
    Object.assign(r.player, n === 2 ? { x: 125, y: 162 } : { x: 172, y: 127 })
    step(r, { ...idle, action: 'Приложить' })
    expect(r.extra.validated).toBe(n === 1)
    if (n === 2) {
      expect(instruction(r)).toContain('2 с')
      r = runSchema.parse(r)
      for (let i = 1; i < 120; i++) step(r, { ...idle, action: 'Приложить' })
      expect(r.extra.validated).toBe(true)
    }
    const before = r.tally.score
    arrive(r, r.plan.indexOf('car'))
    const expected = before + (n === 2 ? 15 : 0)
    expect(r.tally.score).toBe(expected)
    arrive(r, r.plan.lastIndexOf('car'))
    expect(r.tally.score).toBe(expected)
    expect(r.player.x).toBe(141)
  }
})
it('Решение на первом поезде не переносит героя в хвост второго', () => {
  const r = trip('R06', 'car')
  r.extra.fork = 2
  r.extra.shortExit = true
  arrive(r, r.plan.lastIndexOf('car'))
  expect(r.player.x).toBe(141)
  expect(instruction(r)).not.toContain('Короткий выход')
})
