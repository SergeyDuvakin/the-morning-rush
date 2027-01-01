import { rideSteps, clearLane, onFoot, stepIntent } from './steps'
import {
  incline,
  extension,
  detour,
  passY,
  barrier,
  aroundWorks,
  exchange,
  exchanging,
  sway,
  onBus
} from './space'
import { needsDesk } from './goals'
import { railEntry, railTarget, passingLane } from './rail-entry'
import { crowdResistance } from './rules'
import { settle } from './approach'
import { laneY, asForecast } from './timetable'
import { walkerStreet, sidewalk, waitingAtLight } from './traffic'
import { type Run, type Passenger, type Input, round, clamp, distance, doors } from './model'
import { expressCrowd, approachingExit, queueTarget } from './pressure'
import { heroes } from '../content/catalog'
export { populate } from './population'
function bounds(r: Run, p: { x: number; y: number }) {
  const walk = p !== r.player && 'lane' in p && !!p.lane
  p.x = round(clamp(p.x, walk ? -22 - extension(r) : 54 - extension(r), walk ? 471 : 393))
  p.y = round(clamp(p.y, 100, 173))
}
function movePeople(r: Run) {
  const queue = approachingExit(r)
  const size = extension(r)
  const street = r.zone.startsWith('street') || (r.zone === 'bus' && !onBus(r))
  const left = -21 - size,
    right = 469
  for (const p of r.people) {
    if (p.told > 0 && !--p.told) {
      p.yielding = 72
      p.offset = p.y < 137 ? 23 : -23
    }
    if (p.yielding > 0 && !--p.yielding) p.offset = 0
    if (exchange(r, p)) continue
    if (p.lane) {
      if (r.zone === 'street1') walkerStreet(r, p)
      else {
        const pace = r.zone === 'escalator' ? (p.home.y < 130 ? 32 : 17) : p.kind === 8 ? 42 : 23
        p.home.x += (p.lane * pace) / 60
      }
      p.home.x = clamp(p.home.x, left, right)
      if ((p.lane > 0 && p.x >= right - 1) || (p.lane < 0 && p.x <= left + 1)) {
        p.x = p.home.x = p.lane > 0 ? left + 1 : right - 1
      }
      // Дождаться выхода самого пешехода из узкого места, даже если его цель уже прошла ремонт.
      if (size && street && Math.abs(p.x - barrier(r)) < 76) p.home.y = passY(r)
      else if (r.zone === 'street2') p.home.y = p.lane > 0 ? 116 : 159
    }
    if (r.zone === 'car' && r.comfort === 3 && Math.abs(p.x - r.player.x) < 17 && p.y < 145) {
      p.home.x = r.player.x + (p.x < r.player.x ? -27 : 27)
      p.home.y = 151
    }
    if (r.zone === 'gate' && p.id < 4) {
      // Головной пассажир проходит и освобождает очередь.
      const walk = Math.max(0, r.elapsed - p.id * 32)
      p.home.x = Math.min(379 - p.id * 14, 238 - p.id * 20 + walk * 0.64)
      if (p.home.x > 278) p.home.y = p.id % 2 ? 108 : 168
    }
    if (r.zone === 'platform') {
      if (p.id === 0 && r.asked) p.home.y = 151
      if (p.id > 0 && p.id < 4 && r.mode !== 'tutorial' && r.elapsed >= doors(r)) {
        p.home.y = 169
        p.home.x = 268 + p.id * 16
      }
      if (r.mode === 'tutorial' && p.id > 0 && r.player.x > 130) p.home.y = p.id === 1 ? 101 : 163
    }
    const stopped = r.zone === 'street1' && waitingAtLight(r, p)
    const tx = queue ? queueTarget(p) : p.home.x
    const vx = stopped ? 0.5 : street ? 0.96 : p.lane ? 0.82 : 0.55
    if (p.impulse) {
      p.x += p.impulse
      p.impulse = Math.abs(p.impulse) < 0.08 ? 0 : round(p.impulse * 0.88)
    }
    p.x += clamp((tx - p.x) * (street ? 0.19 : 0.09), -vx, vx)
    p.y += clamp((p.home.y + p.offset - p.y) * 0.1, -0.9, 0.9)
    if (size && street) aroundWorks(r, p)
    bounds(r, p)
  }
}
function resolve(r: Run, a: Passenger, b: Passenger | Run['player'], weight: number) {
  const dx = b.x - a.x,
    dy = (b.y - a.y) * 1.625,
    d2 = dx * dx + dy * dy
  if (d2 >= 169) return
  const d = Math.sqrt(d2)
  const force = Math.min(r.zone === 'street1' ? 0.54 : 1.2, (13 - d) * 0.42)
  const nx = d ? dx / d : a.id % 2 ? 1 : -1,
    ny = d ? dy / d / 1.625 : 0
  const part = weight / (weight + a.mass)
  a.x -= nx * force * part
  a.y -= ny * force * part
  b.x += nx * force * (1 - part)
  b.y += ny * force * (1 - part)
  bounds(r, a)
  bounds(r, b)
}
// Повторно используем сетку. Номер узла = индекс пассажира, порядок обхода детерминирован.
const heads = new Int16Array(32 * 9)
const links = new Int16Array(48)
const offsets = [-33, -32, -31, -1, 0, 1, 31, 32, 33]
function pairs(r: Run) {
  heads.fill(-1)
  for (let i = 0; i < r.people.length; i++) {
    const a = r.people[i]!
    if (exchanging(r, a) || a.y < 100 || a.y > 173) continue
    const cell = Math.floor(a.x / 32) + 16 + Math.floor(a.y / 32) * 32
    for (const delta of offsets) {
      for (let j = heads[cell + delta]!; j >= 0; j = links[j]!) resolve(r, r.people[j]!, a, a.mass)
    }
    links[i] = heads[cell]!
    heads[cell] = i
    resolve(r, a, r.player, r.comfort || r.rest > 0 ? 1e6 : 2.8)
  }
}
// Смягчаем небольшую ошибку пальца только при движении к проходу. Вертикальный ввод всегда имеет приоритет.
function steer(r: Run, i: Input) {
  const p = r.player
  if (i.x < 0.36 || Math.abs(i.y) > 0.26) return i
  const z = r.zone
  let y = 0
  if (incline(r) && r.player.x >= 246) return { x: 0, y: i.x * incline(r) }
  if (detour(r)) y = passY(r)
  else if (z === 'street1') y = p.x > 282 ? 123 : 135
  else if (z === 'gate' && p.x < 273) y = needsDesk(r) ? 117 : 133
  else if (z === 'street2' && p.x > 237) y = 115
  else if ((z === 'platform' || z === 'car') && ((p.x > 251 && p.x < 347) || (p.x > -197 && p.x < -101)))
    y = 107
  else if (z === 'office' && !r.extra.stairs)
    y = !r.extra.pass ? 133 : p.y > 147 || (r.route === 'R05' && r.extra.fork === 2) ? 158 : 112
  else if (z === 'transfer' && p.x < 230) y = laneY(r)
  else if (z === 'car' && r.mode === 'tutorial') y = 117
  else if (z === 'shop') y = 160
  else if (z === 'park' || z === 'garden') y = 117
  else if (z === 'mck' || z === 'mcd') y = railTarget(r).y
  else if (z === 'bus') y = 117
  if (!y) return i
  return { x: i.x, y: clamp((y - p.y) / 22, -0.83, 0.83) }
}
const priorX = new Float64Array(48),
  priorY = new Float64Array(48)
