import { it, expect } from 'vitest'
import { createRun, arrive, restart } from '../web/src/sim/plan'
import { runSchema, pole, type Run } from '../web/src/sim/model'
import { encounter, encounterStep, rememberWeek } from '../web/src/sim/encounters'
const day = (id: number, route: 'R03' | 'R02' | 'R08' = 'R03') =>
  createRun('ranked', 25, id, id, 'gena', undefined, '', route)
function getOn(r: Run) {
  arrive(r, r.plan.indexOf('car'))
  r.tick = r.elapsed = 201
  return encounter(r)!
}
function help() {
  const r = day(3)
  const { actor, request } = getOn(r)
  Object.assign(r.player, pole)
  Object.assign(actor, { x: pole.x + 17, y: 145 })
  encounterStep(r, request.action, () => {})
  expect(r.extra.helped).toBe(true)
  r.status = 'office'
  return runSchema.parse(r)
}
it('Узнаёт после помощи, исключает повтор и воспроизводит утро', () => {
  const old = help(),
    r = day(4, 'R02')
  rememberWeek(r, old)
  const meeting = getOn(r)
  expect(meeting.kind).not.toBe(0)
  expect(meeting.actor.kind).toBe(old.extra.contact!.kind)
  expect(r.extra.speaker?.line).toBe(14)
  expect(r.tally.score).toBe(0)
  encounterStep(r, '', () => {})
  expect(r.extra.weekStories).toHaveLength(2)
  const next = restart(runSchema.parse(r), 8, true)
  expect(next.extra.weekStories).toHaveLength(1)
  expect(getOn(next).kind).toBe(meeting.kind)
  expect(next.tally.score).toBe(0)
  expect(old.extra.weekStories).toHaveLength(1)
})
it('Пропуск, новая неделя и защита истории', () => {
  const r = day(4, 'R02'),
    old = help()
  old.extra.weekStories![0]!.helped = false
  rememberWeek(r, old)
  expect(getOn(r).kind).not.toBe(0)
  expect(r.extra.speaker).toBeNull()
  const monday = day(6)
  const friday = day(5)
  friday.extra.weekStories = [{ day: 5, scene: friday.plan.indexOf('car'), kind: 0, story: 1, helped: true }]
  rememberWeek(monday, friday)
  expect(monday.extra.weekStories?.length ?? 0).toBe(0)
  const row = r.extra.weekStories![0]!
  r.extra.weekStories!.push(row)
  expect(runSchema.safeParse(r).success).toBe(false)
  r.extra.weekStories!.pop()
  row.day = 8
  expect(runSchema.safeParse(r).success).toBe(false)
})
it('На длинном пути встречает у офиса без второй награды', () => {
  const r = day(3, 'R08')
  r.extra.weekStories = [{ day: 3, scene: r.plan.indexOf('car'), kind: 6, story: 2, helped: true }]
  arrive(r, r.plan.indexOf('street2'))
  expect(r.extra.speaker?.line).toBe(18)
  expect(r.people.find((p) => p.id === 1)?.kind).toBe(6)
  expect(runSchema.parse(r).tally.score).toBe(0)
})
