import { step } from '../web/src/sim/step'
import { idle, door, doors } from '../web/src/sim/model'
import { planDay } from '../web/src/sim/timetable'
import { fresh, unlock, buyHero } from '../web/src/domain/profile'
import { heroIds, heroes, routes, routeIds } from '../web/src/content/catalog'
import { it, expect } from 'vitest'
import { routePreview, selectedPath } from '../web/src/sim/forks'
import { liftStatus, liftHere } from '../web/src/sim/city'
import { createRun, arrive } from '../web/src/sim/plan'
it('Восемь разных задач, две подписи в итогах и честный пропуск выбора', () => {
  const hints = new Set<string>()
  for (const id of routeIds) {
    hints.add(routePreview(id))
    const r = createRun('ranked', 25, 10, 1, 'gena', undefined, '', id)
    expect(selectedPath(r)).toBe('')
    if (id === 'R07') {
      expect(routePreview(id)).toContain('контроль билета')
      continue
    }
    r.extra.fork = 1
    const label = selectedPath(r)
    r.extra.fork = 2
    expect(selectedPath(r)).not.toBe(label)
  }
  expect(hints.size).toBe(8)
})
it('Табло кабины и действие используют одинаковое расписание', () => {
  const r = createRun('ranked', 25, 9, 1, 'gena', undefined, '', 'R05')
  arrive(r, r.plan.indexOf('office'))
  for (const [t, eta] of [
    [0, 7],
    [389, 1],
    [390, 0],
    [599, 0],
    [600, 7]
  ] as const) {
    r.elapsed = t
    expect(liftStatus(r).seconds).toBe(eta)
    expect(liftHere(r)).toBe(!eta)
  }
})
it('Упреждение 18 тактов на месте, отмена после ухода, без переноса в старый план', () => {
  for (const z of ['platform', 'car', 'office'] as const)
    for (const version of [6, 7] as const)
      for (const early of [6, 7, 18, 19])
        for (const leave of [false, true]) {
          const r = createRun('ranked', 25, 9, 1, 'gena', undefined, '', 'R05')
          r.planVersion = version
          r.schedule = planDay(r.route, r.dayId, r.seed, version)
          arrive(r, r.plan.indexOf(z))
          r.people = []
          r.extra.pass = true
          Object.assign(r.player, z === 'office' ? { x: 302, y: 112 } : door)
          r.tick = r.elapsed = (z === 'office' ? 390 : doors(r)) - early
          step(r, { ...idle, action: z === 'office' ? 'В лифт' : z === 'car' ? 'Выйти' : 'Войти' })
          if (leave) r.player.x = 241
          for (let k = 0; k < early; k++) step(r, idle)
          expect(r.zone !== z || r.status === 'office', z + ' ' + version + ' ' + early + ' ' + leave).toBe(
            !leave && early <= (version === 7 ? 18 : 6)
          )
        }
})
it('Только самое трудное утро получает 2 секунды, расписание остаётся прежним', () => {
  for (const id of routeIds)
    for (let k = 0; k < 5; k++) {
      const day = routes[id].days + 1 + k
      const a = planDay(id, day, 5000 + k, 6),
        b = planDay(id, day, 5000 + k)
      expect(b.service).toEqual(a.service)
      expect(b.seconds - a.seconds).toBe(k === 2 && id !== 'R01' ? 2 : 0)
    }
})
it('МЦД, МЦК и автобус проверяют контакт при открытии и сбрасывают буфер между сценами', () => {
  for (const [route, zone, time, x] of [
    ['R07', 'mcd', 300, 340],
    ['R06', 'mck', 300, 340],
    ['R04', 'bus', 195, 306]
  ] as const)
    for (const lag of [18, 19])
      for (const leave of [false, true]) {
        const r = createRun('ranked', 200, 10, 1, 'rustam', undefined, '', route)
        arrive(r, r.plan.indexOf(zone))
        r.people = []
        r.elapsed = r.tick = time - lag
        Object.assign(r.player, { x, y: 117 })
        r.extra.validated = true
        step(r, { ...idle, action: zone === 'bus' ? 'В автобус' : 'Войти' })
        if (leave) r.player.x = 211
        for (let i = 0; i < lag; i++) step(r, idle)
        expect(zone === 'bus' ? !!r.extra.busStart : r.zone === 'car', zone + ' ' + lag + ' ' + leave).toBe(
          lag === 18 && !leave
        )
        expect(r.buffer).toBe(0)
      }
})
it('Доступные герои не требуют второй оплаты, Тимоха зависит от выходного', () => {
  for (const id of heroIds) {
    const h = heroes[id],
      p = fresh()
    p.wallet.coins = 0
    if (h.threshold > 0) {
      p.career = h.threshold - 1
      unlock(p)
      expect(p.owned).not.toContain(id)
      expect(buyHero(p, id)).toBe(false)
      p.career++
    }
    if (id === 'tima') {
      expect(buyHero(p, id)).toBe(false)
      p.weekendDone = true
    }
    unlock(p)
    expect(buyHero(p, id)).toBe(true)
    expect(p.wallet.coins).toBe(0)
    if (h.price) {
      const paid = fresh()
      paid.wallet.coins = h.price
      expect(buyHero(paid, id)).toBe(true)
      expect(buyHero(paid, id)).toBe(true)
      expect(paid.wallet.coins).toBe(0)
    }
  }
})
