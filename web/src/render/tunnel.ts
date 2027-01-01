import type { Motion } from './motion'
import { arc } from './contact'
import type { Brush } from './art'
import { clamp, type Run, type Passenger } from '../sim/model'
import { incline } from '../sim/space'
import { stairPassenger } from './stair-actors'
import { laneFree, rightLane, riseRate } from '../sim/steps'
import { protagonist, rider } from './actors'
import { speech } from './speech'

const ink = '#16172c',
  ivory = '#fff4c8',
  gold = '#ffd052',
  rail = '#b63e50'
const mod = (n: number, m: number) => ((n % m) + m) % m
function globe({ rect }: Brush, x: number, y: number) {
  rect(x - 12, y - 28, 24, 24, '#ffec9c15')
  rect(x - 7, y - 23, 14, 14, '#ffcc6c22')
  rect(x - 4, y - 4, 9, 5, ink)
  rect(x - 2, y - 14, 5, 14, ink)
  rect(x - 1, y - 12, 2, 10, '#c29673')
  rect(x - 6, y - 22, 13, 11, ink)
  rect(x - 4, y - 24, 9, 15, ink)
  rect(x - 5, y - 21, 11, 9, '#ffc367')
  rect(x - 3, y - 23, 7, 12, ivory)
  rect(x - 4, y - 20, 9, 6, '#fff')
}
function wall({ rect }: Brush, up: boolean, offset: number) {
  rect(0, 0, 448, 207, up ? '#363552' : '#40273e')
  for (let n = -1; n < 9; n++) {
    const x = n * 64 - mod(offset, 64)
    rect(x, 0, 62, 207, up ? '#495875' : '#805062')
    rect(x + 1, 0, 2, 207, '#ffeaca25')
    for (let i = 0; i < 9; i++) {
      rect(x, i * 26, 62, 2, '#201e3866')
      rect(x + 16 + 32 * (i % 2), i * 26, 1, 26, '#201e3844')
    }
    rect(x + 5, 35, 51, 60, ink)
    rect(x + 7, 37, 47, 56, up ? '#53878b' : '#9e454f')
    for (let i = 1; i <= 5; i++)
      rect(x + 7 + 4 * i, 37 + 4 * i, 47 - 8 * i, 56 - 8 * i, i % 2 ? '#fabe7350' : '#221d3833')
    rect(x + 26, 48, 9, 34, '#fbd47b')
    rect(x + 15, 61, 31, 8, '#fbd47b')
    rect(x + 24, 58, 13, 14, '#ffedad')
  }
  rect(0, 0, 448, 27, ink)
}
function upright(b: Brush, up: boolean, scroll: number, belt: number) {
  const { rect } = b
  // Плитка движется относительно камеры, а гребёнка относительно ленты.
  for (const s of [-1, 1]) {
    const x = s < 0 ? 98 : 310
    rect(x - 8, 0, 56, 207, ink)
    rect(x - 5, 0, 50, 207, up ? '#5c687e' : '#715769')
    rect(x + 2, 0, 35, 207, '#292a43')
    for (let k = -1; k < 5; k++) {
      const y = k * 60 - mod(scroll, 60)
      rect(x + 4, y, 31, 58, up ? '#3e4c69' : '#534159')
      rect(x + 7, y + 6, 25, 48, '#29273f')
      rect(x + 9, y + 8, 21, 44, up ? '#343951' : '#463751')
      rect(x + 13, y + 10, 13, 3, '#c99258')
      globe(b, x + 20, y + 44)
    }
    const l = s < 0 ? 133 : 292
    rect(l - 3, 0, 25, 207, ink)
    rect(l, 0, 19, 207, '#aaa4ac')
    rect(l + 3, 0, 12, 207, rail)
    rect(l + 4, 0, 4, 207, '#ff9078')
    rect(l + 13, 0, 3, 207, '#681b35')
    for (let y = mod(s < 0 ? -scroll : belt, 49); y < 207; y += 49) rect(l + 3, y, 12, 2, '#782644')
  }
  rect(155, 0, 138, 207, ink)
  // Слева лестница неподвижна в мире, справа ступень следует за пассажиром ленты.
  for (let y = mod(-scroll, 11) - 11; y < 207; y += 11) {
    rect(156, y, 67, 10, '#504557')
    rect(156, y, 67, 9, '#a58c77')
    rect(156, y + 1, 67, 1, '#e1c49b')
    rect(156, y + 8, 67, 1, '#6d5857')
    rect(156, y, 4, 11, gold)
    rect(215, y + 3, 4, 3, '#524557')
    rect(160, y + 9, 62, 1, '#382f41')
    rect(161, y + 2, 3, 6, '#5d4b52')
    rect(166, y + 5, 45, 1, '#debd8b77')
  }
  for (let y = mod(belt, 14) - 14; y < 207; y += 14) {
    rect(225, y, 67, 13, '#414255')
    rect(225, y, 67, 9, '#7f8293')
    rect(225, y + 1, 67, 1, '#cbccd0')
    for (let x = 228; x <= 288; x += 4) rect(x, y + 3, 1, 6, '#33384d88')
    rect(288, y, 4, 11, gold)
  }
  for (const x of [160, 281]) rect(x, 0, 7, 207, '#19193355')
  for (const s of [-1, 1]) {
    const x = s < 0 ? 28 : 360
    rect(x - 3, 0, 65, 207, ink)
    for (let y = mod(-scroll * 2 - belt, 12) - 12; y < 207; y += 12) {
      rect(x, y, 59, 11, '#4c485c')
      rect(x, y, 59, 6, '#6a6275')
      rect(x, y, 59, 1, '#aaa2ac')
    }
    rect(x - 6, 0, 3, 207, '#b55a58')
    rect(x + 61, 0, 3, 207, '#b55a58')
    rect(x, 0, 59, 207, '#1c163955')
  }
}
function diagonal(b: Brush, d: number, scroll: number, belt: number) {
  const { rect } = b
  const level = (x: number) => 111 + d * (x - 224) * 0.39
  for (let x = 0; x < 448; x += 2) {
    const y = level(x)
    rect(x, y - 48, 2, 280, ink)
    rect(x, y - 44, 2, 104, '#736575')
    rect(x, y - 42, 2, 73, '#312a43')
    rect(x, y - 45, 2, 7, rail)
    rect(x, y - 44, 2, 1, '#ffac80')
    rect(x, y - 29, 2, 31, '#af97a0')
    rect(x, y + 47, 2, 148, '#43435d')
    for (let j = 0; j < 5; j++) rect(x, y + 54 + 19 * j, 2, 2, '#181930')
  }
  for (let n = -1; n <= 6; n++) {
    const x = n * 88 - mod(scroll, 88)
    globe(b, x, level(x) - 46)
    rect(x, level(x) + 57, 8, 90, ink)
    rect(x + 1, level(x) + 59, 3, 90, '#615874')
  }
  for (let x = mod(belt, 16) - 16; x < 449; x += 16) {
    const y = level(x + 8)
    rect(x, y - 6, 16, 49, ink)
    rect(x, y - 5, 16, 42, '#838395')
    rect(x, y - 6, 16, 3, gold)
    rect(x, y + 34, 16, 3, gold)
    rect(x, y + 37, 16, 4, '#464862')
    for (let j = 2; j < 16; j += 3) rect(x + j, y, 1, 32, '#25284677')
    rect(x, y + 14, 11, 2, '#edd195')
  }
}
function nearRail({ rect }: Brush, d: number) {
  for (let x = 0; x < 448; x += 2) {
    const y = 154 + d * (x - 224) * 0.39
    rect(x, y, 2, 16, ink)
    rect(x, y + 2, 2, 7, rail)
    rect(x, y + 2, 2, 2, '#ffac87')
    rect(x, y + 11, 2, 2, '#dbccc3')
  }
}
type Position = { x: number; y: number; a: Passenger | null }
// 48 пассажиров и герой. Рабочие координаты не попадают в состояние симуляции.
const slots = Array.from({ length: 49 }, (): Position => ({ x: 0, y: 0, a: null }))
const people: Position[] = []
const byHeight = (a: Position, b: Position) => a.y - b.y
export function tunnel(
  b: Brush,
  r: Run,
  t: number,
  side = false,
  equipped: readonly number[] = [],
  frame?: Motion
) {
  const { rect, sign } = b,
    p = frame?.hero ?? r.player,
    d = incline(r),
    up = d < 0
  const progress = clamp((up ? 172 - p.y : p.y - 101) / 71, 0, 1)
  const speed = riseRate(r)
  const scroll = side ? (p.y - (up ? 172 : 101)) * d * 6.6 : (p.y - (up ? 172 : 101)) * 5.3
  const belt = t ? (r.elapsed - 1 + (frame?.fraction ?? 1)) * speed * (side ? 6.6 : d * 5.3) - scroll : 0
  wall(b, up, t ? scroll * 0.42 : 0)
  if (side) diagonal(b, d, t ? scroll : 0, belt)
  else upright(b, up, t ? scroll : 0, belt)
  people.length = 0
  for (let i = 0; i <= r.people.length; i++) {
    const slot = slots[i]!
    const a = (slot.a = r.people[i] ?? null)
    const from = a ? (frame?.people[i] ?? a) : p
    const lane = (from.x - 224) / 32
    const travel = (from.y - p.y) * d
    slot.x = Math.round(side ? 198 + travel * 6.6 : 224 + lane * 34)
    slot.y = Math.round(side ? 117 + d * travel * 2.574 + lane * 11 : (up ? 151 : 104) + travel * d * 5.3)
    people.push(slot)
  }
  const hero = slots[r.people.length]!
  let line: Position | undefined
  for (const pos of people.sort(byHeight)) {
    const { x, y, a } = pos
    if (x < -20 || x > 468 || y < 0 || y > 249) continue
    rect(x - 12, y - 1, 24, 4, '#1b132b99')
    rect(x - 9, y, 18, 4, ink)
    if (!a) rect(x - 11, y + 3, 22, 2, gold)
    if (!a) protagonist(b, r, x, y, 1, t, false, equipped, side ? 'slope' : up ? 'up' : 'down')
    else if (side) rider(b, r, a, x, y, 1, t, false)
    else stairPassenger(b, a, x, y, up, t, r)
    if (a && r.extra.speaker?.id === a.id) line = pos
  }
  if (side) nearRail(b, d)
  if (frame?.contact()) arc(b, hero.x + 10, hero.y - 18 + 8 * d, 0, d)
  const right = rightLane(p.x)
  if (!side) {
    // Направление рядом с фигурой, вне очереди. Жёлтая черта остаётся у ног.
    const tip = right ? 282 : 165
    const base = hero.y - 19
    rect(tip - 8, base - 10, 17, 21, ink)
    rect(tip - 2, base - 6, 5, 12, gold)
    for (let j = 0; j < 6; j++) rect(tip - 6 + j, base + j * d, 13 - 2 * j, 2, gold)
    if (right && laneFree(r, false) && hero.x >= 243) {
      rect(212, base - 7, 25, 15, ink)
      rect(218, base - 1, 15, 3, '#7effc7')
      for (let j = 0; j < 6; j++) rect(215 + j, base - j, 2, 2 * j + 1, '#7effc7')
    }
  } else {
    const arrowY = Math.max(48, hero.y - (equipped.includes(4) ? 56 : 50))
    for (let j = 0; j < 6; j++) {
      rect(hero.x - 7 + j, arrowY + j, 15 - 2 * j, 2, ink)
      rect(hero.x - 5 + j, arrowY + j, 11 - 2 * j, 1, gold)
    }
  }
  if (line && r.extra.speaker) speech(b, r, line.x, line.y - 40, r.extra.speaker.line)
  else sign(up ? 'В ГОРОД ↑' : 'К ПОЕЗДАМ ↓', 182, 32, 84, up ? '#126559' : '#932847')
  rect(161, 181, 126, 22, ink)
  for (const i of [0, 1]) {
    const active = rightLane(p.x) === !!i
    sign(
      i ? 'ЛЕНТА' : up ? 'ПЕШКОМ ↑' : 'ПЕШКОМ ↓',
      164 + 61 * i,
      183,
      59,
      active ? gold : '#313953',
      active ? ink : ivory
    )
  }
  rect(164, 198, 120, 2, '#696381')
  rect(164, 198, 120 * progress, 2, gold)
}
