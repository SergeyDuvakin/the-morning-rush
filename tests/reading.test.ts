import { it, expect } from 'vitest'
import { step } from '../web/src/sim/step'
import { createRun, arrive } from '../web/src/sim/plan'
import { idle, door, doors, runSchema, desk } from '../web/src/sim/model'
import { context } from '../web/src/sim/goals'
function start() {
  const r = createRun('ranked', 25, 20, 1, 'gena', undefined, '', 'R08')
  arrive(r, r.plan.indexOf('platform'))
  Object.assign(r.player, door)
  r.people = []
  r.elapsed = doors(r)
  return r
}
it('У открытой двери 21 такт на чтение. Отход и сохранение не обнуляют расход', () => {
  const r = start()
  const t = r.elapsed
  expect(context(r)).toBe('Войти')
  for (let i = 0; i < 8; i++) step(r, idle)
  expect(r.left).toBe(r.total)
  expect(r.elapsed).toBe(t + 8)
  const saved = runSchema.parse(r)
  saved.player.x = 115
  step(saved, idle)
  Object.assign(saved.player, door)
  for (let i = 0; i < 21; i++) step(saved, idle)
  expect(saved.left).toBe(saved.total - 9)
  step(saved, { ...idle, action: 'Войти' })
  expect(saved.zone).toBe('car')
  expect(saved.left).toBe(saved.total - 10)
})
it('Закрытые двери, старая поездка и ожидание кассира по-прежнему стоят времени', () => {
  const r = start()
  r.elapsed -= 20
  step(r, idle)
  expect(r.left).toBe(r.total - 1)
  r.planVersion = 7
  r.elapsed = doors(r)
  step(r, idle)
  expect(r.left).toBe(r.total - 2)
  const s = start()
  arrive(s, s.plan.indexOf('gate'))
  s.people = []
  Object.assign(s.player, desk)
  step(s, { ...idle, action: context(s) })
  for (let i = 0; i < 107; i++) step(s, idle)
  expect(s.extra.issued).toBe(true)
  expect(s.left).toBe(s.total - 108)
})
it('На последнем такте доступен выход после чтения команды. Бездействие не бесконечно', () => {
  const r = start()
  r.left = 1
  for (let i = 0; i < 21; i++) step(r, idle)
  expect(r.status).toBe('active')
  step(r, idle)
  expect(r.status).toBe('late')
})
