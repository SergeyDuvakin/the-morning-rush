import { it, expect } from 'vitest'
import { green, traffic, phase } from '../web/src/sim/traffic'
import { createRun, restart, arrive } from '../web/src/sim/plan'
import { idle, runSchema, doors } from '../web/src/sim/model'
import { step } from '../web/src/sim/step'
import { planDay } from '../web/src/sim/timetable'
import { routeIds, routes } from '../web/src/content/catalog'

it('Зебра свободна на зелёный, машины не прыгают, интервалы полос безопасны', () => {
  for (let seed = 0; seed < 7; seed++) {
    const r = createRun('ranked', seed, 2, 1, 'serega', undefined, '', 'R02')
    const last = new Map<number, number>()
    for (let t = 0; t < 1800; t++) {
      r.elapsed = t
      const frame = traffic(r)
      for (const a of frame) {
        const y = last.get(a.id)
        if (y != null && ((a.y - y) * a.direction < -0.01 || Math.abs(a.y - y) > 2.6))
          throw Error('Разрыв ' + t)
        last.set(a.id, a.y)
        if (green(r) && a.y + 20 >= 117 && a.y - 20 <= 154) throw Error('На зебре ' + t)
        if (frame.some((b) => a.id !== b.id && a.lane === b.lane && Math.abs(a.y - b.y) < 44))
          throw Error('Столкновение ' + t)
      }
    }
    expect(last.size).toBeGreaterThan(6)
  }
})
it('Пока пешеход на зебре, машины стоят, затем снова едут', () => {
  const r = createRun('ranked', 99, 1, 1)
  r.people = []
  r.crossed = true
  r.player.x = 210
  r.elapsed = 599
  for (let i = 0; i < 180; i++) step(r, idle)
  expect(phase(r)).toBe(599)
  r.player.x = 283
  step(r, idle)
  expect(green(r)).toBe(false)
})
it('Расписания и повторы воспроизводимы, с корректными окнами и резервом', () => {
  for (const route of routeIds) {
    for (let seed = 0; seed < 200; seed++) {
      const schedule = planDay(route, seed + 1, seed)
      const { min, max } = routes[route]
      const archived = planDay(route, seed + 1, seed, 5)
      const cost = archived.service.reduce((n, x) => n + x.reference + x.wait, 0)
      if (archived.seconds < min || archived.seconds > max || cost * 1.15 > archived.seconds) throw Error(route)
      const floor = schedule.service.reduce((n, x) => n + x.minimum + x.wait, 0)
      if (schedule.seconds > max || floor * 1.15 > schedule.seconds) throw Error(route)
      if (route === 'R01' && schedule.seconds < min) throw Error(route)
      if (schedule.service.filter((x) => x.rush).length + (schedule.event !== 'none' ? 1 : 0) > 3)
        throw Error('Перегрузка')
    }
    const r = createRun('ranked', 61, 4, 1, 'serega', undefined, '', route)
    arrive(r, r.plan.indexOf('car'))
    expect(doors(r)).toBeGreaterThanOrEqual(1080)
    const copy = runSchema.parse(JSON.parse(JSON.stringify(r)))
    expect(restart(copy, 2).schedule).toEqual(r.schedule)
    copy.schedule!.service[0]!.wait++
    expect(runSchema.safeParse(copy).success).toBe(false)
  }
})
it('Продолжение старого дня не меняет лимит и время прибытия', () => {
  const r = createRun('ranked', 28, 6, 1, 'serega', undefined, '', 'R03')
  r.planVersion = 1
  delete r.schedule
  r.left = r.total = 233 * 60
  arrive(r, 4)
  const copy = runSchema.parse(r)
  expect(doors(copy)).toBe(1080)
  const again = restart(copy, 2, true)
  expect(again.total).toBe(r.total)
  expect(again.schedule).toBeUndefined()
})

import { busMotion, railMotion } from '../web/src/sim/city'
import { context } from '../web/src/sim/goals'
import { outcome } from '../web/src/domain/result'
import { command } from '../web/src/sim/bot'

