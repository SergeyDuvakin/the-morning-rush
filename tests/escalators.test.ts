import { expect, it } from 'vitest'
import { step } from '../web/src/sim/step'
import { arrive, createRun, restart } from '../web/src/sim/plan'
import { highlight, instruction } from '../web/src/sim/goals'
import { idle, runSchema } from '../web/src/sim/model'
import { incline } from '../web/src/sim/space'
import { ahead } from '../web/src/sim/steps'

for (const zone of ['escalator', 'exit'] as const) {
  function scene() {
    const r = createRun('ranked', 25, 20, 1, 'serega', undefined, '', 'R02')
    arrive(r, r.plan.indexOf(zone))
    return r
  }
  const arrow = zone === 'exit' ? '↑' : '↓'
  it(zone + ' · полхода стика и диагональ не растягивают проход на время поездки стоя', () => {
    for (const [x, y] of [
      [0, 0.34],
      [0, 0.5],
      [-0.8, 0.6],
      [0, 1]
    ] as const) {
      const r = scene()
      const d = incline(r)
      let ticks = 0
      let queued = false
      while (r.zone === zone && ticks < 2100) {
        step(r, r.player.x > 193 ? { x: -1, y: 0 } : { x, y: y * d })
        ticks++
        if (r.zone !== zone || r.player.x >= 224) continue
        const front = ahead(r, 9)
        if (front) {
          expect((front.y - r.player.y) * d).toBeGreaterThanOrEqual(8)
          queued = true
        }
      }
      expect(ticks / 60).toBeLessThan(6.5)
      expect(queued).toBe(true)
    }
  })
  it(zone + ' · короткий жест ускоряет ходьбу без дрейфа у центра и перебора фаз ног', () => {
    const r = scene()
    r.people = []
    r.player.x = 192
    const d = incline(r)
    const start = r.player.y
    for (let t = 0; t < 45; t++) step(r, { x: 0, y: 0.13 * d })
    expect(r.player.y).toBe(start)
    let stride = 0
    for (let t = 0; t < 60; t++) {
      const before = r.extra.stride
      step(r, { x: 0, y: 0.4 * d })
      stride += (20 + r.extra.stride - before) % 20
    }
    expect((r.player.y - start) * d).toBeGreaterThan(18)
    expect(stride / 20).toBeGreaterThan(2)
    expect(stride / 20).toBeLessThan(3)
    for (let t = 0; t < 25; t++) step(r, idle)
    const stopped = r.player.y
    for (let t = 0; t < 60; t++) step(r, idle)
    expect(r.player.y).toBe(stopped)
    expect(r.extra.walking).toBe(0)
  })
  it(zone + ' · пассажир позади не тормозит на свободных ступенях', () => {
    const r = scene()
    r.player.x = 192
    const d = incline(r)
    const follower = r.people[1]!
    follower.y = follower.home.y = r.player.y - 9 * d
    r.people = [follower]
    const free = structuredClone(r)
    free.people = []
    for (let t = 0; t < 45; t++) {
      step(r, { x: 0, y: d })
      step(free, { x: 0, y: d })
    }
    expect(r.player.y).toBe(free.player.y)
  })
  it(zone + ' · просьба действительно ускоряет прохождение медленного пассажира', () => {
    const r = scene()
    r.player.x = 192
    const d = incline(r)
    const front = r.people[1]!
    front.y = front.home.y = r.player.y + d * 8
    const waiting = structuredClone(r)
    for (let t = 0; t < 80; t++) {
      step(r, { x: 0, y: d, action: t ? '' : 'Пропустите' })
      step(waiting, { x: 0, y: d })
    }
    expect((r.player.y - waiting.player.y) * d).toBeGreaterThan(6)
    expect((front.y - r.player.y) * d).toBeGreaterThanOrEqual(8)
  })
  it(zone + ' · перестроение не заменяет шаг. Подсказка ведёт на свободный ряд и вдоль него', () => {
    const r = scene()
    expect(instruction(r)).toContain('←')
    expect(instruction(r)).toContain(arrow)
    for (let i = 0; i < 80; i++) step(r, { x: -1, y: 0 })
    expect(r.player.x).toBe(192)
    expect(r.extra.walking).toBe(0)
    expect(instruction(r)).toContain('Держи')
    expect(instruction(r)).toContain(arrow)
    const y = r.player.y
    for (let i = 0; i < 50; i++) step(r, { x: 0, y: -incline(r) })
    expect(r.player.y).toBe(y)
    for (let i = 0; i < 50; i++) step(r, { x: 0, y: incline(r) })
    expect(Math.abs(r.player.y - y)).toBeGreaterThan(7.5)
  })
  it(zone + ' · при заторе только доступная просьба подсвечена, в занятый ряд не зовём', () => {
    const r = scene()
    const d = incline(r)
    for (let i = 0; i < 100; i++) step(r, { x: 0, y: d })
    expect(ahead(r, 9)).toBeTruthy()
    r.people[1]!.y = r.player.y
    expect(instruction(r)).not.toContain('←')
    expect(instruction(r)).toContain('Пропустите')
    expect(highlight(r, 'Пропустите')).toBe('ready')
    step(r, { ...idle, action: 'Пропустите' })
    expect(highlight(r, 'Пропустите')).not.toBe('ready')
  })
  it(zone + ' · свободный шаг быстрее, очередь сохраняется, лента и старые поездки без изменений', () => {
    function finish(right: boolean, clear: boolean, old = false) {
      const fixture = scene()
      if (old) Reflect.deleteProperty(fixture.extra, 'briskSteps')
      const r = runSchema.parse(fixture)
      if (!right) r.player.x = 192
      if (clear) r.people = []
      for (let ticks = 1; ticks < 1100; ticks++) {
        step(r, right ? idle : { x: 0, y: incline(r) })
        if (r.zone !== zone) return ticks
      }
      throw Error('не вышел')
    }
    const fast = finish(false, true)
    expect(fast).toBeGreaterThan(200)
    expect(fast).toBeLessThan(230)
    expect(finish(false, true, true)).toBeGreaterThan(470)
    expect(finish(false, false)).toBeGreaterThan(fast + 90)
    expect(finish(false, false)).toBeLessThan(345)
    expect(finish(true, false)).toBe(970)
    expect(finish(true, false, true)).toBe(970)
    const game = scene()
    for (let i = 0; i < 80; i++) step(game, { x: -1, y: 0 })
    const walk = { x: 0, y: incline(game) }
    for (let i = 0; i < 130; i++) step(game, walk)
    const saved = runSchema.parse(JSON.parse(JSON.stringify(game)))
    for (let i = 0; i < 210; i++) {
      step(game, walk)
      step(saved, walk)
    }
    expect(saved).toEqual(game)
    const initial = scene()
    Reflect.deleteProperty(initial.extra, 'briskSteps')
    expect(restart(runSchema.parse(initial), 2).extra).toEqual(runSchema.parse(initial).extra)
  })
}
