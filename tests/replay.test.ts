import { it, expect } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { command } from '../web/src/sim/bot'
import { idle, door, doors, runSchema, type Run } from '../web/src/sim/model'
import { populate } from '../web/src/sim/crowd'
import { fresh } from '../web/src/domain/profile'
import { parseProfile } from '../web/src/storage/store'
it('T01 • recover last street, including comfort and pushes', () => {
  const p = fresh(),
    r = createRun('ranked', 0, 1, 1)
  p.run = r
  arrive(r, 6)
  r.left = 3870
  Object.assign(r.tally, { score: 240, bestComfort: 3, pushHits: 2 })
  const after = parseProfile(JSON.parse(JSON.stringify(p))).run!
  expect(after).toEqual(r)
  for (let t = 0; t < 500; t++) {
    const i = command(r)
    step(r, i)
    step(after, i)
  }
  expect(after).toEqual(r)
  expect(r.status).toBe('office')
})
it('T05 • door ticks and early input', () => {
  for (const tick of [353, 354, 359, 360, 839, 840]) {
    const r = createRun('quick', 7, 1, 1)
    r.elapsed = r.tick = tick
    r.left = 840 - tick
    r.people = []
    Object.assign(r.player, door)
    step(r, { ...idle, action: 'Выйти' })
    while (r.elapsed < 361 && r.status === 'active') step(r, idle)
    expect(r.status === 'escaped').toBe(tick >= 354 && tick < 840)
  }
  const r = createRun('quick', 7, 1, 1)
  r.elapsed = 354
  r.people = []
  Object.assign(r.player, door)
  step(r, { ...idle, action: 'Выйти' })
  r.player.x = 280
  step(r, idle)
  r.player.x = 331
  for (let i = 0; i < 10; i++) step(r, idle)
  expect(r.status).toBe('active')
})
it('T09 • coincident crowd', () => {
  const r = createRun('quick', 15, 1, 1)
  populate(r, 48)
  for (const a of r.people) Object.assign(a, { x: 200, y: 135 })
  for (let i = 0; i < 120; i++) step(r, idle)
  expect(runSchema.parse(r).people).toHaveLength(48)
})
it('T10 • missed stop, depot, deadline', () => {
  const car = () => {
    const r = createRun('ranked', 11, 1, 1)
    arrive(r, 4)
    r.elapsed = doors(r) + 1080 - 1
    return r
  }
  const r = car()
  step(r, idle)
  step(r, idle)
  expect(r.zone).toBe('exit')
  const s = car()
  s.asleep = true
  step(s, idle)
  step(s, idle)
  expect(s.status).toBe('depot')
  const last = car()
  arrive(last, 6)
  last.left = 1
  last.player.x = 336
  last.player.y = 115
  step(last, { ...idle, action: 'В офис' })
  expect(last.status).toBe('office')
})
function play(r: Run, hz: number) {
  let acc = 0
  for (let frame = 0; frame < 180 * hz && r.status === 'active'; frame++) {
    acc += 60
    while (acc >= hz && r.status === 'active') {
      step(r, command(r))
      acc -= hz
    }
  }
  return r
}
it('T19 • full R01 at 30, 60 and 120 fps', () => {
  const run = (hz: number) => play(createRun('ranked', 8076, 1, 1), hz)
  const a = run(60)
  expect(a.status, a.zone + JSON.stringify(a.player)).toBe('office')
  expect(run(30)).toEqual(a)
  expect(run(120)).toEqual(a)
})
it('T25 • quick and tutorial', () => {
  expect(play(createRun('quick', 7, 1, 1), 60).status).toBe('escaped')
  const t = play(createRun('tutorial', 7, 1, 1), 60)
  expect(t.status, t.zone + JSON.stringify(t.player)).toBe('learned')
})
