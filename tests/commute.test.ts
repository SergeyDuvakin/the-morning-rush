import { it, expect } from 'vitest'
import { step } from '../web/src/sim/step'
import { arrive, createRun } from '../web/src/sim/plan'
import { populate } from '../web/src/sim/crowd'
import { context } from '../web/src/sim/goals'
import { idle, seat, pole, door, runSchema, type Run } from '../web/src/sim/model'
import { heroIds, type Zone } from '../web/src/content/catalog'
import { camera, incline, extension } from '../web/src/sim/space'
import { season, planDay } from '../web/src/sim/timetable'
import { encounter } from '../web/src/sim/encounters'
import { ahead } from '../web/src/sim/steps'
function scene(zone: Zone, day = 8) {
  const r = createRun('ranked', 25, day, 1, 'serega', undefined, '', 'R08')
  arrive(r, r.plan.indexOf(zone))
  return r
}
it('Камера удерживает горизонт при смене направления, в том числе после перезапуска', () => {
  const r = scene('street1')
  r.people = []
  for (let i = 0; i < 158; i++) step(r, { x: 1, y: 0 })
  const frames: number[] = []
  for (let i = 0; i < 300; i++) {
    step(r, { x: i % 24 < 12 ? 1 : -1, y: 0 })
    if (i >= 36) frames.push(camera(r))
  }
  expect(Math.max(...frames) - Math.min(...frames)).toBeLessThanOrEqual(2)
  expect(frames.filter((x, i) => i && frames[i - 1] !== x).length).toBeLessThanOrEqual(3)
  expect(camera(runSchema.parse(r))).toBe(camera(r))
})
it('Самокат не переносит через квартал при ударе в отрицательных координатах', () => {
  const r = scene('street2')
  r.people = []
  r.elapsed = 215
  r.player.x = 476 - 3.2 * (215 + 25 - 30)
  r.player.y = 127
  step(r, idle)
  expect(r.extra.daze).toBeGreaterThan(0)
  expect(r.player.x).toBeLessThan(0)
})
it('Видимые пассажиры движутся без скачков, в том числе при 48 участниках', () => {
  for (const z of [
    'car',
    'gate',
    'platform',
    'transfer',
    'street1',
    'street2',
    'bus',
    'escalator',
    'exit'
  ] as const) {
    const r = scene(z)
    if (z === 'car' || z === 'transfer') populate(r, 48)
    let peak = 0
    for (let i = 0; i < 1900 && r.zone === z; i++) {
      const prev = r.people.map((a) => [a.x, a.y] as const)
      step(r, idle)
      if (r.zone !== z) break
      r.people.forEach((a, k) => {
        const [x, y] = prev[k]!
        if ((a.x > 464 || a.x < -16 - extension(r)) && (x > 464 || x < -16 - extension(r))) return
        peak = Math.max(peak, Math.hypot(a.x - x, a.y - y))
      })
      if (i % 257 === 0) runSchema.parse(r)
    }
    expect(peak, z).toBeLessThan(2)
  }
}, 15000)
it('Давка на спуске и подъёме удерживает дистанцию и закрывает занятый соседний ряд', () => {
  for (const zone of ['escalator', 'exit'] as const) {
    const r = scene(zone),
      d = incline(r)
    const f = ahead(r)!
    for (let j = 0; j < 90; j++) step(r, { x: 0, y: d })
    expect((f.y - r.player.y) * d).toBeCloseTo(8, 1)
    const left = r.people[1]!
    left.y = left.home.y = r.player.y
    r.player.x = 225
    step(r, { x: -1, y: 0 })
    expect(r.player.x).toBeGreaterThanOrEqual(224)
    step(r, { ...idle, action: 'Пропустите' })
    expect(r.extra.speaker?.id).toBe(f.id)
    for (let k = 0; k < 34; k++) step(r, idle)
    expect((f.y - r.player.y) * d).toBeGreaterThan(9)
  }
})
it('Возмущается именно задетый пассажир. Отдача растянута на несколько тиков', () => {
  const r = scene('transfer')
  const who = r.people[1]!
  r.people = [who]
  Object.assign(who, { x: 100, y: 135, home: { x: 100, y: 135 }, lane: 0 })
  step(r, { ...idle, push: true })
  expect(r.extra.speaker?.id).toBe(who.id)
  expect(who.x).toBeCloseTo(100, 0)
  step(r, idle)
  expect(who.x).toBeGreaterThan(100)
  const copy = runSchema.parse(r)
  for (let i = 0; i < 90; i++) step(copy, idle)
  expect(copy.extra.speaker).toBeNull()
})
it.each(heroIds)('%s · шаг, остановка, опора, посадка, просьба и уступка', (hero) => {
  const r = scene('car')
  r.hero = hero
  r.people = []
  const seen = new Set()
  for (let i = 0; i < 48; i++) {
    step(r, { x: 1, y: 0 })
    seen.add(Math.floor(r.extra.stride / 5))
  }
  expect(seen.size).toBe(4)
  for (let i = 0; i < 24; i++) step(r, idle)
  expect(r.extra.walking).toBe(0)
  Object.assign(r.player, pole)
  step(r, { ...idle, action: 'Держаться' })
  expect(r.comfort).toBe(1)
  for (let i = 0; i < 5; i++) step(r, { x: 1, y: 0 })
  expect(r.comfort).toBe(0)
  r.elapsed = r.tick = 380
  Object.assign(r.player, seat, { vx: 0, vy: 0 })
  step(r, { ...idle, action: 'Сесть' })
  for (let i = 0; i < 40; i++) step(r, idle)
  expect(r.player).toMatchObject(seat)
  expect(r.extra.offer?.accepted).toBeNull()
  const copy = runSchema.parse(r)
  step(copy, { ...idle, action: 'Уступить' })
  expect(copy.extra.offer?.accepted).toBe(r.tick)
  expect(copy.tally.courtesy).toBe(1)
  expect(copy.comfort).toBe(0)
})
it('Четыре истории попутчиков завершаются один раз и переживают загрузку', () => {
  const seen = new Set()
  for (let day = 1; day <= 4; day++) {
    let r: Run = scene('car', day)
    r.elapsed = r.tick = 590
    const story = encounter(r)!
    seen.add(story.kind)
    const { actor, request } = story
    r.people = [actor]
    actor.x = actor.home.x = 184
    actor.y = actor.home.y = 149
    Object.assign(r.player, { x: 203, y: 149 })
    expect(context(r)).toBe(request.action)
    step(r, { ...idle, action: request.action })
    r = runSchema.parse(r)
    const dest = [pole, pole, { x: -106, y: 142 }, door][story.kind]!
    Object.assign(r.player, dest)
    for (let k = 0; k < 650 && !r.extra.helped; k++) step(r, idle)
    expect(r.extra.helped, request.ask).toBe(true)
    expect(r.tally.score).toBe(15)
    expect(encounter(r)).toBeUndefined()
  }
})
it('Сезоны связаны с рабочими днями, план четвёртой версии не меняет прогноз', () => {
  const days = Array.from({ length: 20 }, (_, i) => i + 1)
  expect(new Set(days.map(season)).size).toBe(4)
  expect(new Set(days.map((day) => planDay('R02', day, 21).forecast)).size).toBe(6)
  expect(planDay('R03', 16, 4, 4).forecast).toBe('Ясно')
  expect(planDay('R03', 16, 4).forecast).toBe('Снег')
})
it('У кассы и ограждений люди не дрожат между соседними пикселями', () => {
  for (const zone of ['gate', 'street2'] as const) {
    for (let seed = 1; seed <= 12; seed++) {
      const r = createRun('ranked', seed, seed + 7, 1, 'serega', undefined, '', 'R08')
      arrive(r, r.plan.indexOf(zone))
      if (seed % 2 === 0) populate(r, 48)
      const motion = r.people.map((p) => ({
        x: Math.round(p.x),
        y: Math.round(p.y),
        dx: 0,
        dy: 0,
        reversals: 0
      }))
      for (let tick = 0; tick < 1200; tick++) {
        step(r, idle)
        r.people.forEach((p, i) => {
          const m = motion[i]!
          const x = Math.round(p.x),
            y = Math.round(p.y)
          const dx = x - m.x,
            dy = y - m.y
          if (dx * m.dx < 0 || dy * m.dy < 0) m.reversals++
          m.x = x
          m.y = y
          m.dx = dx
          m.dy = dy
        })
      }
      expect(Math.max(...motion.map((m) => m.reversals)), `${zone} · ${seed}`).toBeLessThanOrEqual(8)
    }
  }
}, 20000)
it('Между секциями нет невидимой рампы, при повороте герой остаётся на той же линии пола', () => {
  for (const y of [106, 169]) {
    const r = scene('car')
    r.people = []
    Object.assign(r.player, { x: 38, y })
    for (let i = 0; i < 70; i++) step(r, { x: -1, y: 0 })
    expect(r.player.x).toBeLessThan(-10)
    expect(r.player.y).toBe(y)
    for (let i = 0; i < 70; i++) step(r, { x: 1, y: 0 })
    expect(r.player.x).toBeGreaterThan(10)
    expect(r.player.y).toBe(y)
  }
})
it('В обе стороны стоя едем 16 секунд. Ноги стоят на ступени. Шаг слева быстрее', () => {
  for (const zone of ['escalator', 'exit'] as const) {
    const r = scene(zone),
      d = incline(r)
    for (let i = 0; i < 950; i++) step(r, idle)
    expect(r.zone).toBe(zone)
    expect(r.extra.walking).toBe(0)
    expect(r.extra.stride).toBe(0)
    const copy = runSchema.parse(r)
    for (let i = 0; i < 30; i++) {
      step(r, idle)
      step(copy, idle)
    }
    expect(r.zone).not.toBe(zone)
    expect(copy).toEqual(r)
    const clear = scene(zone)
    clear.people = []
    clear.player.x = 192
    let ticks = 0
    while (clear.zone === zone && ticks < 1000) {
      step(clear, { x: 0, y: d })
      ticks++
    }
    expect(ticks).toBeGreaterThan(200)
    expect(ticks).toBeLessThan(230)
  }
})
