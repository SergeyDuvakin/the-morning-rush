import { spriteName, type HeroId } from '../content/catalog'
import type { Run, Passenger } from '../sim/model'
import { brush, frame, type Brush } from './art'
import { gear } from './gear'
import { phase, passengers, styles } from './gait'
import { luggage, bob, fit } from './wardrobe'

// Фронт и спина нарисованы на одной сетке. Позиция глаз совпадает с гардеробом.
type Look = readonly [hair: string, highlight: string, coat: string, trim: string, eyes: number]
const hairColors: Record<HeroId, readonly [string, string, string]> = {
  serega: ['#6a4028', '#452a1a', '#995fea'],
  baba: ['#a82a3a', '#7f1e32', '#ff9ebc'],
  varya: ['#7a4fbf', '#4f337c', '#ffdb65'],
  rustam: ['#ff4fa3', '#a6336a', '#ff72b5'],
  lena: ['#6a4028', '#452a1a', '#e6cebf'],
  gena: ['#6a4028', '#452a1a', '#ff6e6e'],
  kostya: ['#6a4028', '#452a1a', '#989da9'],
  tima: ['#e8c060', '#977d3e', '#88b9ed']
}
const looks: Record<string, Look> = {
  baba: ['#94223c', '#d74b62', '#851e33', '#c1354c', 17],
  promo: ['#dec588', '#fff1bb', '#f6e5ad', '#fff6cf', 18],
  ctrlM: ['#26324d', '#516191', '#232951', '#f49042', 15],
  ctrlF: ['#273252', '#506198', '#202844', '#f38c40', 15],
  scoot: ['#59ad38', '#b5ff5a', '#136867', '#5cbcab', 15],
  guard: ['#2c2432', '#754a36', '#353142', '#6c6379', 15],
  colleague: ['#9f4d28', '#fa8b3d', '#c08a2b', '#ffcf54', 15],
  smoker: ['#3c2922', '#885b3b', '#415d30', '#93ae54', 15],
  courier: ['#ae481e', '#ed8025', '#ed711f', '#ffbe65', 15],
  nastya: ['#eda338', '#ffdf77', '#dd6794', '#ffadd6', 16],
  fat: ['#603520', '#945332', '#599edc', '#98cff7', 15],
  seed: ['#583328', '#966140', '#775325', '#d39241', 16]
}
const ink = '#170f22',
  paper = '#fff6df'
