import { it, expect } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { idle, door, gate, runSchema, type Run } from '../web/src/sim/model'
import { crowd, populate } from '../web/src/sim/crowd'
import { step } from '../web/src/sim/step'
import { goal, context } from '../web/src/sim/goals'

const right = { x: 1, y: 0 }
function reach(r: Run, button: string) {
  const marker = r.zone === 'street2' ? { x: 341, y: 114 } : goal(r)
  for (let tick = 0; tick < 510; tick++) {
    step(r, { x: 1, y: 0.11 * Math.sin(tick) })
    if (r.player.x === marker.x && r.player.y === marker.y) break
  }
  expect(r.player, r.zone).toMatchObject({ ...marker, vx: 0, vy: 0 })
  expect(context(r)).toBe(button)
}
it('Удержание от старта до конца первого дня с отдельным нажатием каждой кнопки', () => {
  const r = createRun('ranked', 2612, 1, 1)
  for (const [zone, button] of [
    ['gate', 'Взять жетон'],
    ['gate', 'Жетон'],
    ['platform', 'Войти'],
    ['car', 'Выйти'],
    ['street2', 'В офис']
  ] as const) {
    for (let t = 0; t < 1000 && r.zone !== zone; t++) step(r, right)
    expect(r.zone).toBe(zone)
    while (r.extra.issuing) step(r, right)
    reach(r, button)
    if (zone === 'car' || zone === 'platform') {
      const at = r.schedule!.service[r.index]!.doorAt
      while (r.elapsed < at) step(r, right)
      expect(r.player).toMatchObject(door)
    }
    for (let k = 0; k < 40; k++) step(r, right)
    step(r, { ...right, action: button })
  }
  expect(r.status).toBe('office')
  expect(r.spent.tokens).toBe(1)
})
it('Толпа из 48 человек не сдвигает с кружка, отпускание и повторное движение позволяют уйти', () => {
  const r = createRun('ranked', 32, 1, 1)
  arrive(r, 3)
  reach(r, 'Войти')
  populate(r, 48)
  for (const a of r.people) Object.assign(a, { ...door, home: { ...door } })
  const copy = runSchema.parse(JSON.parse(JSON.stringify(r)))
  for (let t = 0; t < 300; t++) {
    step(copy, t < 120 ? right : idle)
    if (context(copy) !== 'Войти') throw Error('Кнопка мигнула на ' + t)
  }
  expect(copy.player).toMatchObject(door)
  for (let k = 0; k < 90; k++) step(copy, right)
  expect(copy.player.x).toBeGreaterThan(350)
  expect(context(copy)).toBe('Пропустите')
})
it('Явный поворот стика снимает остановку, опора держится до смены направления', () => {
  const r = createRun('ranked', 23, 2, 1)
  arrive(r, 1)
  reach(r, 'Взять жетон')
  for (let j = 0; j < 20; j++) step(r, { x: -1, y: 0 })
  expect(r.player.x).toBeLessThan(gate.x - 10)
  arrive(r, 4)
  step(r, { ...right, action: 'Держаться' })
  for (let j = 0; j < 45; j++) step(r, right)
  expect(r.tally.gripped).toBe(true)
  step(r, idle)
  step(r, right)
  expect(r.comfort).toBe(0)
})
it('После проверки билета контролёр отпускает без нового жеста, выход проходится насквозь', () => {
  const r = createRun('ranked', 881, 7, 1, 'serega', undefined, '', 'R07')
  arrive(r, r.plan.indexOf('mcd'))
  reach(r, 'Показать билет')
  step(r, { ...right, action: 'Показать билет' })
  for (let n = 1; n < 120; n++) step(r, right)
  expect(r.extra.validated).toBe(true)
  reach(r, 'Войти')
  const exit = createRun('ranked', 331, 7, 1)
  arrive(exit, 5)
  for (let j = 0; j < 400; j++) crowd(exit, right)
  expect(exit.player.x).toBeGreaterThan(370)
})

it('Дверь удерживает выбор в пределах трёх единиц, при возврате нужна полная зона', () => {
  const r = createRun('quick', 111, 1, 1)
  r.people = []
  Object.assign(r.player, { x: 345, y: 116 })
  step(r, idle)
  for (const x of [348, 346, 347]) {
    r.player.x = x
    step(r, idle)
    expect(context(r)).toBe('Выйти')
  }
  r.player.x = 349
  step(r, idle)
  r.player.x = 346
  step(r, idle)
  expect(context(r)).toBe('Пропустите')
})

it('Обучение проходит одним удержанием через просьбу, посадку и поручень', () => {
  const r = createRun('tutorial', 155, 1, 1)
  reach(r, 'Пропустите')
  step(r, { ...right, action: 'Пропустите' })
  expect(r.asked).toBe(true)
  reach(r, 'Войти')
  step(r, { ...right, action: 'Войти' })
  expect(r.zone).toBe('car')
  reach(r, 'Держаться')
  step(r, { ...right, action: 'Держаться' })
  for (let k = 0; k < 32; k++) step(r, right)
  expect(r.status).toBe('learned')
})