function smooth(r: Run, a: Passenger, i: number) {
  const x = priorX[i]!,
    y = priorY[i]!
  const dx = a.x - x,
    dy = a.y - y
  if (Math.abs(dx) > 800 || (Math.abs(dx) > 400 && (x < -17 - extension(r) || x > 465))) return
  const speed2 = dx * dx + dy * dy
  const cap = a.impulse ? 2.3 : 1.25
  if (speed2 > cap * cap) {
    const scale = cap / Math.sqrt(speed2)
    a.x = round(x + dx * scale)
    a.y = round(y + dy * scale)
  }
  const dxReal = a.x - x,
    dyReal = a.y - y
  // Поворот после устойчивого движения. Мелкое касание соседа не зеркалит спрайт.
  if (r.planVersion >= 6) {
    a.facing ??= a.lane < 0 || (!a.lane && a.id % 2 === 0) ? -1 : 1
    a.turn = clamp((a.turn ?? 0) + (dxReal * a.facing < -0.12 ? 1 : -2), 0, 8)
    if (a.turn === 8) {
      a.facing = a.facing === 1 ? -1 : 1
      a.turn = 0
    }
  }
  const walks = dxReal * dxReal + dyReal * dyReal > 0.025 && !(r.zone === 'escalator' && a.y >= 130)
  if (walks) a.stride = round(((a.stride ?? (a.id * 5) % 16) + Math.hypot(dxReal, dyReal)) % 16) % 16
  a.gait = clamp((a.gait ?? 0) + (walks ? 3 : -1), 0, 12)
}
export function crowd(r: Run, i: Input) {
  const p = r.player,
    h = r.hero
  expressCrowd(r)
  const inclineDir = incline(r)
  if (!inclineDir) {
    for (let i = 0; i < r.people.length; i++) {
      const a = r.people[i]!
      priorX[i] = a.x
      priorY[i] = a.y
    }
    movePeople(r)
  }
  let n = 0
  for (const a of r.people)
    if (!a.yielding && Math.abs(p.x - a.x) < 18 && (p.x - a.x) ** 2 + (p.y - a.y) ** 2 < 324) n++
  const anchored = !!r.extra.inspection || settle(r, i)
  const intent = anchored ? { x: 0, y: 0 } : steer(r, i)
  const strength = Math.hypot(intent.x, intent.y),
    moving = strength > 0.14
  const crowdFactor = Math.max(
    0.35,
    1 / (1 + (h === 'tima' ? 0.2 : 0.35) * Math.min(5, n) * crowdResistance(r.planVersion, h))
  )
  const baseSpeed =
    (r.extra.daze > r.tick ? 0.6 : 1) *
    (r.extra.coffeeTime > r.tick ? 1.3 : 1) *
    (r.planVersion < 6 && h === 'baba' ? 60 : r.planVersion < 6 && h === 'gena' ? 66 : heroes[h].speed)
  const stamina =
    (r.tired ? 0.85 : 1) * (h === 'lena' ? (r.zone === 'escalator' ? 0.85 : r.tick < 360 ? 1.35 : 1) : 1)
  const speed = baseSpeed * crowdFactor * stamina
  if (moving) {
    r.rest = 21
    if (Math.abs(i.x) > 0.1) p.dir = i.x > 0 ? 1 : -1
    r.comfort = 0
    r.hold = 0
  } else if (anchored || (r.zone === 'street1' && p.x >= 154 && p.x <= 174 && !r.crossed)) r.rest = 21
  else if (r.rest) r.rest--
  const m = moving && !r.asleep ? (clamp((strength - 0.14) / 0.76, 0, 1) * speed) / strength : 0
  const sliding = r.zone === 'street1' && r.extra.daze > r.tick && asForecast(r) === 'Гололёд'
  const response = sliding ? 0.09 : moving ? 0.32 : 0.38
  p.vx = round(p.vx + (m * intent.x - p.vx) * response)
  // В левом ряду дистанцию уже ограничивает rideSteps. Попутчики за спиной не мешают идти.
  const forward =
    inclineDir && onFoot(r) && !r.asleep ? stepIntent(intent.y, inclineDir) * baseSpeed * stamina : m * intent.y
  p.vy = round(p.vy + (forward * 0.7 - p.vy) * response)
  if (!r.comfort && !r.asleep) {
    if (inclineDir) rideSteps(r, inclineDir)
    else {
      p.x += p.vx / 60
      p.y += p.vy / 60
    }
    if (!inclineDir && r.zone === 'escalator' && p.y >= 130) p.x += 17 / 60
    if (!anchored && h !== 'gena') p.x += sway(r) * (onBus(r) ? 0.35 : 0.86)
  }
  bounds(r, p)
  if (!inclineDir) {
    pairs(r)
    if (n > 0 || r.zone === 'platform' || r.zone === 'gate') pairs(r)

    for (let i = 0; i < r.people.length; i++) {
      const a = r.people[i]!
      if (exchanging(r, a)) {
        smooth(r, a, i)
        continue
      }
      if (r.zone === 'car') {
        const u = a.x < 0 ? a.x + 448 : a.x
        if ((u > 166 && u < 258) || u < 82 || u > 368) a.y = Math.max(a.y, 134)
        if (Math.abs(u - 131) < 14 || Math.abs(u - 331) < 14) a.y = Math.max(a.y, 126)
      }
      if (['car', 'platform', 'mcd', 'mck', 'bus'].includes(r.zone) && r.mode !== 'tutorial') {
        const door = r.zone === 'bus' ? 306 : r.zone === 'mcd' || r.zone === 'mck' ? 340 : 331
        if (!onBus(r) && a.y < 123 && Math.abs(a.x - door) < 23)
          a.y = Math.max(a.y, 123 - Math.max(0, Math.abs(a.x - door) - 11) * 2)
      }
      // Продолжение края кассы плавно сводится к полу, без скачка цели у косяка.
      if (r.zone === 'gate') a.y = Math.max(a.y, 137 - Math.max(0, Math.abs(a.x - 135) - 27) * 1.1)
      if (r.zone === 'mcd' && railEntry(r).required) a.y = Math.min(a.y, passingLane(a.x))
      smooth(r, a, i)
      if (r.zone === 'street1') sidewalk(r, a)
    }
  }
  r.crush = n > 3 ? r.crush + 1 : n <= 2 ? Math.max(0, Math.min(48, r.crush) - 1) : r.crush
  const rate = r.comfort ? 6 : r.crush >= 30 ? -6 * (h === 'varya' ? 0.5 : h === 'kostya' ? 1.2 : 1) : 3
  r.nerves = round(clamp(r.nerves + rate / 60, 0, h === 'lena' ? 115 : 100))
  r.tired = r.nerves < 25 || (r.tired && r.nerves < 35)
  if (r.cool) r.cool--
  if (r.askCool) r.askCool--
  if (r.immune) r.immune--
  if (r.tick - r.lastPush > 60) r.anger = Math.max(0, round(r.anger - 4 / 60))
}
export function ask(r: Run) {
  if (r.askCool) return false
  if (incline(r)) {
    if (!clearLane(r, false)) return false
    r.askCool = 70
    r.tally.asked++
    r.asked = true
    return true
  }
  let p: Passenger | undefined
  let best = 32
  for (const candidate of r.people) {
    if (candidate.yielding || exchanging(r, candidate)) continue
    const gap = distance(candidate, r.player)
    if (gap < best || (gap === best && (!p || candidate.id < p.id))) {
      p = candidate
      best = gap
    }
  }
  if (!p) return false
  p.told = 18
  r.askCool = 90
  r.tally.asked++
  r.asked = true
  return true
}
export function push(r: Run) {
  if (r.cool || r.asleep || r.comfort) return false
  const h = r.hero,
    dir = r.player.dir
  r.cool = 27
  let cost = 0
  if (incline(r)) {
    if (clearLane(r, true)) cost = 12
  } else
    for (const p of r.people) {
      if (exchanging(r, p)) continue
      const dx = (p.x - r.player.x) * dir
      if (dx < 0 || dx > (h === 'rustam' ? 32 : h === 'gena' ? 20 : 24) || Math.abs(p.y - r.player.y) > 9)
        continue
      p.impulse = (dir * (h === 'gena' ? 2.7 : h === 'tima' || h === 'kostya' ? 1.5 : 2.1)) / p.mass
      if (!cost) r.extra.speaker = { id: p.id, until: r.tick + 86, line: (p.id + r.tally.pushHits) % 5 }
      p.yielding = 54
      p.offset = p.y < 137 ? 15 : -15
      bounds(r, p)
      if (r.zone === 'street1') sidewalk(r, p)
      cost = Math.max(cost, p.kind === 0 ? 20 : 12)
    }
  if (!cost) return false
  r.tally.pushHits++
  r.lastPush = r.tick
  if (!r.immune) r.anger = Math.min(100, r.anger + cost * (h === 'gena' ? 1.5 : 1))
  return true
}
