import { camera, incline, outdoors, onBus, sway, exchanging, doorway } from '../sim/space'
import { carOrigin } from '../sim/model'
import { slopeX, slopeY } from './transit'
import { rainfall } from './street'
import { asForecast } from '../sim/timetable'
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
  const view = camera(r),
    slope = incline(r)
  const drift = calm ? 0 : Math.round(sway(r) * 1.7)
  c.translate(shake - view + drift, 0)
  scene(b, r, t)
  const target = goal(r),
    bob = calm ? 0 : Math.round(Math.sin(t / 11) * 2)
  const rail = r.zone === 'car' || r.zone === 'platform'
  const mark = rail && target.x === 331 + carOrigin(r)
  const signal = highlight(r, context(r))
  const street = outdoors(r)
  const px = slope ? slopeX(p.x, p.y) : p.x
  const tx = slope ? slopeX(target.x, target.y) : target.x
  const targetX = Math.max(view + 18, Math.min(view + 429, tx))
  const project = (y: number) => (street ? streetY(y) : slope ? slopeY(y) : Math.round(y))
  const py = project(p.y)
  const ty = project(target.y)
  const available = signal === 'ready'
  const vehicle =
    mark || (r.zone === 'bus' && !onBus(r)) || ((r.zone === 'mcd' || r.zone === 'mck') && r.extra.validated)
  const open = mark ? doorOpen(r) : r.zone === 'bus' ? busHere(r) : vehicle && trainHere(r)
  const shade = available || open ? '#78ffb5' : '#ffce38'
  if (r.zone === 'car' && r.mode !== 'quick' && r.mode !== 'tutorial' && !r.comfort && r.elapsed < 270) {
    rect(166 + carOrigin(r), 73, 6, 9, '#432d36')
    rect(167 + carOrigin(r), 74, 4, 7, '#fff2a1')
  }
  if (vehicle) {
    for (const i of [-1, 1]) {
      rect(targetX + i * 13 - 3, ty - 1, 7, 3, '#201c37')
      rect(targetX + i * 13 - 2, ty, 5, 1, shade)
    }
    rect(targetX - 10, ty + 3, 20, 2, shade)
  } else {
    glow(b, targetX, ty, 14, shade)
    if (signal === 'away' && r.zone !== 'gate') marker(b, targetX, ty - 32 - bob, '#fff393')
  }
  if (r.zone === 'car' && ready(r) && r.mode !== 'quick' && r.comfort !== 3)
    marker(b, seat.x + carOrigin(r), 62 + bob, '#78ffb5')
  const bike = riskZone(r)
  const actors = r.people.filter((a) => a.x > view - 22 && a.x < view + 470)
  actors.sort((a, b) => a.y - b.y || a.id - b.id)
  for (let k = 0; k <= actors.length + 1; k++) {
    const a = actors[k]
    const rider = k === actors.length
    if (rider && (!bike || bike.warning)) continue
    const id = a ? a.id : rider ? 99 : 100
    const x = a ? (slope ? slopeX(a.x, a.y) : a.x) : rider ? bike!.x : px
    const y = a ? project(a.y) : rider ? streetY(bike!.y) : py
    const boarding = a && exchanging(r, a) && a.y < 116
    if (boarding && a.y <= 85) continue
    const landing = slope && a && (a.y < 100 || a.y > 173)
    if (landing) {
      c.save()
      c.globalAlpha = Math.max(0, Math.min(1, (a.y - 85) / 15, (188 - a.y) / 15))
    }
    if (boarding) {
      c.save()
      c.beginPath()
      const door = doorway(r, a)
      c.rect(door - 14, 50, 28, 50)
      c.rect(door - 30, 100, 60, 35)
      c.clip()
      if (a.y < 101) {
        const scale = 1 - 0.032 * (101 - a.y)
        c.translate(x, y)
        c.scale(scale, scale)
        c.translate(-x, -y)
      }
    }
    rect(x - 9, y - 1, 20, 3, shadow)
    rect(x - 6, y - 2, 13, 4, shadow)
    if (id === 99) {
      draw('ch', 'scoot_ride_' + (Math.floor(t / 8) % 2), x - 24, y - 51, true)
      continue
    }
    if (a) {
      const walking =
        !!(
          exchanging(r, a) ||
          (slope && a.x < 224) ||
          (a.lane && !(r.zone === 'escalator' && a.y >= 130)) ||
          a.yielding ||
          a.told
        ) && !(r.zone === 'street1' && waitingAtLight(r, a))
      const name =
        kinds[a.kind] +
        '_' +
        (a.told
          ? 'surprised'
          : walking
            ? 'walk_' + (Math.floor((t + a.id * 5) / 8) % 4)
            : 'idle_' + (Math.floor((t + a.id * 7) / 37) % 3))
      draw('ch', name, x - 16, y - 44, a.lane < 0 || (!a.lane && a.id % 2 === 0))
      if (boarding || landing) c.restore()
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
  marker(b, px, py - (r.comfort === 3 ? 54 : 51) + bob, available ? shade : '#ffcf35')
  if (r.zone === 'platform' && r.mode === 'tutorial' && !r.started)
    for (let k = 0; k < 8; k++)
      rect(113 + k * 20, 132 - k * 2, 5, 3, k === Math.floor(t / 7) % 8 ? '#fff' : '#ffe276')
  if (r.anger > 10 || r.nerves < 50) {
    rect(px - 14, py + 6, 28, 5, '#182034')
    rect(px - 13, py + 7, (26 * (r.nerves < 50 ? r.nerves : r.anger)) / 100, 3, '#ff5362')
  }
  if (!calm && r.cool > 20)
    for (let j = 0; j < 4; j++) rect(px + p.dir * (26 - r.cool + 14 + j), py - 30 + j * 5, 3, 3, '#ffff94')
  c.restore()
  if (street && asForecast(r) === 'Дождь') rainfall(b, t)
}
export function renderer(canvas: HTMLCanvasElement) {
  const b = brush(canvas.getContext('2d', { alpha: false })!)
  return (run: Run, calm: boolean, equipped: number[] = []) => paint(b, run, calm, equipped)
}
