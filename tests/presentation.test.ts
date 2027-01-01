import { it, expect } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { Motion } from '../web/src/render/motion'
const make = () => createRun('ranked', 25, 20, 1, 'gena', undefined, '', 'R07')
it('actors, feet and camera sample one fraction without modifying the trip', () => {
  const r = make(),
    m = new Motion()
  const a = r.people[0]!
  const x = r.player.x,
    y = a.y
  r.extra.view = -60
  m.capture(r)
  r.tick++
  r.extra.view = -58
  r.player.x += 2
  a.y += 2
  const before = JSON.stringify(r)
  for (const hz of [60, 90, 120]) {
    const f = 60 / hz
    const frame = m.sample(r, f)
    expect(frame.hero.x).toBeCloseTo(x + 2 * f)
    expect(frame.people[0]!.y).toBeCloseTo(y + 2 * f)
    expect(frame.view).toBe(Math.round(-60 + 2 * f))
  }
  expect(JSON.stringify(r)).toBe(before)
})
it('no ghosts after reversal, boarding, replacement, pause, restart or a different scene', () => {
  const r = make(),
    m = new Motion()
  m.capture(r)
  r.tick++
  r.player.x -= 2
  r.people[0] = { ...r.people[0]!, x: r.people[0]!.x + 3 }
  expect(m.sample(r, 0.5).hero.x).toBe(r.player.x + 1)
  expect(m.people[0]!.x).toBe(r.people[0]!.x)
  m.reset()
  expect(m.sample(r, 0).hero.x).toBe(r.player.x)
  m.capture(r)
  r.tick++
  r.player.x += 80
  expect(m.sample(r, 0).hero.x).toBe(r.player.x)
  m.capture(r)
  arrive(r, 1)
  r.tick++
  expect(m.sample(r, 0).hero.x).toBe(r.player.x)
  const other = make()
  expect(m.sample(other, 0).hero.x).toBe(other.player.x)
})
it('render sampling does not change deterministic play', () => {
  const r = make(),
    copy = make(),
    m = new Motion()
  for (let n = 0; n < 360; n++) {
    const input = { x: n % 150 > 74 ? -1 : 1, y: 0 }
    m.capture(r)
    step(r, input)
    m.sample(r, 0.1)
    m.sample(r, 0.6)
    step(copy, input)
  }
  expect(r).toEqual(copy)
})

it('only a real push has a contact, return takes six ticks and calm never shifts', () => {
  const r = make(),
    m = new Motion()
  const other = r.people[0]!
  r.people.length = 0
  const input = { x: 0, y: 0, push: true }
  m.capture(r)
  for (const e of step(r, input)) m.observe(e, r)
  expect(m.sample(r, 0).contact()).toBe(false)
  r.cool = 0
  r.player.dir = 1
  Object.assign(other, { x: r.player.x + 8, y: r.player.y })
  r.people.push(other)
  m.capture(r)
  for (const e of step(r, input)) m.observe(e, r)
  expect(m.sample(r, 0).contact()).toBe(true)
  const start = r.tick
  for (let i = 0; i < 6; i++) {
    expect(m.sample(r, 0).offset(false)).toBeGreaterThanOrEqual(0)
    expect(m.offset(false)).toBeLessThanOrEqual(2)
    expect(m.offset(true)).toBe(0)
    if (i === 0) expect(m.offset(false)).toBe(2)
    m.capture(r)
    step(r, { x: 0, y: 0 })
  }
  expect(r.tick - start).toBe(6)
  expect(m.sample(r, 0).contact()).toBe(false)
  expect(m.offset(false)).toBe(0)
})
