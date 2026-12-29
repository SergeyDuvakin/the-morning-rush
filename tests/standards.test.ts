import { it, expect, vi } from 'vitest'
import { createRun, arrive } from '../web/src/sim/plan'
import { outcome } from '../web/src/domain/result'
import { summary } from '../web/src/ui/dialogs'
import { ask } from '../web/src/sim/crowd'
import { traffic, TrafficBuffer } from '../web/src/sim/traffic'
vi.mock('../web/src/render/art', () => ({ portrait: () => '' }))
const trip = () => createRun('ranked', 17, 12, 1, 'serega', undefined, '', 'R05')
it('Победа за долю секунды не выглядит опозданием', () => {
  const r = trip()
  r.status = 'office'
  r.left = 18
  const text = summary(r, outcome(r), 0, 0)
  expect(text).toContain('меньше секунды')
  expect(text).not.toContain('0:00')
})
it('Три монеты в итоге согласованы с числом', () => {
  const r = trip()
  r.status = 'office'
  r.left = 18
  expect(summary(r, { ...outcome(r), coins: 3 }, 0, 0)).toContain('+3 монеты')
})
it('На финише БЦ есть подсказки для обеих развилок', () => {
  const r = trip()
  arrive(r, r.plan.indexOf('office'))
  r.status = 'late'
  r.extra.pass = true
  const text = summary(r, outcome(r), 0, 0)
  expect(text).toContain('лифт')
  expect(text).toContain('лестниц')
})
it('Просьба выбирает ближайшего с меньшим id, в том числе на границе радиуса', () => {
  const r = trip(),
    p = r.people[0]!
  r.people = [9, 7, 5].map((id) => ({
    ...p,
    id,
    x: r.player.x + (id === 5 ? 1 : 32),
    y: r.player.y,
    yielding: id === 5 ? 1 : 0,
    told: 0
  }))
  expect(ask(r)).toBe(true)
  expect(r.people.map((p) => p.told)).toEqual([0, 18, 0])
})
it('Хранение машин в буфере не меняет снимок состояния и не сохраняет устаревшие элементы', () => {
  const r = trip()
  const buffer = new TrafficBuffer()
  const buf = traffic(r, buffer)
  const first = buf[0]
  for (const elapsed of [1, 560, 775, 1140, 1799, 0]) {
    r.elapsed = elapsed
    const expected = traffic(r)
    expect(traffic(r, buffer)).toBe(buf)
    expect(buf).toEqual(expected)
  }
  expect(buf[0]).toBe(first)
})
