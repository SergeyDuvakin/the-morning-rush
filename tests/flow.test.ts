import { it, expect } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { command } from '../web/src/sim/bot'
import { doors, doorOpen } from '../web/src/sim/model'
import { routes } from '../web/src/content/catalog'
it('В момент открытия у Тимохи свободна проекция лица на R06', () => {
  const r = createRun('ranked', 10, routes.R06.days + 1, 1, 'tima', undefined, '', 'R06')
  let i = { x: 0, y: 0 }
  while (r.status === 'active' && !(r.zone === 'car' && doorOpen(r))) {
    i = r.tick % 13 === 0 ? command(r, 1) : { x: i.x, y: i.y }
    step(r, i)
  }
  expect(r.zone).toBe('car')
  const f = r.people.filter((p) => Math.abs(p.x - r.player.x) < 12 && p.y > r.player.y && p.y < r.player.y + 34)
  expect(f.map((p) => [p.id, p.x, p.y, p.home])).toHaveLength(0)
})
for (const x of [331, -117])
  it('У двери ' + x + ' стоящие расходятся плавно и оставляют полосу', () => {
    const r = createRun('ranked', 25, 20, 1, 'gena', undefined, '', 'R07')
    arrive(r, r.plan.indexOf('car'))
    const p = r.people.find((a) => a.id === 4)!
    r.people = [p]
    p.x = p.home.x = x + 3
    p.y = p.home.y = 129
    r.elapsed = r.tick = doors(r) - 140
    for (let j = 0; j < 145; j++) {
      const ox = p.x,
        oy = p.y
      step(r, { x: 0, y: 0 })
      expect(Math.hypot(p.x - ox, p.y - oy)).toBeLessThan(1.252)
    }
    expect(Math.abs(p.x - x)).toBeGreaterThan(16)
  })
