import { it, expect } from 'vitest'
import { arrive, createRun } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { doorOpen, doors, idle, runSchema, pole, localPoint, door } from '../web/src/sim/model'
import { goal, context, highlight } from '../web/src/sim/goals'
import { incline, inStation, onBus, camera, extension, barrier, passY, sway } from '../web/src/sim/space'
import { junction, traffic, green } from '../web/src/sim/traffic'
import { routeIds, type RouteId, type Zone } from '../web/src/content/catalog'
function scene(zone: Zone, route: RouteId = 'R08', seed = 25) {
  const r = createRun('ranked', seed, 8, 1, 'serega', undefined, '', route)
  arrive(r, r.plan.indexOf(zone))
  return r
}
it('Устье улицы соединяет оба потока с правильными полосами без скачка скорости', () => {
  for (const dir of [1, -1]) {
    const a = junction(183, dir),
      b = junction(183 + 18 * Math.PI, dir)
    expect(a).toMatchObject({ x: 218 - 20 * dir, y: 152, yaw: 0 })
    expect(b.x).toBeCloseTo(218 - 56 * dir)
    expect(b.y).toBeCloseTo(176.48)
    expect(b.yaw).toBeCloseTo(Math.PI / 2)
    for (const breakAt of [183, 183 + 18 * Math.PI]) {
      const left = junction(breakAt - 0.01, dir),
        right = junction(breakAt + 0.01, dir),
        mid = junction(breakAt, dir)
      expect(mid.x - left.x).toBeCloseTo(right.x - mid.x, 4)
      expect(mid.y - left.y).toBeCloseTo(right.y - mid.y, 4)
    }
  }
  const r = scene('street1')
  const seen = new Set()
  const prev = new Map<number, ReturnType<typeof junction>>()
  for (let t = 0; t < 1500; t++) {
    r.elapsed = t
    for (const a of traffic(r)) {
      const pos = junction(a.y, a.direction)
      const old = prev.get(a.id)
      if (old && (Math.abs(old.yaw - pos.yaw) > 0.054 || Math.hypot(old.x - pos.x, old.y - pos.y) > 2.01))
        throw Error('Разрыв ' + t)
      if (pos.yaw > 0.1 && pos.yaw < 1.5) seen.add(a.direction)
      prev.set(a.id, pos)
    }
  }
  expect(seen.size).toBe(2)
})
it('Тротуар не телепортирует через переход. Перенос в начало потока происходит за экраном', () => {
  const r = scene('street1')
  let cycles = 0
  for (let t = 0; t < 3600; t++) {
    const prev = r.people.map((a) => a.x)
    const light = green(r)
    step(r, idle)
    if (light && !green(r)) cycles++
    r.people.forEach((a, i) => {
      if (!green(r) && a.x > 166 && a.x < 270) throw Error('На красный')
      if (Math.abs(prev[i]! - a.x) > 4 && !(Math.max(prev[i]!, a.x) > 450 && Math.min(prev[i]!, a.x) < -448))
        throw Error('Скачок ' + t + ' ' + prev[i] + ' → ' + a.x)
    })
  }
  expect(cycles).toBeGreaterThanOrEqual(5)
})
it('Два квартала, ремонт, объезд и взлёт голубей на обеих улицах', () => {
  for (const zone of ['street1', 'street2'] as const) {
    const r = scene(zone)
    r.people = []
    const start = camera(r)
    expect(start).toBe(-extension(r))
    expect(start).toBeLessThan(-200)
    const x = barrier(r)
    Object.assign(r.player, { x: x - 28, y: passY(r) > 130 ? 110 : 160 })
    for (let i = 0; i < 5; i++) step(r, { x: 1, y: passY(r) > 130 ? -0.6 : 0.6 })
    expect(r.player.x).toBeLessThan(x - 25)
    for (let i = 0; i < 290 && r.player.x < 133; i++) step(r, { x: 1, y: 0 })
    expect(r.player.x).toBeGreaterThan(120)
    expect(r.extra.flock).toBeGreaterThan(0)
    expect(camera(r)).toBeGreaterThan(start)
    expect(runSchema.parse(r).extra.flock).toBe(r.extra.flock)
  }
  const bus = scene('bus')
  Object.assign(bus.player, { x: 127, y: 155 })
  step(bus, idle)
  expect(bus.extra.flock).toBe(1)
})
it('Вагон слева доступен пешком. На промежуточной станции пассажиры меняются, выход игрока закрыт', () => {
  const r = scene('car', 'R01')
  expect(doors(r)).toBe(1800)
  for (let t = 0; t < 305; t++) step(r, { x: -1, y: 0 })
  expect(r.player.x).toBeLessThan(-60)
  expect(camera(r)).toBeLessThan(-200)
  const point = localPoint(r, door)
  expect(point.x).toBe(-117)
  Object.assign(r.player, point, { vx: 0, vy: 0 })
  const riders = r.people.filter((p) => p.id >= 5 && p.id <= 8)
  const before = riders.map((p) => p.kind)
  while (r.elapsed < 641) step(r, idle)
  expect(inStation(r)).toBe(true)
  expect(doorOpen(r)).toBe(false)
  expect(riders.every((p) => p.y < 86)).toBe(true)
  expect(highlight(r, context(r))).toBe('wait')
  const copy = runSchema.parse(r)
  while (r.elapsed < 720) {
    step(r, { ...idle, action: 'Выйти' })
    step(copy, { ...idle, action: 'Выйти' })
  }
  expect(copy).toEqual(r)
  expect(riders.every((a, i) => a.kind !== before[i] && a.y > 120)).toBe(true)
  expect(inStation(r)).toBe(false)
  expect(r.zone).toBe('car')
  Object.assign(r.player, point)
  r.elapsed = doors(r)
  step(r, { ...idle, action: 'Выйти' })
  expect(r.zone).toBe('exit')
})
it('Качка сдвигает свободного пассажира постепенно, поручень сохраняет положение', () => {
  for (const brace of [false, true]) {
    const r = scene('car', 'R02')
    r.people = []
    r.elapsed = 511
    Object.assign(r.player, pole)
    if (brace) step(r, { ...idle, action: 'Держаться' })
    while (r.elapsed < 633) {
      const x = r.player.x
      step(r, idle)
      expect(Math.abs(x - r.player.x)).toBeLessThan(1)
    }
    expect(brace ? r.player.x === pole.x : r.player.x < pole.x - 6).toBe(true)
  }
})
it('Автобус, поручень, торможение и восстановление поездки без второй оплаты', () => {
  const r = scene('bus', 'R04')
  Object.assign(r.player, { x: 306, y: 117 })
  r.elapsed = 220
  step(r, { ...idle, action: 'В автобус' })
  expect(onBus(r)).toBe(true)
  expect(goal(r)).toEqual(pole)
  Object.assign(r.player, pole)
  step(r, { ...idle, action: 'Держаться' })
  for (let i = 0; i < 334; i++) step(r, idle)
  expect(r.tally.gripped).toBe(true)
  expect(sway(r)).toBeLessThan(0)
  expect(r.player).toMatchObject(pole)
  const copy = runSchema.parse(r)
  for (let i = 0; i < 87; i++) step(copy, idle)
  expect(copy.zone).toBe('gate')
  expect(copy.spent.coins).toBe(0)
})
it('В обоих направлениях вертикального эскалатора можно стоять справа или идти слева', () => {
  for (const z of ['escalator', 'exit'] as const) {
    const r = scene(z, 'R02')
    const d = incline(r)
    expect(d).toBe(z === 'exit' ? -1 : 1)
    r.people = []
    r.player.x = 192
    const y = r.player.y
    for (let t = 0; t < 60; t++) step(r, idle)
    expect(r.player.y).toBe(y)
    for (let t = 0; t < 60; t++) step(r, { x: 0, y: d })
    expect((r.player.y - y) * d).toBeGreaterThan(18)
    expect((r.player.y - y) * d).toBeLessThan(20)
    r.player.x = 256
    for (let t = 0; t < 980 && r.zone === z; t++) step(r, idle)
    expect(r.zone).not.toBe(z)
  }
  const r = scene('escalator', 'R01')
  r.people = []
  r.player.y = 115
  for (let i = 0; i < 120; i++) step(r, idle)
  expect(r.player.x).toBe(82)
  r.player.y = 150
  for (let i = 0; i < 120; i++) step(r, idle)
  expect(r.player.x).toBeGreaterThan(112)
})
it.each(routeIds)(
  '%s · удержание вправо с явным действием на всех обязательных точках',
  (route) => {
    const r = scene('street1', route)
    const actions = [
      'Взять жетон',
      'Жетон',
      'Войти',
      'В автобус',
      'Выйти',
      'В офис',
      'Приложить',
      'Показать билет',
      'Войти в БЦ',
      'Пропуск',
      'В лифт',
      'Держаться'
    ]
    while (r.status === 'active' && r.tick <= r.total) {
      const a = context(r)
      const press = actions.includes(a) && highlight(r, a) === 'ready' && r.tick % 12 === 0
      step(r, press ? { x: 1, y: 0, action: a } : { x: 1, y: 0 })
      if (r.tick % 255 === 0) runSchema.parse(r)
    }
    expect(r.status, r.zone + ' ' + JSON.stringify(r.player)).toBe('office')
  },
  15000
)
