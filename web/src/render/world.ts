import type { Run } from '../sim/model'
import { distance, doorOpen } from '../sim/model'
import { goal, ready, actionPoint, context, highlight } from '../sim/goals'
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
  const close = signal !== 'away'
  const available = signal === 'ready'
  const shade = available || (mark && doorOpen(r)) ? '#78ffb5' : '#ffce38'
  glow(b, target.x, target.y, 14, shade)
  if (r.zone === 'car' && ready(r) && r.mode !== 'quick') glow(b, 215, 113, 11, '#70ffd0')
  const people = r.people.map((a) => ({ a, x: a.x, y: a.y, id: a.id }))
  // При посадке герой остаётся читаемым даже в нескольких рядах выходящих пассажиров.
  const actors = [...people, { a: null, x: p.x, y: p.y, id: 100 }].sort((a, b) =>
    close && a.a !== b.a && (!a.a || !b.a) ? (a.a ? -1 : 1) : a.y - b.y || a.id - b.id
  )
  for (const { a, x, y } of actors) {
    rect(x - 9, y - 1, 18, 3, shadow)
    rect(x - 6, y - 2, 12, 5, shadow)
    if (a) {
      const overlapsHero = y > p.y && Math.abs(x - p.x) < 18 && y - p.y < 38
      const overlapsObject = Math.abs(x - target.x) < 16 && Math.abs(y - target.y) < 28
      if (overlapsHero || overlapsObject) c.globalAlpha = overlapsHero ? (close ? 0.64 : 0.32) : 0.66
      const walking = !!(a.lane || a.yielding || a.told)
      const name =
        kinds[a.kind] +
        '_' +
        (a.told
          ? 'surprised'
          : walking
            ? 'walk_' + (Math.floor((t + a.id * 5) / 8) % 4)
            : 'idle_' + (Math.floor((t + a.id * 7) / 37) % 3))
      draw('ch', name, x - 16, y - 44, a.lane < 0 || (!a.lane && a.id % 2 === 0))
      c.globalAlpha = 1
      if (a.told || a.yielding > 45) marker(b, x, y - 46, '#68f3bc')
    } else {
      if (!close) glow(b, x, y, 10, '#fff6db')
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
      draw('heroes', spriteName(r.hero) + '_' + pose, x - 16, y - 44, p.dir < 0)
      gear(b, equipped, x, y, p.dir)
    }
  }
  marker(b, p.x, p.y - 52 + bob, close && available ? shade : '#ffcf35')
  if (close) {
    rect(target.x - 11, target.y + 3, 23, 2, shade)
    for (const dir of [-1, 1]) rect(target.x + dir * 14 - 1, target.y - 2, 3, 5, shade)
  } else if (distance(p, target) > 23 || actionPoint(r)) {
    if (mark) {
      const y = 55 - bob
      rect(327, y, 8, 15, '#151326')
      rect(329, y + 1, 4, 14, shade)
      marker(b, 331, y + 12, shade)
      rect(315, 93, 3, 14, shade)
      rect(345, 93, 3, 14, shade)
      glow(b, 331, 106, 14, shade)
    } else {
      marker(b, target.x, target.y - 31 - bob, '#fff393')
      glow(b, target.x, target.y, 14, shade)
    }
  }
  if (r.zone === 'car' && ready(r) && r.mode !== 'quick' && !r.comfort) marker(b, 215, 82 + bob, '#56facc')
  if (r.zone === 'platform' && r.mode === 'tutorial' && !r.started)
    for (let k = 0; k < 8; k++)
      rect(113 + k * 20, 132 - k * 2, 5, 3, k === Math.floor(t / 7) % 8 ? '#fff' : '#ffe276')
  if (r.anger > 10 || r.nerves < 50) {
    rect(p.x - 14, p.y + 6, 28, 5, '#182034')
    rect(p.x - 13, p.y + 7, (26 * (r.nerves < 50 ? r.nerves : r.anger)) / 100, 3, '#ff5362')
  }
  if (!calm && r.cool > 20)
    for (let j = 0; j < 4; j++) rect(p.x + p.dir * (26 - r.cool + 14 + j), p.y - 30 + j * 5, 3, 3, '#ffff94')
  c.restore()
}
export function renderer(canvas: HTMLCanvasElement) {
  const b = brush(canvas.getContext('2d', { alpha: false })!)
  return (run: Run, calm: boolean, equipped: number[] = []) => paint(b, run, calm, equipped)
}
