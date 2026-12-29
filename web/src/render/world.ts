import { outerwear, luggage, lap } from './wardrobe'
import { encounter } from '../sim/encounters'
import { particles } from './neighbourhood'
import { camera, incline, outdoors, onBus, sway, exchanging, doorway } from '../sim/space'
import { carOrigin } from '../sim/model'
import { visitor, speech } from './speech'
import { rainfall } from './street'
import { asForecast } from '../sim/timetable'
import { riskZone } from '../sim/pressure'
import { busHere, trainHere } from '../sim/city'
import { streetY } from './street'
import { shoppingBag } from './city'
import { grip, seatedFeet } from './bench'
import type { Run, Passenger } from '../sim/model'
import { doorOpen, seat } from '../sim/model'
import { goal, ready, context, highlight } from '../sim/goals'
import { spriteName } from '../content/catalog'
import { brush, type Brush } from './art'
import { gear } from './gear'
import { scene } from './scene'
const actors: Passenger[] = []
const byFeet = (a: Passenger, b: Passenger) => Math.round(a.y) - Math.round(b.y) || a.id - b.id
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
  const view = camera(r),
    slope = incline(r)
  const drift = calm ? 0 : Math.round(sway(r) * 1.7)
  c.translate(-view + drift, 0)
  scene(b, r, t)
  if (slope) {
    c.restore()
    return
  }
  const target = goal(r),
    bob = calm ? 0 : Math.round(Math.sin(t / 11) * 2)
  const rail = r.zone === 'car' || r.zone === 'platform'
  const mark = rail && target.x === 331 + carOrigin(r)
  const signal = highlight(r, context(r))
  const street = outdoors(r)
  const px = p.x
  const tx = target.x
  const targetX = Math.max(view + 18, Math.min(view + 429, tx))
  const project = (y: number) => (street ? streetY(y) : Math.round(y))
  const py = project(p.y)
  const ty = project(target.y)
  const available = signal === 'ready'
  const vehicle =
    mark || (r.zone === 'bus' && !onBus(r)) || ((r.zone === 'mcd' || r.zone === 'mck') && r.extra.validated)
  const open = mark ? doorOpen(r) : r.zone === 'bus' ? busHere(r) : vehicle && trainHere(r)
  const shade = available || open ? '#78ffb5' : '#ffce38'
  if (vehicle && r.zone !== 'car') {
    for (const i of [-1, 1]) {
      rect(targetX + i * 13 - 3, ty - 1, 7, 3, '#201c37')
      rect(targetX + i * 13 - 2, ty, 5, 1, shade)
    }
    rect(targetX - 10, ty + 3, 20, 2, shade)
  } else if (!vehicle) {
    glow(b, targetX, ty, 14, shade)
    if (signal === 'away' && r.zone !== 'gate') marker(b, targetX, ty - 32 - bob, '#fff393')
  }
  if (r.zone === 'car' && !r.comfort && ready(r) && r.mode !== 'quick')
    marker(b, seat.x + carOrigin(r), 62 + bob, '#78ffb5')
  const bike = riskZone(r)
  actors.length = 0
  for (const person of r.people) if (person.x > view - 22 && person.x < view + 470) actors.push(person)
  actors.sort(byFeet)
  for (let k = 0; k <= actors.length + 1; k++) {
    const a = actors[k]
    const rider = k === actors.length
    if (rider && (!bike || bike.warning)) continue
    const id = a ? a.id : rider ? 99 : 100
    const x = a ? a.x : rider ? bike!.x : px
    const y = a ? project(a.y) : rider ? streetY(bike!.y) : py
    const boarding = a && exchanging(r, a) && a.y < 116
    if (boarding && a.y <= 85) continue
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
      const walking = (a.gait ?? 0) >= 3
      const name =
        kinds[a.kind] +
        '_' +
        (a.told
          ? 'surprised'
          : walking
            ? 'walk_' + Math.floor((a.stride ?? 0) / 4)
            : 'idle_' + (Math.floor((t + a.id * 7) / 37) % 3))
      const face = a.facing ?? (a.lane < 0 || (!a.lane && a.id % 2 === 0) ? -1 : 1)
      draw('ch', name, x - 16, y - 44, face < 0)
      if (!boarding) {
        if (street && a.kind !== 1 && a.kind !== 11) outerwear(b, r, x, y, face, a.kind + a.id)
        luggage(b, a, x, y, face, walking)
      }
      if (boarding) c.restore()
      if (a.told || a.yielding > 45) marker(b, x, y - 46, '#68f3bc')
    } else {
      if (!r.comfort && signal === 'away') glow(b, x, y, 9, '#fff6db')
      const moving = r.extra.walking > 0 && !r.comfort
      const pose =
        r.asleep && r.comfort !== 3
          ? 'sleepy'
          : r.comfort === 3
            ? 'sit_0'
            : r.cool > 15
              ? 'push_' + (r.cool > 21 ? 0 : 1)
              : r.crush >= 30 && !moving
                ? 'squeeze_' + (Math.floor(t / 8) % 2)
                : moving
                  ? (Math.hypot(p.vx, p.vy) > 57 ? 'run_' : 'walk_') + Math.floor(r.extra.stride / 5)
                  : 'idle_' + (Math.floor(t / 28) % 3)
      const base = r.comfort === 3 ? y - 6 : y
      draw('heroes', spriteName(r.hero) + '_' + pose, x - 16, base - 44, p.dir < 0)
      if (r.comfort === 3) {
        seatedFeet(b, x, base, r.hero)
        lap(b, r, x, base)
      }
      if (street && !equipped.includes(8)) outerwear(b, r, x, base + (r.hero === 'tima' ? 5 : 0), p.dir, 3)
      gear(b, equipped, x, base + (r.comfort === 3 ? 5 : 0) + (r.hero === 'tima' ? 4 : 0), p.dir)
      if (r.comfort === 1) grip(b, x, y, r.hero)
      if (r.zone === 'shop' && r.extra.taken) shoppingBag(b, x + 10 * p.dir, y - 4)
      if (r.zone === 'garden' && r.extra.taken) draw('pr', 'seedlings_0', x + 9 * p.dir - 5, y - 21, false, 1.7)
    }
  }
  marker(b, px, py - (r.comfort === 3 ? 54 : 51) + bob, available ? shade : '#ffcf35')
  if (r.zone === 'platform' && r.mode === 'tutorial' && !r.started)
    for (let k = 0; k < 8; k++)
      rect(113 + k * 20, 132 - k * 2, 5, 3, k === Math.floor(t / 7) % 8 ? '#fff' : '#ffe276')
  visitor(b, r)
  const voice = r.extra.speaker
  if (voice) {
    const who = actors.find((a) => a.id === voice.id)
    if (who) speech(b, r, who.x, project(who.y) - 46, voice.line)
  }
  const story = encounter(r)
  if (story && !voice && !r.extra.escort && !r.extra.offer && !r.comfort && !r.selectedDoor) {
    const { actor, request, kind } = story
    const age = r.elapsed % 720
    if (
      (kind === 1 && age > 564) ||
      (age >= 160 && age <= 330) ||
      Math.hypot(p.x - actor.x, p.y - actor.y) < 30
    )
      speech(b, r, actor.x, actor.y - 47, kind === 1 && age > 564 ? 'МОЯ СТАНЦИЯ!' : request.ask)
  }
  if (r.anger > 10 || r.nerves < 50) {
    rect(px - 14, py + 6, 28, 5, '#182034')
    rect(px - 13, py + 7, (26 * (r.nerves < 50 ? r.nerves : r.anger)) / 100, 3, '#ff5362')
  }
  if (!calm && r.cool > 20)
    for (let j = 0; j < 4; j++) rect(px + p.dir * (26 - r.cool + 14 + j), py - 30 + j * 5, 3, 3, '#ffff94')
  c.restore()
  if (street && !calm) particles(b, r, t)
  if (street && !calm && asForecast(r) === 'Дождь') rainfall(b, t)
}
export function renderer(canvas: HTMLCanvasElement) {
  const b = brush(canvas.getContext('2d', { alpha: false })!)
  return (run: Run, calm: boolean, equipped: number[] = []) => paint(b, run, calm, equipped)
}
