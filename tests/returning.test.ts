import { step } from '../web/src/sim/step'
import { instruction } from '../web/src/sim/goals'
import { it, expect } from 'vitest'
import { createRun, arrive, restart } from '../web/src/sim/plan'
import { encounter, encounterStep } from '../web/src/sim/encounters'
import { pole, runSchema } from '../web/src/sim/model'
import { laneY, stopOpens, planDay } from '../web/src/sim/timetable'
function trip() {
  const r = createRun('ranked', 25, 3, 1, 'gena', undefined, '', 'R03')
  arrive(r, r.plan.indexOf('car'))
  r.elapsed = r.tick = 200
  return r
}
it('У поручня помогли пассажиру, в зале он встречает нас у свободного прохода', () => {
  const r = trip()
  const story = encounter(r)!
  expect(story.kind).toBe(0)
  const a = story.actor
  Object.assign(r.player, pole)
  Object.assign(a, { x: pole.x + 17, y: 145 })
  encounterStep(r, story.request.action, () => {})
  expect(r.tally.score).toBe(15)
  const resumed = runSchema.parse(r)
  resumed.extra.speaker = null
  resumed.tick = resumed.elapsed = stopOpens
  encounterStep(resumed, '', () => {})
  expect(resumed.people.find((p) => p.id === a.id)?.yielding).toBeGreaterThan(0)
  const after = runSchema.parse(resumed)
  encounterStep(after, story.request.action, () => {})
  expect(after.tally.score).toBe(15)
  arrive(after, after.index + 1)
  const guide = after.people.find((p) => p.id === a.id)!
  expect(guide.kind).toBe(a.kind)
  expect(guide.home.y).toBe(laneY(after))
  expect(after.extra.speaker?.id).toBe(a.id)
  expect(runSchema.parse(after).tally.score).toBe(15)
})
it('Без просьбы и в старом плане встреча не навязывается', () => {
  for (const old of [true, false]) {
    const r = trip()
    if (old) {
      r.planVersion = 6
      r.extra.helped = true
    }
    r.elapsed = r.tick = stopOpens
    encounterStep(r, '', () => {})
    arrive(r, r.index + 1)
    expect(r.extra.speaker).toBeNull()
    expect(r.tally.score).toBe(0)
  }
})
for (const x of [331, -117])
  it('Можно отойти у двери ' + x + ' один раз без автоперехода', () => {
    let r = trip()
    r.tick = r.elapsed = 365
    r.people = []
    Object.assign(r.player, { x, y: 109 })
    step(r, { x: 0, y: 0 })
    expect(instruction(r)).toContain('Отойди')
    const wait = runSchema.parse(r)
    for (let i = 0; i < 320; i++) step(wait, { x: 0, y: 0 })
    expect(wait.tally.score).toBe(0)
    for (let i = 0; i < 40; i++) step(r, { x: -1, y: 0 })
    r = runSchema.parse(r)
    for (let i = 0; i < 200; i++) step(r, { x: 0, y: 0 })
    expect(r.tally.score).toBe(5)
    expect(r.zone).toBe('car')
    const saved = runSchema.parse(r)
    for (let i = 0; i < 70; i++) step(saved, { x: 0, y: 0 })
    expect(saved.tally.score).toBe(5)
  })
it('Контакт привязан к плану, сцене, действующему пассажиру и помощи', () => {
  const r = trip()
  const friend = r.people.find((a) => a.id === 1)!
  r.extra.helped = true
  r.extra.contact = { scene: r.index, kind: friend.kind, story: 0, replyAt: stopOpens }
  expect(runSchema.safeParse(r).success).toBe(true)
  for (const change of [{ scene: r.index - 1 }, { kind: (friend.kind + 1) % 12 }, { replyAt: 1 }]) {
    const bad = structuredClone(r)
    Object.assign(bad.extra.contact!, change)
    expect(runSchema.safeParse(bad).success).toBe(false)
  }
  r.extra.helped = false
  expect(runSchema.safeParse(r).success).toBe(false)
  r.extra.helped = true
  r.planVersion = 6
  r.schedule = planDay(r.route, r.dayId, r.seed, 6)
  r.total = r.left = r.schedule.seconds * 60
  expect(runSchema.safeParse(r).success).toBe(false)
  delete r.extra.contact
  const old = restart(runSchema.parse(r), 2)
  expect(old.planVersion).toBe(6)
  expect(old.schedule).toEqual(r.schedule)
  expect(runSchema.safeParse(old).success).toBe(true)
})
it('Проход нельзя оплатить заранее, без шага или на другой станции', () => {
  const r = trip()
  r.tick = r.elapsed = stopOpens
  r.extra.passage = { stop: 0, door: 331, moved: true, paid: true }
  expect(runSchema.safeParse(r).success).toBe(true)
  r.extra.passage.moved = false
  expect(runSchema.safeParse(r).success).toBe(false)
  r.extra.passage.moved = true
  r.extra.passage.stop = 1
  expect(runSchema.safeParse(r).success).toBe(false)
  r.extra.passage.stop = 0
  r.tick = r.elapsed = stopOpens - 1
  expect(runSchema.safeParse(r).success).toBe(false)
  arrive(r, r.index + 1)
  r.extra.passage = { stop: 0, door: 331, moved: true, paid: false }
  expect(runSchema.safeParse(r).success).toBe(false)
})
