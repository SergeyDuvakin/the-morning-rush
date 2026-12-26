import { taskHint, meetsTask } from '../web/src/domain/task'
import { describe, it, expect } from 'vitest'
import { routeIds, routes } from '../web/src/content/catalog'
import { arrive, createRun } from '../web/src/sim/plan'
import { locationText, marker, stageAt, stopIcon } from '../web/src/ui/itinerary'

describe('T15 • маршрут при возобновлении поездки', () => {
  it.each(routeIds)('%s • путь через все зоны до офиса', (route) => {
    const run = createRun('ranked', 14, 20, 1, 'serega', undefined, '', route)
    const nodes = routes[route].nodes
    const passed = new Set<string>()
    let stage = 1,
      pos = 0
    function checkPosition() {
      const current = marker(run)
      expect(nodes.indexOf(current)).toBeGreaterThanOrEqual(pos)
      expect(stageAt(run)).toBeGreaterThanOrEqual(stage)
      pos = nodes.indexOf(current)
      stage = stageAt(run)
      expect(stopIcon(current)).not.toContain('undefined')
      passed.add(current)
    }
    for (const [i, zone] of run.plan.entries()) {
      arrive(run, i)
      checkPosition()
      if (zone === 'street1') {
        run.crossed = true
        checkPosition()
      }
      if (zone === 'car') {
        const previous = run.plan[i - 1]
        expect(stage).toBe(previous === 'mcd' ? 1 : 2)
        const line = previous === 'mcd' ? 'МЦД' : previous === 'mck' ? 'МЦК' : 'Метро'
        expect(locationText(run)).toContain(line)
      }
    }
    run.status = 'office'
    checkPosition()
    expect(stage).toBe(3)
    expect([...passed]).toEqual(nodes)
  })
})
it('После последнего поезда задание отражает результат, после первого ещё доступно', () => {
  const r = createRun('ranked', 14, 20, 1, 'serega', undefined, '', 'R08')
  expect(r.task).toBe(1)
  arrive(r, r.plan.indexOf('transfer'))
  expect(taskHint(r)).toBe('Займи сиденье')
  arrive(r, r.plan.indexOf('exit'))
  expect(taskHint(r)).toBe('Не успел сесть')
  r.tally.bestComfort = 3
  expect(taskHint(r)).toContain('выполнено')
  expect(meetsTask(r)).toBe(true)
  r.task = 0
  expect(taskHint(r)).toBe('Никого не толкни')
  r.tally.pushHits++
  expect(taskHint(r)).toBe('Был толчок')
  expect(meetsTask(r)).toBe(false)
})
it('Не предлагает зарядку в обычном вагоне после МЦД', () => {
  const r = createRun('ranked', 12, 15, 1, 'serega', undefined, '', 'R07')
  arrive(r, r.plan.indexOf('car'))
  expect(taskHint(r)).toBe('Заряди телефон')
  arrive(r, r.plan.lastIndexOf('car'))
  expect(taskHint(r)).toBe('Телефон не заряжен')
})
