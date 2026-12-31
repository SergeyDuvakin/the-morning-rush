import type { Brush } from './art'
import type { Run } from '../sim/model'
import { fit, scarf, seasonal } from './wardrobe'
import { shoppingBag } from './city'

const ink = '#21192c'
const sway = [-1, -1, 0, 1, 1, 1, 0, -1]
function hat({ rect }: Brush, x: number, y: number, id: number) {
  if (id === 1) {
    rect(x - 6, y - 3, 12, 5, ink)
    rect(x - 5, y - 3, 10, 4, '#ffedaa')
    rect(x - 9, y, 18, 3, ink)
    rect(x - 8, y, 16, 2, '#e7ac55')
    rect(x - 4, y - 2, 6, 1, '#fffbd9')
  } else if (id === 3) {
    rect(x - 7, y - 3, 12, 6, ink)
    rect(x - 6, y - 2, 10, 4, '#675dc0')
    rect(x - 8, y + 1, 16, 2, '#dcd5ff')
    rect(x - 9, y - 3, 4, 4, ink)
    rect(x - 9, y - 2, 3, 2, '#fff6db')
  } else if (id === 4) {
    for (let i = -1; i < 2; i += 2) {
      rect(x + i * 4 - 2, y - 7, 4, 9, ink)
      rect(x + i * 4 - 1, y - 6, 2, 8, '#fff2dc')
      rect(x + i * 4, y - 5, 1, 5, '#ff93b9')
    }
    rect(x - 6, y + 1, 12, 1, '#fff2dc')
  }
}
function item({ rect, draw }: Brush, x: number, y: number, id: number) {
  if (id === 0) {
    draw('pr', 'bag_0', x - 3, y)
    rect(x - 2, y + 7, 4, 1, ink)
  } else if (id === 6) {
    rect(x - 2, y - 2, 4, 7, ink)
    rect(x - 1, y - 1, 2, 5, '#ff8b31')
    rect(x, y + 4, 1, 2, '#f77a26')
    rect(x - 2, y - 4, 2, 3, '#86ce52')
    rect(x + 1, y - 5, 2, 4, '#4caf74')
  } else if (id === 9) {
    rect(x - 3, y - 3, 6, 10, ink)
    rect(x - 2, y - 2, 4, 8, '#3f9995')
    rect(x - 2, y - 1, 3, 6, '#74e3d3')
    rect(x - 2, y - 3, 4, 2, '#dce9ef')
    rect(x - 2, y + 4, 4, 1, '#d8fbf2')
  }
}
// Все координаты в системе смотрящего вправо героя. Зеркалим весь предмет вместе с креплением.
export function gear(
  b: Brush,
  r: Run,
  list: readonly number[],
  x: number,
  top: number,
  d: number,
  lean: number,
  phase: number,
  fast: boolean,
  street: boolean,
  stairs: 0 | 1 | -1 = 0,
  wrist = 0
) {
  const { rect, c } = b,
    body = fit[r.hero]
  const neck = top + body.eyes + 6
  const custom = list.includes(8)
  if (street && !custom) seasonal(b, r, x + d * lean, neck, d, 3, phase, fast)
  const purchase = r.extra.taken && (r.zone === 'shop' || r.zone === 'garden')
  if (!list.length && !purchase) return
  if (d < 0) {
    c.save()
    c.translate(x * 2, 0)
    c.scale(-1, 1)
  }
  const head = x + lean
  const left = head - 4
  const hand = list.includes(0) ? 0 : list.includes(6) ? 6 : list.includes(9) ? 9 : -1
  const seated = r.comfort === 3
  const swing = phase < 0 ? 0 : sway[phase]!
  if (hand !== -1) {
    // Обе руки могут быть заняты штатным реквизитом, поручнем или покупкой.
    // Свободный карабин сзади остаётся на поясе или внешней стенке рюкзака.
    const pack =
      r.hero === 'rustam' ? 13 : r.hero === 'tima' ? 10 : r.hero === 'serega' || r.hero === 'varya' ? 9 : 7
    const free =
      !purchase &&
      !r.comfort &&
      r.cool <= 15 &&
      !r.asleep &&
      r.crush < 30 &&
      (r.hero === 'serega' || r.hero === 'rustam' || r.hero === 'varya')
    // На спуске собственный багаж слева на экране, на подъёме справа.
    const u = stairs
      ? head + (free ? 8 * stairs : Math.max(r.hero === 'gena' ? 12 : 10, pack) * stairs)
      : free
        ? head + 7 + swing
        : left - pack + 4 - swing
    const v =
      neck + (stairs && free ? 8 + wrist * stairs : r.hero === 'tima' ? 5 : seated ? 6 : free && fast ? 6 : 8)
    if (free && !stairs) {
      rect(head + 2, v - 4, u - head, 5, ink)
      rect(head + 2, v - 3, u - head - 2, 3, body.sleeve)
    } else if (!free) {
      const start = Math.min(u, stairs > 0 ? head + 4 : left)
      const length = Math.abs(u - (stairs > 0 ? head + 4 : left)) + (stairs ? 1 : 0)
      rect(start - 1, v - 2, length + 2, 3, ink)
      rect(start, v - 1, length, 1, '#ddad68')
    }
    item(b, u, v, hand)
    if (free) {
      rect(u - 2, v - 1, 4, 3, ink)
      rect(u - 2, v - 1, 3, 2, body.skin)
    } else rect(u - 1, v, 2, 1, '#ffdf89')
  }
  if (custom) scarf(b, head, neck, 1, '#ed4a4b', phase, fast)
  if (list.includes(2)) {
    rect(head + 1, neck + 5, 5, 2, ink)
    rect(head + 1, neck + 4, 2, 2, '#ff4972')
    rect(head + 4, neck + 4, 2, 2, '#ff4972')
    rect(head + 2, neck + 5, 3, 2, '#ff4972')
    rect(head + 3, neck + 7, 1, 1, '#ba173b')
  } else if (list.includes(7)) {
    rect(head + 1, neck + 4, 5, 5, ink)
    rect(head + 2, neck + 5, 3, 3, '#ffc549')
    rect(head + 2, neck + 5, 2, 1, '#fffac9')
  }
  const eyes = head + body.offset
  if (stairs === -1 && list.includes(5)) {
    rect(eyes - 8, top + body.eyes, 2, 2, ink)
    rect(eyes + 6, top + body.eyes, 2, 2, ink)
  } else if (list.includes(5)) {
    const y = top + body.eyes
    rect(eyes - 5, y, 11, 1, ink)
    for (let i = -2; i < 5; i += 5) {
      rect(eyes + i, y - 1, 4, 4, ink)
      rect(eyes + i + 1, y, 2, 1, '#97adc9')
    }
  }
  hat(b, head, top + body.hat, list.includes(1) ? 1 : list.includes(3) ? 3 : list.includes(4) ? 4 : -1)
  if (purchase) {
    const u = head + (r.zone === 'garden' ? 13 : 11) + swing
    const v = neck + 4
    rect(head + 3, v - 3, u - head - 1, 6, ink)
    rect(head + 4, v - 2, u - head - 3, 4, body.sleeve)
    if (r.zone === 'shop') shoppingBag(b, u + 1, v + 11, true)
    else {
      rect(u - 5, v + 2, 12, 11, ink)
      rect(u - 4, v + 3, 10, 9, '#b77152')
      b.draw('pr', 'seedlings_0', u - 5, v - 6, false, 2)
      rect(u - 4, v + 8, 10, 1, '#ffd989')
    }
    rect(u - 3, v - 2, 5, 4, ink)
    rect(u - 2, v - 1, 3, 2, body.skin)
  }
  if (d < 0) c.restore()
}
