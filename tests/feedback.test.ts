import { it, expect } from 'vitest'
import { instruction } from '../web/src/sim/goals'
import { createRun, arrive } from '../web/src/sim/plan'
import { axisLock } from '../web/src/input/controller'
import { riskZone } from '../web/src/sim/pressure'
it('Риск на улице важнее сообщения о награде даже в тишине', () => {
  const r = createRun('ranked', 2, 14, 1, 'tima', undefined, '', 'R02')
  arrive(r, r.plan.indexOf('street2'))
  r.player.x = 210
  r.player.y = riskZone(r)!.y
  r.notice = 'Кофе!'
  r.noticeUntil = r.tick + 200
  expect(instruction(r)).toContain('Самокат')
})
it('Небольшой дрейф не срывает прямой ход, диагональ и отпускание снимают фиксацию', () => {
  expect(axisLock(0, 1, 0.16)).toBe('x')
  expect(axisLock('x', 1, 0.21)).toBe('x')
  expect(axisLock('x', 1, 0.75)).toBe(0)
  expect(axisLock(0, -0.17, -1)).toBe('y')
  expect(axisLock('y', -0.22, -1)).toBe('y')
  expect(axisLock('y', 0, 0)).toBe(0)
})
