import { it, expect } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { fork, choose } from '../web/src/sim/forks'
import { context, instruction } from '../web/src/sim/goals'
import { idle, pole, runSchema } from '../web/src/sim/model'
import { bridgeSeconds } from '../web/src/sim/rules'
import { railTarget } from '../web/src/sim/rail-entry'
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
it('МЦД на улице не предлагает выбор, даже по клавишам. Все герои идут к контролёру', () => {
  for (const id of ['serega', 'baba', 'varya', 'rustam', 'lena', 'gena', 'kostya', 'tima'] as const) {
    const r = createRun('ranked', 25, 20, 1, id, undefined, '', 'R07')
    expect(fork(r)).toBeNull()
    expect(choose(r, 'forkA')).toBe(false)
    step(r, { ...idle, action: 'forkB' })
    expect(r.extra.fork).toBe(0)
    arrive(r, r.plan.indexOf('mcd'))
    expect(instruction(r)).toContain('контролёр')
    for (let n = 0; n < 160 && context(r) !== 'Показать билет'; n++) step(r, { x: 1, y: 0 })
    expect(context(r)).toBe('Показать билет')
  }
})
it('Контролёр проверяет билет 2 секунды, продолжает после загрузки и даёт один бонус за посадку', () => {
  let r = createRun('ranked', 25, 20, 1, 'varya', undefined, '', 'R07')
  arrive(r, r.plan.indexOf('mcd'))
  Object.assign(r.player, railTarget(r))
  for (let i = 0; i < 120; i++) {
    step(r, { x: 1, y: 0, action: 'Показать билет' })
    if (i === 1) expect(instruction(r)).toContain('2 с')
    if (i === 59) r = runSchema.parse(JSON.parse(JSON.stringify(r)))
    expect(r.extra.validated).toBe(i === 119)
  }
  expect(r.extra.fork).toBe(0)
  const before = r.tally.score
  Object.assign(r.player, { x: 340, y: 117 })
  r.elapsed = r.tick = 300
  step(r, { ...idle, action: 'Войти' })
  expect(r.zone).toBe('car')
  expect(r.tally.score).toBe(before + 40 + 15)
  arrive(r, r.plan.lastIndexOf('car'))
  expect(r.tally.score).toBe(before + 55)
  expect(r.player.x).toBe(141)
})
it('Нельзя обойти проверку через поезд, старый буфер и команду риска. МЦК сохраняет валидатор', () => {
  for (const action of ['Войти', 'Рискнуть']) {
    const r = createRun('ranked', 25, 20, 1, 'gena', undefined, '', 'R07')
    arrive(r, r.plan.indexOf('mcd'))
    Object.assign(r.player, { x: 340, y: 117 })
    r.elapsed = r.tick = 300
    r.buffer = 310
    expect(context(r)).not.toBe('Рискнуть')
    step(r, { ...idle, action })
    expect(r.zone).toBe('mcd')
    expect(r.buffer).toBe(0)
    expect(r.extra.risk).toBe(false)
  }
  const r = createRun('ranked', 25, 20, 1, 'gena', undefined, '', 'R06')
  arrive(r, r.plan.indexOf('mck'))
  Object.assign(r.player, { x: 172, y: 127 })
  step(r, { ...idle, action: 'Приложить' })
  expect(r.extra.validated).toBe(true)
})
it('Решение на первом поезде не переносит героя в хвост второго', () => {
  const r = trip('R06', 'car')
  r.extra.fork = 2
  r.extra.shortExit = true
  arrive(r, r.plan.lastIndexOf('car'))
  expect(r.player.x).toBe(141)
  expect(instruction(r)).not.toContain('Короткий выход')
})
