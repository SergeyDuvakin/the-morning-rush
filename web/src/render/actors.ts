import { type Brush, frame } from './art'
import { type Run, type Passenger } from '../sim/model'
import { spriteName } from '../content/catalog'
import { standingFrame } from './baggage'
import { gear } from './gear'
import { passengers, phase, stride, rearPose, type WalkView } from './gait'
import { bob, fit, seasonal, luggage } from './wardrobe'
import { grip, seated } from './bench'
import { reaction, expression } from './expressions'

const idle = ['idle_0', 'idle_1', 'idle_2'] as const
const dark = '#1a1626'
export function rider(
  b: Brush,
  r: Run,
  a: Passenger,
  x: number,
  y: number,
  d: number,
  t: number,
  street: boolean
) {
  const name = passengers[a.kind]!
  const step = (a.gait ?? 0) >= 3 ? phase(a.stride ?? 0, true) : -1
  const mood = reaction(r, a)
  const rest = t && !mood ? Math.floor((t + a.id * 7) / 37) % 3 : 0
  if (step >= 0) stride(b, name, x, y, d < 0, step)
  else b.draw('ch', name + '_' + (mood ?? idle[rest]), x - 16, y - 44, d < 0)
  const base = y + (step >= 0 ? bob(step) : rest === 1 ? 1 : 0)
  if (mood && step >= 0) expression(b, name, mood, x, base, d < 0)
  if (street && a.kind !== 1 && a.kind !== 11)
    seasonal(b, r, x, base - (a.kind === 0 ? 20 : a.kind === 6 ? 22 : 23), d, a.kind + a.id, t ? step : -1)
  luggage(b, a, x, base, d, t ? step : -1)
}
export function protagonist(
  b: Brush,
  r: Run,
  x: number,
  y: number,
  d: number,
  t: number,
  street: boolean,
  equipped: readonly number[],
  view: WalkView = 'side'
) {
  const name = spriteName(r.hero),
    sit = r.comfort === 3,
    holding = r.comfort === 1
  const pushing = !r.comfort && r.cool > 15
  const moving = !r.comfort && !r.asleep && !pushing && r.extra.walking > 0
  const fast = moving && view === 'side' && Math.hypot(r.player.vx, r.player.vy) > 57
  const step = moving ? phase(r.extra.stride) : -1
  let lean = 0,
    top = y - 44
  // Направление контакта задано сиденьем и поручнем, включая вещи и лицо.
  if (sit || holding) d = 1
  if (sit) {
    seated(b, x, y, r.hero)
    top--
  } else if (moving) {
    stride(b, name, x, y, d < 0, step, fast, view)
    top += bob(step)
    lean = fast ? 1 : 0
  } else {
    let pose: string
    if (r.asleep) pose = 'sleepy'
    else if (pushing) {
      lean = r.cool > 21 ? 1 : 2
      pose = lean === 1 ? 'push_0' : 'push_1'
    } else if (r.crush >= 30 && !holding) {
      pose = 'squeeze_' + (Math.floor(t / 8) % 2)
      top++
    } else {
      const k = holding ? 0 : Math.floor(t / 28) % 3
      pose = idle[k]!
      if (k === 1) top++
    }
    const source = frame('heroes', name + '_' + pose)
    const lift = top - (y - 44)
    if (view === 'up') rearPose(b, source, r.hero, x, y, lean, lift)
    else if (holding) grip(b, x, y, r.hero, standingFrame(source, r.hero, lift))
    else
      b.drawFrame(pose.startsWith('idle') ? standingFrame(source, r.hero, lift) : source, x - 16, y - 44, d < 0)
  }
  if (view !== 'up' && !equipped.includes(5) && (sit || holding || (!moving && !pushing && r.crush < 30))) {
    const body = fit[r.hero]
    const blink = t > 0 && (t + body.hat * 13 + body.eyes) % 237 < 6
    if (r.asleep || blink) {
      // Закрываются обе строки глаза. Оправа Кости и наушники Вари остаются на месте.
      const eye = top + body.eyes,
        first = r.hero === 'kostya' ? -2 : body.offset - 1
      for (let i = 0; i < 2; i++) {
        const u = first + i * (r.hero === 'kostya' ? 4 : 3)
        const left = x + (d < 0 ? -u - 2 : u)
        if (r.hero !== 'kostya') b.rect(left, eye, 2, 1, body.skin)
        b.rect(left, eye + 1, 2, 1, dark)
      }
    }
  }
  gear(b, r, equipped, x, top, d, lean, step, fast, street, view === 'up', !t)
}