const darkSkin = '#aa623f'
const lifts = [0, 0, 0, 0, 1, 3, 5, 3]
const swing = [0, 1, 2, 1, 0, -1, -2, -1]
const cache = new Map<string, HTMLCanvasElement>()
// Лицо и верх причёски берём из исходного кадра без масштабирования.
// Вид со спины продолжает тот же контур до воротника. У Зины виден узел косынки.
function head(b: Brush, source: ReturnType<typeof frame>, hero: HeroId, up: boolean, lift: number) {
  const { rect, c } = b
  const eye = fit[hero].eyes
  const high = up ? eye - 2 : eye + 6
  const width = hero === 'rustam' && !up ? 18 : 20
  c.drawImage(source.img, source.x + 6, source.y, width, high, -10, lift, width, high)
  if (!up) return
  const y = eye + lift
  const [hair, shadow] = hairColors[hero]
  rect(-8, y - 2, 16, 6, ink)
  rect(-6, y + 3, 12, 3, ink)
  rect(-7, y - 2, 14, 5, hair)
  rect(-6, y + 2, 12, 2, shadow)
  rect(-5, y + 4, 10, 1, shadow)
  rect(-5, y + 1, 2, 2, shadow)
  rect(4, y, 2, 3, shadow)
  if (hero === 'baba') {
    rect(-7, y - 3, 14, 6, hair)
    rect(-3, y + 3, 6, 5, ink)
    rect(-2, y + 3, 4, 4, hair)
    for (let x = -5; x < 7; x += 4) rect(x, y - 1, 2, 1, paper)
  } else if (hero === 'varya') {
    rect(-5, y + 1, 10, 7, ink)
    rect(-4, y, 8, 7, hair)
    for (const x of [-9, 5]) {
      rect(x, y - 2, 4, 6, ink)
      rect(x + 1, y - 1, 2, 4, '#3ff0ff')
    }
  } else if (hero === 'rustam') {
    rect(-7, y, 14, 3, '#2e2430')
    rect(-4, y - 2, 8, 2, shadow)
    rect(-2, y - 2, 4, 1, paper)
  } else if (hero === 'gena') {
    rect(-6, y + 1, 12, 2, shadow)
    rect(-4, y + 3, 8, 2, fit[hero].skin)
  } else if (hero === 'lena') {
    rect(-7, y - 4, 9, 6, ink)
    rect(-6, y - 4, 7, 5, hair)
    rect(-5, y - 3, 2, 2, '#886653')
  }
}
// Девятая поза — обе стопы на опоре. Десятая — толчок.
function strip(name: string, up: boolean, hero: HeroId | null) {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 48
  const c = canvas.getContext('2d')!
  const b = brush(c)
  const { rect } = b
  const source = hero ? frame('heroes', name + '_idle_0') : null
  const body = hero ? fit[hero] : null
  const [hair, glint, coat, trim, eyes] =
    hero && body
      ? ([hairColors[hero][0], hairColors[hero][1], body.sleeve, hairColors[hero][2], body.eyes] as const)
      : looks[name]!
  const [cut, shade, pants, shoe] = styles[name]!
  const skin = body?.skin ?? (name === 'courier' || name === 'guard' ? darkSkin : '#ffd0a4')
  const pack = name === 'serega' || name === 'tima' || name === 'rustam'
  const cap = name === 'ctrlM' || name === 'ctrlF' || name === 'courier' || name === 'scoot'
  const shawl = name === 'baba'
  const wide = name === 'fat' || name === 'promo'
  const w = hero === 'gena' ? 9 : wide ? 9 : hero === 'tima' ? 5 : 6
  for (let i = 0; i < 10; i++) {
    c.setTransform(1, 0, 0, 1, 24 + i * 48, 0)
    const moving = i < 8
    const lift = moving ? bob(i) : 0
    const eye = eyes + lift
    const neck = eye + 6
    const s = moving ? swing[i]! : 0
    for (const d of [-1, 1]) {
      const j = (i + (d === 1 ? 4 : 0)) % 8
      const raise = moving ? lifts[j]! : 0
      const legX = 3 * d
      const y = 43 - raise
      const shoeX = legX + ((j === 6 || j === 7) && moving ? d : 0)
      rect(legX - 2, cut - 2, 5, y - cut + 2, ink)
      rect(legX - 1, cut - 1, 3, y - cut, shade)
      rect(legX - 1, cut, 3, Math.max(1, y - cut - 2), pants)
      if (moving && j === 1) rect(legX - 1, y - 4, 3, 1, shade)
      rect(shoeX - 2, y - 2, 5, 3, ink)
      rect(shoeX - 1, y - 1, 3, 1, up && raise ? '#d8ae80' : shoe)
      if (raise > 0) rect(shoeX - 1, y - 2, 3, 1, up ? '#95634b' : shade)
      if (moving && j === 2) rect(legX - 1, y - 3, 3, 1, shoe)
      if (moving && j === 3) rect(legX - 1, y - 2, 3, 1, pants)
      const end = neck + (i === 9 ? (up ? -2 : 10) : 7) + s * d
      const arm = d * (i === 9 ? w + 2 : w + 1)
      rect(arm - 2, Math.min(end - 1, neck + 1), 5, Math.abs(end - neck) + 3, ink)
      rect(arm - 1, neck + 2, 3, Math.max(1, end - neck - 2), coat)
      rect(arm - 1, end, 3, 3, skin)
      rect(arm - 1, end - 1, 3, 1, trim)
      rect(arm - 1, neck + 2, 2, 2, trim)
    }
    rect(-w, neck - 1, 2 * w + 1, cut - neck + 2, ink)
    rect(1 - w, neck, 2 * w - 1, cut - neck, coat)
    rect(1 - w, cut - 2, 2 * w - 1, 2, shade)
    rect(1 - w, neck, 2, cut - neck, trim)
    rect(w - 2, neck, 2, cut - neck, '#3017364d')
    rect(0, neck, 1, cut - neck, up ? '#26163735' : trim)
    rect(-2, neck, 5, 2, shade)
    if (!up) rect(-1, neck, 3, 1, skin)
    if (name === 'ctrlM' || name === 'ctrlF' || name === 'guard') rect(-w + 1, cut - 3, 2 * w - 1, 2, ink)
    if (name === 'ctrlM' || name === 'ctrlF') rect(-3, neck + 1, 6, 5, trim)
    if (name === 'fat') rect(-8, cut - 4, 16, 2, '#3572ae')
    if (hero && source) {
      head(b, source, hero, up, lift)
    } else {
      // Пассажиры в униформе, шапках и косынках.
      rect(-4, eye - 7, 9, 14, ink)
      rect(-8, eye - 3, 17, 7, ink)
      rect(-6, eye - 6, 13, 12, ink)
      rect(-7, eye - 5, 15, 10, ink)
      rect(-6, eye - 5, 13, 10, hair)
      rect(-7, eye - 4, 15, 8, hair)
      rect(-4, eye - 6, 9, 2, hair)
      rect(-4, eye - 5, 7, 1, glint)
      if (!up) {
        rect(-6, eye - 2, 13, 6, skin)
        rect(-4, eye + 4, 9, 1, skin)
        for (const d of [-1, 1]) {
          rect(3 * d - 1, eye, 2, 2, ink)
          rect(3 * d - 1, eye + 3, 2, 1, '#da806f')
        }
        rect(-1, eye + 3, 2, 1, '#9b4b42')
        rect(-2, eye + 1, 1, 1, '#fff5cf')
        if (!cap) rect(-3, eye - 2, 3, 2, hair)
        rect(-6, eye - 2, 1, 4, '#bc674e')
        rect(5, eye - 2, 2, 2, hair)
        if (shawl) rect(-5, eye - 3, 11, 2, '#ebddea')
      } else {
        rect(-4, eye + 3, 9, 2, glint)
        for (let x = -5; x <= 5; x += 3) rect(x, eye, 2, 4, hair)
        if (shawl || name === 'nastya') {
          rect(-6, eye + 3, 13, 5, ink)
          rect(-5, eye + 2, 11, 5, hair)
          rect(-3, eye + 5, 7, 1, glint)
        }
      }
      if (cap) {
        rect(-7, eye - 4, 15, 2, glint)
        if (!up) rect(-8, eye - 3, 17, 1, ink)
        else rect(-3, eye - 2, 7, 2, ink)
      }
      if (shawl) for (let x = -4; x < 6; x += 4) rect(x, eye - 4, 2, 1, paper)
    }
    if (pack) {
      const box = name === 'rustam',
        edge = box ? 9 : 5
      const color = box ? '#ff4fa3' : name === 'tima' ? '#ff4a4a' : '#6aa8e8'
      if (up) {
        rect(-edge, neck, edge * 2 + 1, 12, ink)
        rect(1 - edge, neck + 1, edge * 2 - 1, 10, color)
        rect(2 - edge, neck + 2, edge * 2 - 3, 1, '#ffffff88')
        rect(2 - edge, neck + 6, edge * 2 - 3, 1, ink)
        rect(-1, neck + 7, 2, 2, paper)
      } else for (const d of [-1, 1]) rect(4 * d - 1, neck, 2, 8, color)
    }
    if (name === 'zina' || name === 'courier' || name === 'tima' || name === 'seed' || name === 'kostya') {
      const x = up ? 9 : -9,
        y = Math.min(32, neck + 7 + (up ? s : -s))
      const color = name === 'tima' ? '#576ac9' : name === 'kostya' ? '#80add5' : paper
      rect(x - 3, y, 7, 5, ink)
      rect(x - 2, y + 1, 5, 3, skin)
      rect(x - 5, y + 3, 11, 8, ink)
      rect(x - 4, y + 4, 9, 6, color)
      if (name === 'zina' || name === 'courier') {
        rect(x - 1, y + 4, 1, 6, '#cb3f5b')
        rect(x - 4, y + 6, 9, 1, '#cb3f5b')
        rect(x + 2, y + 4, 1, 6, '#335286')
      }
    }
    if (name === 'baba') {
      rect(8, 29, 2, 15, ink)
      rect(7, 31, 4, 2, '#dcab68')
    }
    if (name === 'gena' || name === 'lena') {
      const x = (up ? 1 : -1) * (w + 1)
      const y = neck + 4 + (up ? s : -s)
      rect(x - 2, y, 5, 7, ink)
      rect(x - 1, y + 1, 3, 4, name === 'gena' ? '#b6ff3f' : paper)
      if (name === 'lena') rect(x - 2, y + 1, 5, 1, '#a06438')
    }
    if (name === 'promo') {
      rect(-9, 6, 19, 32, ink)
      rect(-8, 7, 17, 30, coat)
      rect(-8, 28, 17, 9, paper)
      rect(-8, 32, 17, 1, '#da444d')
      for (let k = -7; k < 8; k += 3) rect(k, 5 + (k % 2), 3, 3, k % 2 ? '#87ba39' : '#e46039')
      for (let k = 0; k < 4; k++) rect(-5 + k * 3, 11 + k * 2, 3, 1, '#ba854d')
      if (!up) {
        rect(-5, eye - 2, 11, 7, ink)
        rect(-4, eye - 1, 9, 5, skin)
        rect(-3, eye, 2, 2, ink)
        rect(2, eye, 2, 2, ink)
      }
    }
  }
  return canvas
}
export function stairActor(
  b: Brush,
  r: Run,
  a: Passenger | null,
  x: number,
  y: number,
  up: boolean,
  t: number,
  equipped: readonly number[]
) {
  const name = a ? passengers[a.kind]! : spriteName(r.hero)
  const key = up ? name + 'Back' : name + 'Front'
  let img = cache.get(key)
  if (!img) {
    img = strip(name, up, a ? null : r.hero)
    cache.set(key, img)
  }
  const stride = a ? (a.gait ? phase(a.stride ?? 0, true) : -1) : r.extra.walking ? phase(r.extra.stride) : -1
  const pose = !a && r.cool > 15 ? 9 : stride < 0 ? 8 : stride
  b.c.drawImage(img, 48 * pose, 0, 48, 48, x - 24, y - 44, 48, 48)
  const step = t && pose < 8 ? stride : -1
  const top = y - 44 + bob(pose < 8 ? stride : -1)
  if (a) luggage(b, a, x, top + 44, up ? -1 : 1, step)
  else gear(b, r, equipped, x, top, 1, 0, step, false, false, up ? -1 : 1, pose < 8 ? swing[pose]! : 0)
}
