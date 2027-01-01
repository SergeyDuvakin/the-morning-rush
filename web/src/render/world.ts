import { signalColor } from './theme'
import { arc, coverEdge } from './contact'
import { protagonist, rider as passenger } from './actors'
import { encounter } from '../sim/encounters'
import { particles } from './neighbourhood'
import { incline, outdoors, onBus, inStation, sway, exchanging, doorway } from '../sim/space'
import { carOrigin } from '../sim/model'
import { visitor, speech } from './speech'
import { rainfall } from './street'
import { asForecast, stopInterval } from '../sim/timetable'
import { riskZone } from '../sim/pressure'
import { busHere, trainHere } from '../sim/city'
import { streetY } from './street'
import type { Run } from '../sim/model'
import { Motion, type Spot } from './motion'
import { doorOpen, seat } from '../sim/model'
import { goal, ready, context, highlight } from '../sim/goals'
import { brush, type Brush } from './art'
import { scene } from './scene'
const still = new Motion()
const actors: Spot[] = []
const sides = [-1, 1] as const
const byFeet = (a: Spot, b: Spot) => Math.round(a.y) - Math.round(b.y) || a.current.id - b.current.id
const shadow = '#15112d88'
// Одна локальная маска на кадр тесного контакта. Пиксели спрайта берутся
// из того же прохода, что и обычная фигура. Прозрачность соседей не меняется.
function layer() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  return brush(canvas.getContext('2d')!)
}
let figure: Brush | undefined, border: Brush | undefined
function contour(c: CanvasRenderingContext2D, img: HTMLCanvasElement, x: number, y: number) {
  const dst = (border ??= layer()).c
  dst.clearRect(0, 0, 64, 64)
  dst.drawImage(img, -1, 0)
  dst.drawImage(img, 1, 0)
  dst.drawImage(img, 0, -1)
  dst.drawImage(img, 0, 1)
  dst.globalCompositeOperation = 'destination-out'
  dst.drawImage(img, 0, 0)
  dst.globalCompositeOperation = 'source-in'
  dst.fillStyle = signalColor.outline
  dst.fillRect(0, 0, 64, 64)
  dst.globalCompositeOperation = 'source-over'
  c.drawImage(dst.canvas, Math.round(x) - 32, y - 55)
}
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
  for (const i of sides) rect(x + i * w - 1, y - 2, 3, 5, color)
}
export function paint(b: Brush, r: Run, calm: boolean, equipped: number[] = [], frame = still.sample(r, 1)) {
  const { rect, draw, c } = b,
    t = calm ? 0 : r.tick,
    p = r.player
  c.save()
  const view = frame.view,
    slope = incline(r)
  const drift = calm ? 0 : Math.round(sway(r) * 1.7)
  const recoil = frame.offset(calm)
  const dx = slope ? 0 : frame.direction * recoil
  const dy = slope * recoil
  c.translate(-view + drift + dx, dy)
  scene(b, r, t, equipped, frame)
  if (slope) {
    c.restore()
    coverEdge(c, dx, dy)
    return
  }
  const target = goal(r),
    bob = calm ? 0 : Math.round(Math.sin(t / 11) * 2)
  const rail = r.zone === 'car' || r.zone === 'platform'
  const mark = rail && target.x === 331 + carOrigin(r)
  const signal = highlight(r, context(r))
  const street = outdoors(r)
  const outsideAir = street || r.zone === 'park' || r.zone === 'garden' || r.zone === 'mcd' || r.zone === 'mck'
  const px = Math.round(frame.hero.x)
  const tx = target.x
  const targetX = Math.max(view + 18, Math.min(view + 429, tx))
  const project = street ? streetY : Math.round
  const py = project(frame.hero.y)
  const ty = project(target.y)
  const available = signal === 'ready'
  const vehicle =
    mark || (r.zone === 'bus' && !onBus(r)) || ((r.zone === 'mcd' || r.zone === 'mck') && r.extra.validated)
  const open = mark ? doorOpen(r) : r.zone === 'bus' ? busHere(r) : vehicle && trainHere(r)
  const shade = available || open ? signalColor.ready : signalColor.target
  if (vehicle && r.zone !== 'car') {
    for (const i of sides) {
      rect(targetX + i * 13 - 3, ty - 1, 7, 3, '#201c37')
      rect(targetX + i * 13 - 2, ty, 5, 1, shade)
    }
    rect(targetX - 10, ty + 3, 20, 2, shade)
  } else if (!vehicle) {
    glow(b, targetX, ty, 14, shade)
    if (signal === 'away' && r.zone !== 'gate') marker(b, targetX, ty - 32 - bob, '#fff393')
  }
  if (r.zone === 'car' && !r.comfort && ready(r) && r.mode !== 'quick')
    marker(b, seat.x + carOrigin(r), 62 + bob, signalColor.ready)
  const bike = riskZone(r)
  actors.length = 0
  let crowded = false
  for (let i = 0; i < r.people.length; i++) {
    const person = frame.people[i]!
    if (person.x > view - 22 && person.x < view + 470) {
      actors.push(person)
      if (Math.abs(person.x - px) < 14) {
        const gap = project(person.y) - py
        if (gap > 0 && gap <= 21) crowded = true
      }
    }
  }
  actors.sort(byFeet)
  // Подмешиваем героя и самокатчика в порядок по ступням без записи в объекты поездки.
  let k = 0,
    heroY = py,
    scooterY = bike && !bike.warning ? streetY(bike.y) : Infinity
  while (k < actors.length || heroY !== Infinity || scooterY !== Infinity) {
    const next = actors[k]
    const nextY = next ? project(next.y) : Infinity
    const y = Math.min(nextY, heroY, scooterY)
    const a = nextY === y ? next?.current : undefined
    const rider = !a && scooterY === y
    if (a) {
      k++
    } else if (rider) scooterY = Infinity
    else heroY = Infinity
    const x = Math.round(a ? next!.x : rider ? bike!.x : px)
    const boarding = a && exchanging(r, a) && next!.y < 116
    if (boarding && next!.y <= 85) continue
    if (boarding) {
      c.save()
      c.beginPath()
      const door = doorway(r, a)
      c.rect(door - 14, 50, 28, 50)
      c.rect(door - 30, 100, 60, 35)
      c.clip()
      if (next!.y < 101) {
        const scale = 1 - 0.032 * (101 - next!.y)
        c.translate(x, y)
        c.scale(scale, scale)
        c.translate(-x, -y)
      }
    }
    rect(x - 9, y - 1, 20, 3, shadow)
    rect(x - 6, y - 2, 13, 4, shadow)
    if (rider) {
      draw('ch', 'scoot_ride_' + (Math.floor(t / 8) % 2), x - 24, y - 51, true)
      continue
    }
    if (a) {
      const face = a.facing ?? (a.lane < 0 || (!a.lane && a.id % 2 === 0) ? -1 : 1)
      passenger(b, r, a, x, y, face, t, outsideAir)
      if (boarding) c.restore()
      if (a.told || a.yielding > 45) marker(b, x, y - 46, signalColor.reply)
    } else {
      if (!r.comfort && signal === 'away') glow(b, x, y, 9, '#fff6db')
      const target = crowded ? (figure ??= layer()) : b
      if (crowded) target.c.clearRect(0, 0, 64, 64)
      protagonist(target, r, crowded ? 32 : x, crowded ? 55 : y, p.dir < 0 ? -1 : 1, t, outsideAir, equipped)
    }
  }
  // В давке приоритет у силуэта героя. Тень остаётся в общем порядке по ступням.
  if (crowded && figure) {
    c.drawImage(figure.c.canvas, px - 32, py - 55)
    contour(c, figure.c.canvas, px, py)
  }
  marker(
    b,
    px,
    py - (equipped.includes(4) ? 58 : r.comfort === 3 ? 54 : 51) + bob,
    available ? shade : signalColor.hero
  )
  if (r.zone === 'platform' && r.mode === 'tutorial' && !r.started)
    for (let k = 0; k < 8; k++)
      rect(113 + k * 20, 132 - k * 2, 5, 3, k === Math.floor(t / 7) % 8 ? '#fff' : '#ffe276')
  visitor(b, r)
  const voice = r.extra.speaker
  if (voice) {
    const who = actors.find((a) => a.current.id === voice.id)
    if (who) speech(b, r, who.x, project(who.y) - 46, voice.line)
  }
  const story = encounter(r)
  if (story && !voice && !r.extra.escort && !r.extra.offer && !r.comfort && !r.selectedDoor) {
    const { actor, request, kind } = story
    const age = r.elapsed % stopInterval
    const wake = kind === 1 && inStation(r)
    if (wake || (age >= 160 && age <= 330) || Math.hypot(p.x - actor.x, p.y - actor.y) < 30) {
      const spot = actors.find((a) => a.current === actor) ?? actor
      speech(b, r, spot.x, spot.y - 47, wake ? 'МОЯ СТАНЦИЯ!' : request.ask)
    }
  }
  if (r.anger > 10 || r.nerves < 50) {
    rect(px - 14, py + 6, 28, 5, '#182034')
    rect(px - 13, py + 7, (26 * (r.nerves < 50 ? r.nerves : r.anger)) / 100, 3, '#ff5362')
  }
  if (frame.contact()) arc(b, px + frame.direction * 12, py - 18, frame.direction, 0)
  c.restore()
  coverEdge(c, dx, dy)
  if (outsideAir && !calm) particles(b, r, t)
  if (outsideAir && !calm && asForecast(r) === 'Дождь') rainfall(b, t)
}
export function renderer(canvas: HTMLCanvasElement) {
  const b = brush(canvas.getContext('2d', { alpha: false })!)
  return (run: Run, calm: boolean, equipped: number[] = [], frame?: Motion) =>
    paint(b, run, calm, equipped, frame)
}