it('Подъезд и отправление автобуса и поезда совпадают с посадкой и отсчётом', () => {
  for (const [motion, period] of [
    [busMotion, 480],
    [railMotion, 720]
  ] as const) {
    const r = createRun('ranked', 701, 5, 1)
    let last = motion(r)
    let openings = 0
    for (let t = 1; t < period * 3; t++) {
      r.elapsed = t
      const now = motion(r)
      if (t % period !== 0 && (now.shift < last.shift || now.shift - last.shift > 9))
        throw Error('Рывок на ' + t)
      if (now.open && now.shift !== 0) throw Error('Открыто на ходу')
      if (!last.open && now.wait !== last.wait - 1) throw Error('Отсчёт ' + t)
      if (now.open && !last.open) openings++
      last = now
    }
    expect(openings).toBe(3)
  }
})
it('Вход в автобус за шесть тактов, уход отменяет запрос', () => {
  for (const leave of [true, false]) {
    const r = createRun('ranked', 221, 4, 1, 'serega', undefined, '', 'R04')
    arrive(r, 1)
    r.elapsed = 189
    Object.assign(r.player, { x: 306, y: 117 })
    step(r, { ...idle, action: 'В автобус' })
    if (leave) r.player.x = 265
    for (let t = 0; t < 6; t++) step(r, idle)
    expect(r.zone).toBe('bus')
    expect(!!r.extra.busStart).toBe(!leave)
    if (!leave) {
      const ride = runSchema.parse(r)
      for (let t = 0; t < 421; t++) step(ride, idle)
      expect(ride.zone).toBe('gate')
    }
  }
})
it('На улице нет подбора. Уже заработанная в старом плане награда сохранена', () => {
  const r = createRun('ranked', 24, 6, 1, 'serega', undefined, '', 'R02')
  r.people = []
  r.crossed = true
  Object.assign(r.player, { x: 340, y: 162 })
  step(r, { ...idle, action: 'Подобрать' })
  const save = runSchema.parse(r)
  expect(context(save)).not.toBe('Подобрать')
  step(save, { ...idle, action: 'Подобрать' })
  expect(save.extra.found).toBe(0)
  save.planVersion = 4
  save.extra.found = 1
  save.status = 'late'
  expect(outcome(save).coins).toBe(0)
  save.status = 'office'
  const earned = outcome(save)
  save.extra.found = 0
  expect(earned.coins - outcome(save).coins).toBe(1)
  expect(earned.points - outcome(save).points).toBe(5)
  save.mode = 'practice'
  expect(outcome(save).coins).toBe(0)
})
it('У красного сигнала герой ждёт на тротуаре и удержание даёт один штраф за цикл', () => {
  const r = createRun('ranked', 103, 4, 1)
  Object.assign(r.player, { x: 166, y: 150 })
  expect(Math.abs(command(r).y)).toBeGreaterThan(0.14)
  for (let tick = 0; tick < 240; tick++) {
    step(r, { x: 1, y: 0 })
    if (r.player.x > 174) throw Error('Вышел на красный')
  }
  expect(r.penalties).toBe(180)
  for (let t = 0; t < 240; t++) step(r, { x: 1, y: 0 })
  expect(r.zone === 'gate' || r.player.x > 262).toBe(true)
})

it('Пока герой ждёт на тротуаре, пешеходы не блокируют новые циклы светофора', () => {
  const r = createRun('ranked', 36, 11, 1, 'serega', undefined, '', 'R08')
  let changes = 0
  for (let k = 0; k < 3200; k++) {
    const signal = green(r)
    step(r, idle)
    if (!green(r) && signal) changes++
    if (!green(r) && r.people.some((p) => p.x > 178 && p.x < 260)) throw Error('Пешеход на красный, такт ' + k)
  }
  expect(changes).toBeGreaterThanOrEqual(4)
})

it('Остановка на бордюре не удерживает зелёный, если герой остался на месте', () => {
  const r = createRun('ranked', 41, 1, 1)
  r.player.x = 174
  r.people = []
  r.elapsed = 598
  step(r, idle)
  step(r, idle)
  expect(r.crossed).toBe(false)
  expect(green(r)).toBe(false)
})
