import { waitingAtLight } from '../sim/traffic'
import { riskZone } from '../sim/pressure'
import { busHere, trainHere } from '../sim/city'
import { streetY } from './street'
import { shoppingBag } from './city'
import { grip } from './bench'
import type { Run } from '../sim/model'
import { doorOpen, seat } from '../sim/model'
import { goal, ready, context, highlight } from '../sim/goals'
import { spriteName } from '../content/catalog'
import { brush, type Brush } from './art'
import { gear } from './gear'
import { scene } from './scene'
const kinds = [
  'baba',
  'promo',
  'ctrlM',
  'ctrlF',
  'scoot',
  'guard',
  'colleague',
  'smoker',
  'courier',
  'nastya',
  'fat',
  'seed'
]
const shadow = '#15112d88'
function marker({ rect }: Brush, x: number, y: number, color: string) {
  rect(x - 7, y, 15, 4, '#13162d')
  for (let j = 0; j < 4; j++) {
    rect(x - 6 + 2 * j, y + 4 + j * 2, 13 - 4 * j, 2, '#141526')
    rect(x - 5 + 2 * j, y + 2 + j * 2, 11 - 4 * j, 2, color)
  }
}
function glow({ rect }: Brush, x: number, y: number, w: number, color: string) {
  rect(x - w, y - 2, w * 2 + 1, 5, shadow)
  rect(x - w + 3, y - 4, w * 2 - 5, 2, color)
  rect(x - w + 3, y + 3, w * 2 - 5, 2, color)
  for (const i of [-1, 1]) rect(x + i * w - 1, y - 2, 3, 5, color)
}
export function paint(b: Brush, r: Run, calm: boolean, equipped: number[] = []) {
  const { rect, draw, c } = b,
    t = calm ? 0 : r.tick,
    p = r.player
  c.save()
  const shake = !calm && r.cool > 21 ? (r.cool % 2) * 2 - 1 : 0
  c.translate(shake, 0)
  scene(b, r, t)
  const target = goal(r),
    bob = calm ? 0 : Math.round(Math.sin(t / 11) * 2)
  const rail = r.zone === 'car' || r.zone === 'platform'
  const mark = rail && target.x === 331
  const signal = highlight(r, context(r))
  const street = r.zone.startsWith('street') || r.zone === 'bus'
  const project = (y: number) => (street ? streetY(y) : Math.round(y))
  const py = project(p.y)
  const ty = project(target.y)
  const available = signal === 'ready'
  const vehicle = mark || r.zone === 'bus' || ((r.zone === 'mcd' || r.zone === 'mck') && r.extra.validated)
  const open = mark ? doorOpen(r) : r.zone === 'bus' ? busHere(r) : vehicle && trainHere(r)
  const shade = available || open ? '#78ffb5' : '#ffce38'
  if (r.zone === 'car' && r.mode !== 'quick' && r.mode !== 'tutorial' && !r.comfort && r.elapsed < 270) {
    rect(166, 73, 6, 9, '#432d36')
    rect(167, 74, 4, 7, '#fff2a1')
  }
  if (vehicle) {
    for (const i of [-1, 1]) {
      rect(target.x + i * 13 - 3, ty - 1, 7, 3, '#201c37')
      rect(target.x + i * 13 - 2, ty, 5, 1, shade)
    }
    rect(target.x - 10, ty + 3, 20, 2, shade)
  } else {
    glow(b, target.x, ty, 14, shade)
    if (signal === 'away' && r.zone !== 'gate') marker(b, target.x, ty - 32 - bob, '#fff393')
  }
  if (r.zone === 'car' && ready(r) && r.mode !== 'quick' && r.comfort !== 3)
    marker(b, seat.x, 62 + bob, '#78ffb5')
  const bike = riskZone(r)
  const people: { a: Run['people'][number] | null; x: number; y: number; id: number }[] = r.people.map((a) => ({
    a,
    x: a.x,
    y: project(a.y),
    id: a.id
  }))
  people.sort((a, b) => a.y - b.y || a.id - b.id)
  if (bike && !bike.warning) people.push({ a: null, x: bike.x, y: streetY(bike.y), id: 99 })
  // Оставляем пассажиров непрозрачными. Цветные подсказки принадлежат полу и двери.
  const actors = [...people, { a: null, x: p.x, y: py, id: 100 }]
  for (const { a, x, y, id } of actors) {
    rect(x - 9, y - 1, 20, 3, shadow)
    rect(x - 6, y - 2, 13, 4, shadow)
    if (id === 99) {
      draw('ch', 'scoot_ride_' + (Math.floor(t / 8) % 2), x - 24, y - 51, true)
      continue
    }
    if (a) {
      const walking = !!(a.lane || a.yielding || a.told) && !(r.zone === 'street1' && waitingAtLight(r, a))
      const name =
        kinds[a.kind] +
        '_' +
        (a.told
          ? 'surprised'
          : walking
            ? 'walk_' + (Math.floor((t + a.id * 5) / 8) % 4)
            : 'idle_' + (Math.floor((t + a.id * 7) / 37) % 3))
      draw('ch', name, x - 16, y - 44, a.lane < 0 || (!a.lane && a.id % 2 === 0))
      if (a.told || a.yielding > 45) marker(b, x, y - 46, '#68f3bc')
    } else {
      if (!r.comfort && signal === 'away') glow(b, x, y, 9, '#fff6db')
      const moving = Math.hypot(p.vx, p.vy) > 3
      const pose = r.asleep
        ? 'sleepy'
        : r.comfort === 3
          ? 'sit_0'
          : r.cool > 15
            ? 'push_' + (r.cool > 21 ? 0 : 1)
            : r.crush >= 30
              ? 'squeeze_' + (Math.floor(t / 8) % 2)
              : moving
                ? 'run_' + (Math.floor(t / 5) % 4)
                : 'idle_' + (Math.floor(t / 28) % 3)
      const base = r.comfort === 3 ? y - 6 : y
      draw('heroes', spriteName(r.hero) + '_' + pose, x - 16, base - 44, p.dir < 0)
      gear(b, equipped, x, base, p.dir)
      if (r.comfort === 1) grip(b, x, y)
      if (r.zone === 'shop' && r.extra.taken) shoppingBag(b, x + 10 * p.dir, y - 4)
      if (r.zone === 'garden' && r.extra.taken) draw('pr', 'seedlings_0', x + 9 * p.dir - 5, y - 21, false, 1.7)
    }
  }
  marker(b, p.x, py - (r.comfort === 3 ? 54 : 51) + bob, available ? shade : '#ffcf35')
  if (r.zone === 'platform' && r.mode === 'tutorial' && !r.started)
    for (let k = 0; k < 8; k++)
      rect(113 + k * 20, 132 - k * 2, 5, 3, k === Math.floor(t / 7) % 8 ? '#fff' : '#ffe276')
  if (r.anger > 10 || r.nerves < 50) {
    rect(p.x - 14, py + 6, 28, 5, '#182034')
    rect(p.x - 13, py + 7, (26 * (r.nerves < 50 ? r.nerves : r.anger)) / 100, 3, '#ff5362')
  }
  if (!calm && r.cool > 20)
    for (let j = 0; j < 4; j++) rect(p.x + p.dir * (26 - r.cool + 14 + j), py - 30 + j * 5, 3, 3, '#ffff94')
  c.restore()
}
export function renderer(canvas: HTMLCanvasElement) {
  const b = brush(canvas.getContext('2d', { alpha: false })!)
  return (run: Run, calm: boolean, equipped: number[] = []) => paint(b, run, calm, equipped)
}
