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
import { settle } from './approach'
import { laneY, asForecast } from './timetable'
import { walkerStreet, sidewalk, waitingAtLight } from './traffic'
import { type Run, type Passenger, type Input, random, round, clamp, distance, doors } from './model'
import { expressCrowd } from './pressure'
import { heroes } from '../content/catalog'
const amount = {
  street1: 6,
  gate: 12,
  escalator: 8,
  platform: 17,
  car: 24,
  exit: 10,
  street2: 7,
  bus: 8,
  mcd: 16,
  mck: 13,
  transfer: 16,
  office: 11,
  shop: 8,
  garden: 6,
  park: 5
}
export function populate(r: Run, count = r.mode === 'tutorial' ? 3 : r.mode === 'quick' ? 18 : amount[r.zone]) {
  if (count < 30 && (r.mode === 'ranked' || r.mode === 'practice')) {
    const factor = r.dayId >= 4 && r.dayId % 5 === 1 ? 1.15 : r.dayId % 5 === 0 ? 0.9 : 1
    count = Math.min(48, Math.round((count + (r.route === 'R01' ? 0 : Number(r.route.slice(-1)))) * factor))
  }
  const size = extension(r)
  const slope = incline(r)
  if (slope && count < 30) count = r.zone === 'exit' ? 6 : 5
  if (size && count < 40) count = Math.min(48, count + (r.zone === 'car' ? 6 : 4))
  r.people = []
  const train = r.zone === 'car',
    platform = r.zone === 'platform',
    street = r.zone.startsWith('street')
  for (let i = 0; i < count; i++) {
    let x = 74 + random(r) * 302,
      y = 103 + random(r) * 67
    let kind = Math.floor(random(r) * 12)
    // Соседние участники потока отличаются силуэтами. Специальные группы задаются ниже.
    if (r.planVersion === 4) {
      for (let j = 0; j < 11 && r.people.slice(-6).some((a) => a.kind === kind); j++) kind = (kind + 5) % 12
    }
    let lane = i % 2 ? 1 : -1
    if (train || platform || r.zone === 'gate') lane = 0
    if (street) y = i % 2 ? 116 : 159
    if (r.zone === 'street1' && x >= 166 && x <= 270) x = lane > 0 ? 136 + (i % 3) * 12 : 287 + (i % 5) * 14
    if (r.zone === 'street1' && i < 3) {
      if (r.schedule?.event === 'couriers') kind = 8
      if (r.schedule?.event === 'market') {
        kind = i === 0 ? 1 : 0
        x = 282 + i * 15
        y = i === 0 ? 121 : 111
        lane = 0
      }
    }
    if (r.zone === 'transfer' && i < 6) {
      y = 102 + i * 4
      lane = -1
    }
    if (r.zone === 'gate' && i < 4) {
      x = 238 - i * 20
      y = 135
    }
    if (platform && i === 0) {
      x = 312
      y = 111
    }
    if (r.mode === 'tutorial' && i > 0) {
      x = 155 + i * 28
      y = 141
    }
    if (platform && i > 0 && i < 4 && r.mode !== 'tutorial') {
      x = 320 + i * 6
      y = 103
    }
    if (r.zone === 'escalator') {
      y = i % 3 ? 150 : 115
      x = (i * 303) / Math.max(1, count - 1) + 75
      lane = 1
    }
    if (train && y < 131 && x < 236) y += 33
    if (i !== 0 && (platform || train) && x > 303 && x < 354 && y < 128) y += 28
    if (x < 112 && y > 111 && y < 154) x += 55
    if (street && size && i >= count - 4) {
      x = 40 - size + ((i + 4 - count) * size) / 4
      y = i % 2 ? 116 : 159
      lane = i % 2 ? 1 : -1
    }
    if (train && size) {
      const other = i === 7 || i === 8 || i >= count - Math.floor(count * 0.36)
      x = 63 + ((i * 113) % 311) - (other ? 448 : 0)
      y = 134 + (i % 3) * 16
      if (i === 5 || i === 6 || i === 7 || i === 8) x = (i % 2 ? 112 : 352) - (other ? 448 : 0)
    }
    if (slope) {
      x = (i % 2 ? 188 : 254) + ((i % 3) - 1) * 11
      y = 106 + (Math.floor(i / 2) * 60) / Math.max(1, Math.ceil(count / 2) - 1) + (i % 2) * 4
      lane = 0
    }
    if (r.zone === 'street1' && x > 165 && x < 271) x = x < 218 ? 165 : 271
    r.people.push({
      x,
      y,
      home: { x, y },
      offset: 0,
      kind,
      lane,
      id: i,
      mass: kind === 10 ? 1.6 : kind === 11 ? 0.8 : 1,
      told: 0,
      yielding: 0
    })
  }
}
function bounds(r: Run, p: { x: number; y: number }) {
  const walk = p !== r.player && (r.zone.startsWith('street') || (r.zone === 'bus' && !onBus(r)))
  p.x = round(clamp(p.x, walk ? -22 - extension(r) : 54 - extension(r), walk ? 471 : 393))
  p.y = round(clamp(p.y, 100, 173))
}
function movePeople(r: Run) {
  const size = extension(r),
    slope = incline(r)
  const street = r.zone.startsWith('street') || (r.zone === 'bus' && !onBus(r))
  const left = street ? -19 - size : 52,
    right = street ? 467 : 395
  for (const p of r.people) {
    if (p.told > 0 && !--p.told) {
      p.yielding = 72
      p.offset = p.y < 137 ? 23 : -23
    }
    if (p.yielding > 0 && !--p.yielding) p.offset = 0
    if (exchange(r, p)) continue
    if (slope) {
      p.home.y += slope * (p.home.x < 224 ? 0.28 : 0.19)
      if (p.home.y > 195 || p.home.y < 78) p.home.y = p.y = slope > 0 ? 78 : 195
      if (p.home.y < 100 || p.home.y > 173) {
        p.y = p.home.y
        continue
      }
    }
    if (p.lane) {
      if (r.zone === 'street1') walkerStreet(r, p)
      else {
        const pace = r.zone === 'escalator' ? (p.home.y < 130 ? 32 : 17) : p.kind === 8 ? 42 : 23
        p.home.x += (p.lane * pace) / 60
      }
      if (p.home.x >= right || p.home.x <= left) {
        p.x = p.home.x = p.lane > 0 ? left + 1 : right - 1
      }
      if (size && street && Math.abs(p.home.x - barrier(r)) < 69) p.home.y = passY(r)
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
    const tx = p.home.x + (stopped || street || slope ? 0 : Math.sin((r.elapsed + p.id * 90) / 55) * 2)
    const vx = street ? 0.96 : 0.52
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
  const force = Math.min(r.zone === 'street1' ? 0.54 : 1.75, (13 - d) * 0.55)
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
  else if (z === 'office' && !r.extra.stairs) y = !r.extra.pass ? 133 : p.y > 147 ? 158 : 112
  else if (z === 'transfer' && p.x < 230) y = laneY(r)
  else if (z === 'car' && r.mode === 'tutorial') y = 117
  else if (z === 'shop') y = 160
  else if (z === 'park' || z === 'garden') y = 117
  else if (z === 'mck' || z === 'mcd') y = r.extra.validated ? 117 : 127
  else if (z === 'bus') y = 117
  if (!y) return i
  return { x: i.x, y: clamp((y - p.y) / 22, -0.83, 0.83) }
}
export function crowd(r: Run, i: Input) {
  const p = r.player,
    h = r.hero
  expressCrowd(r)
  movePeople(r)
  let n = 0
  for (const a of r.people)
    if (!a.yielding && Math.abs(p.x - a.x) < 18 && (p.x - a.x) ** 2 + (p.y - a.y) ** 2 < 324) n++
  const anchored = settle(r, i)
  const intent = anchored ? { x: 0, y: 0 } : steer(r, i)
  const strength = Math.hypot(intent.x, intent.y),
    moving = strength > 0.14
  const speed =
    (r.extra.daze > r.tick ? 0.6 : 1) *
    (r.extra.coffeeTime > r.tick ? 1.3 : 1) *
    heroes[h].speed *
    Math.max(0.35, 1 / (1 + (h === 'tima' ? 0.2 : 0.35) * Math.min(5, n) * (h === 'baba' ? 0.7 : 1))) *
    (r.tired ? 0.85 : 1) *
    (h === 'lena' ? (r.zone === 'escalator' ? 0.85 : r.tick < 360 ? 1.35 : 1) : 1)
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
  p.vy = round(p.vy + (m * intent.y * 0.7 - p.vy) * response)
  if (!r.comfort && !r.asleep) {
    const slope = incline(r)
    p.x += p.vx / 60
    p.y += p.vy / (slope ? 160 : 60)
    if (slope && p.x >= 224) p.y += slope * 0.19
    else if (!slope && r.zone === 'escalator' && p.y >= 130) p.x += 17 / 60
    if (!anchored && h !== 'gena') p.x += sway(r) * (onBus(r) ? 0.35 : 0.86)
  }
  bounds(r, p)
  pairs(r)
  if (n > 0 || r.zone === 'platform' || r.zone === 'gate') pairs(r)
  if (incline(r)) p.x = clamp(p.x, 172, 276)
  if (r.zone === 'car' && Math.abs(p.x) < 68) {
    const ramp = clamp((68 - Math.abs(p.x)) / 43, 0, 1)
    p.y = clamp(p.y, 100 + 27 * ramp, 173 - 11 * ramp)
  }
  for (const a of r.people) {
    if (exchanging(r, a) || a.y < 100 || a.y > 173) continue
    if (r.zone === 'street1') sidewalk(r, a)
    if (incline(r)) a.x = clamp(a.x, 172, 276)
    if (r.zone === 'car') {
      const u = a.x < 0 ? a.x + 448 : a.x
      if ((u > 166 && u < 258) || u < 82 || u > 368) a.y = Math.max(a.y, 134)
      if (Math.abs(u - 131) < 14 || Math.abs(u - 331) < 14) a.y = Math.max(a.y, 126)
    }
    if (['car', 'platform', 'mcd', 'mck', 'bus'].includes(r.zone) && r.mode !== 'tutorial') {
      const door = r.zone === 'bus' ? 306 : r.zone === 'mcd' || r.zone === 'mck' ? 340 : 331
      if (!onBus(r) && a.y < 123 && Math.abs(a.x - door) < 11) a.x = door + (a.x < door ? -11 : 11)
    }
    if (r.zone === 'gate' && a.x > 108 && a.x < 162) a.y = Math.max(a.y, 137)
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
  const p = r.people
    .filter((a) => !exchanging(r, a) && distance(a, r.player) <= 32 && !a.yielding)
    .sort((a, b) => distance(a, r.player) - distance(b, r.player) || a.id - b.id)[0]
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
  for (const p of r.people) {
    if (exchanging(r, p)) continue
    const dx = (p.x - r.player.x) * dir
    if (dx < 0 || dx > (h === 'rustam' ? 32 : h === 'gena' ? 20 : 24) || Math.abs(p.y - r.player.y) > 9)
      continue
    p.x += (dir * (h === 'gena' ? 24 : h === 'tima' || h === 'kostya' ? 11 : 16)) / p.mass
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
