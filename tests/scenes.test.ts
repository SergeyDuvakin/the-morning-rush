import { paceLimit, paceResult } from '../web/src/sim/pace'
import { outcome } from '../web/src/domain/result'
import { it, expect } from 'vitest'
import { createRun, arrive, restart } from '../web/src/sim/plan'
import {
  idle,
  door,
  gate,
  desk,
  seat,
  pole,
  runSchema,
  doorOpen,
  doors,
  boardingTicks
} from '../web/src/sim/model'
import { goal, context, ready, highlight } from '../web/src/sim/goals'
import { step } from '../web/src/sim/step'
import { green, waitingAtLight } from '../web/src/sim/traffic'
import { populate, push } from '../web/src/sim/crowd'
import { planDay } from '../web/src/sim/timetable'
import { routeIds } from '../web/src/content/catalog'

it('Касса · один оплаченный жетон или 5 монет, 108 тактов, сохранение во время выдачи', () => {
  for (const tokens of [0, 2]) {
    const r = createRun('ranked', 25, 1, 1, 'serega', { tokens, coins: 5, rides: 0, unlim: '', debt: 0 })
    arrive(r, 1)
    r.people = []
    expect(goal(r)).toEqual(desk)
    Object.assign(r.player, gate)
    step(r, { ...idle, action: 'Жетон' })
    expect(r.paid).toBe(false)
    Object.assign(r.player, { x: desk.x - 14, y: desk.y + 4 })
    const label = tokens ? 'Взять жетон' : 'Купить · 5'
    expect(context(r)).toBe(label)
    const before = r.left
    for (let i = 0; i < 54; i++) step(r, { x: 1, y: 0, action: label })
    const copy = runSchema.parse(JSON.parse(JSON.stringify(r)))
    expect(copy.player).toMatchObject(desk)
    expect(copy.spent.coins).toBe(0)
    expect(highlight(copy, context(copy))).toBe('wait')
    for (let i = 0; i < 53; i++) step(copy, { ...idle, action: label })
    expect(copy.extra.issued).toBe(false)
    step(copy, idle)
    expect(copy.left).toBe(before - 108)
    expect(copy.extra.issued).toBe(true)
    expect(goal(copy)).toEqual(gate)
    expect(copy.spent.coins).toBe(tokens ? 0 : 5)
    const restored = runSchema.parse(copy)
    step(restored, { ...idle, action: label })
    Object.assign(restored.player, gate)
    for (let i = 0; i < 3; i++) step(restored, { ...idle, action: 'Жетон' })
    expect(restored.spent).toMatchObject({ tokens: tokens ? 1 : 0, coins: tokens ? 0 : 5, debt: 0 })
    expect(restored.paid).toBe(true)
    expect(restart(restored, 2).extra.issued).toBe(false)
  }
})
it('Проездной и безлимит обходят кассу. В старом плане сохраняются старые правила.', () => {
  for (const pass of [1, 2, 3]) {
    const r = createRun('ranked', 21, 1, 1, 'serega', undefined, '2026-12-27')
    arrive(r, 1)
    if (pass === 1) r.initial.rides = 2
    if (pass === 2) r.initial.unlim = r.passDate
    if (pass === 3) {
      r.planVersion = 2
      r.schedule = planDay(r.route, r.dayId, r.seed, 2)
      Reflect.deleteProperty(r.extra, 'counter')
    }
    const copy = runSchema.parse(r)
    expect(goal(copy)).toEqual(gate)
    Object.assign(copy.player, gate)
    step(copy, { ...idle, action: context(copy) })
    expect(copy.paid).toBe(true)
    expect(copy.spent.rides).toBe(pass === 1 ? 1 : 0)
    expect(copy.spent.tokens).toBe(pass === 3 ? 1 : 0)
  }
})
it('Сиденье и поручень · точка посадки, удержание, уступка, возвращение в проход', () => {
  for (const [target, label, rank] of [
    [seat, 'Сесть', 3],
    [pole, 'Держаться', 1]
  ] as const) {
    const r = createRun('ranked', 1, 1, 1)
    arrive(r, 4)
    r.elapsed = 390
    Object.assign(r.player, { x: target.x + 8, y: target.y + 14 })
    expect(context(r)).toBe(label)
    step(r, { ...idle, action: label })
    for (let i = 0; i < 36; i++) step(r, idle)
    expect(r.player).toMatchObject({ ...target, vx: 0, vy: 0 })
    expect(r.comfort).toBe(rank)
    if (rank === 3) {
      step(r, { ...idle, action: 'Уступить' })
      expect(r.player.y).toBeGreaterThan(seat.y + 16)
      expect(ready(r)).toBe(false)
      expect(r.tally.bestComfort).toBe(3)
    }
  }
})
it('Светофор · толчки с обеих сторон, неподвижная очередь и смена фаз в толпе', () => {
  for (const seed of [0, 2, 4, 6]) {
    const r = createRun('ranked', seed, 9, 1, 'gena', undefined, '', 'R08')
    populate(r, 48)
    const p = r.people[0]!
    for (const d of [1, -1]) {
      const x = d === 1 ? 165 : 271
      Object.assign(r.player, { x: x - d * 9, y: 134, dir: d })
      Object.assign(p, { x, y: 134, home: { x, y: 134 }, lane: d })
      r.cool = 0
      expect(push(r)).toBe(true)
      expect(waitingAtLight(r, p)).toBe(true)
      expect(p.x <= 166 || p.x >= 270).toBe(true)
    }
    Object.assign(r.player, { x: 72, y: 158 })
    let changes = 0
    for (let i = 0; i < 1800; i++) {
      const was = green(r)
      step(r, { ...idle, push: i % 29 === 0 })
      if (was && !green(r)) changes++
      if (!green(r) && r.people.some((a) => a.x > 166 && a.x < 270))
        throw Error('На красный ' + seed + ' / ' + i)
    }
    expect(changes).toBeGreaterThan(0)
  }
})
it('Окна посадки · индикация и разрешение меняются на одном такте на всех линиях', () => {
  for (const route of routeIds) {
    const r = createRun('ranked', 63, 8, 1, 'serega', undefined, '', route)
    arrive(r, r.plan.indexOf('platform'))
    Object.assign(r.player, door)
    const at = doors(r),
      duration = boardingTicks(r)
    expect(duration).toBeGreaterThanOrEqual(300)
    for (const offset of [-1, 0, duration - 1, duration, 719, 720]) {
      r.elapsed = at + offset
      const open = offset === 0 || offset === duration - 1 || offset === 720
      expect(doorOpen(r)).toBe(open)
      expect(highlight(r, context(r))).toBe(open ? 'ready' : 'wait')
    }
  }
})
it('Пакет и рассада не возвращаются после сохранения', () => {
  for (const chapter of [0, 1]) {
    const r = createRun('weekend', 31, 5, 1, 'serega', undefined, '', 'R01', chapter)
    const spot = goal(r)
    Object.assign(r.player, spot)
    const act = context(r)
    expect(act).toBe(chapter ? 'Рассада' : 'В корзину')
    step(r, { ...idle, action: act })
    const saved = runSchema.parse(r)
    expect(saved.extra.taken).toBe(true)
    expect(context(saved)).not.toBe(act)
    expect(goal(saved).x).toBeGreaterThan(350)
  }
})
it('Личная цель включает каждый перегон и штрафы без изменения награды', () => {
  const r = createRun('ranked', 89, 20, 1, 'serega', undefined, '', 'R08')
  r.status = 'office'
  const old = paceLimit(r.route, r.schedule!, 5)
  expect(old - paceLimit(r.route, r.schedule!, 4)).toBe(21)
  expect(old - paceLimit(r.route, r.schedule!, 3)).toBe(30)
  expect(old).toBe(108 + r.schedule!.service.reduce((sum, s, i) => sum + (r.plan[i] === 'car' ? s.wait : 0), 0))
  const limit = paceLimit(r.route, r.schedule!)
  expect(limit).toBe(Math.min(r.schedule!.seconds - 1, old + 9))
  r.tick = limit * 60 - 120
  r.penalties = 120
  expect(paceResult(r)?.met).toBe(true)
  const result = outcome(r)
  r.tick++
  expect(paceResult(r)?.met).toBe(false)
  expect(outcome(r)).toEqual(result)
})
