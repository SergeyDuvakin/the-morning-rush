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
    expect(fast).toBeGreaterThan(365)
    expect(fast).toBeLessThan(420)
    expect(finish(false, true, true)).toBeGreaterThan(470)
    expect(finish(false, false)).toBeGreaterThan(fast + 90)
    expect(finish(false, false)).toBeLessThan(660)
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
