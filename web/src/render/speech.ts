import { stride, phase } from './gait'
import type { Brush } from './art'
import { clamp, type Run, seat } from '../sim/model'
import { camera, incline } from '../sim/space'
const responses = [
  'НЕ ТОЛКАЙТЕСЬ!',
  'ЭЙ! МОИ НОГИ!',
  'ВСЕ СПЕШАТ!',
  'НУ И МАНЕРЫ!',
  'ПОАККУРАТНЕЕ!',
  'ОЙ! ПРОХОДИТЕ!',
  'УСТУПИТЕ МЕСТО?',
  'СПАСИБО!',
  'ДЕРЖУСЬ! ПРОХОДИ!',
  'Я ПРОСНУЛСЯ! ИДИ!',
  'НАШИ ТУТ! ПРОХОДИ!',
  'ВТОРАЯ! ТЕБЕ СЮДА!',
  'ЗА МНОЙ! СВЕРХУ!',
  'ЗА МНОЙ! СНИЗУ!',
  'ПРИВЕТ! ПРОХОДИ!',
  'СЕГОДНЯ НЕ СПЛЮ!',
  'ТЕПЕРЬ Я ПРОПУЩУ!',
  'ПОМНЮ! ВТОРАЯ!',
  'УЖЕ РЯДОМ! БЕГИ!'
]
export function speech({ rect, sign }: Brush, r: Run, x: number, y: number, line: number | string) {
  const text = typeof line === 'string' ? line : responses[line]!
  const width = text.length * 6 + 8,
    edge = camera(r)
  if (x < edge + 4 || x > edge + 444) return
  const actor = r.player
  let left = Math.round(clamp(x - width / 2, edge + 5, edge + 443 - width))
  let top = clamp(Math.round(y) - 21, r.zone === 'car' ? 48 : 39, 130)
  if (
    (r.zone === 'car' || r.zone === 'transfer') &&
    actor.y - 62 < top + 17 &&
    actor.y - 16 > top &&
    left < actor.x + 15 &&
    left + width > actor.x - 15
  ) {
    const first = x >= actor.x ? actor.x + 16 : actor.x - width - 16
    const other = x >= actor.x ? actor.x - width - 16 : actor.x + 16
    const within = (a: number) => a >= edge + 5 && a + width <= edge + 443
    if (within(first) || within(other)) left = Math.round(within(first) ? first : other)
    else top = clamp(Math.round(actor.y) - 78, 39, 130)
  }
  if (incline(r)) {
    // Реплика сбоку от своего ряда, за пределами указателей направления.
    left = x < 224 ? Math.max(5, Math.min(x - 16, 157) - width) : Math.min(443 - width, Math.max(x + 16, 291))
    top = clamp(top, 46, 109)
  }
  const ink = '#18182e',
    paper = typeof line === 'number' && line < 5 ? '#ffdab2' : '#fff7cf'
  rect(left + 1, top + 3, width + 2, 13, '#160d2880')
  sign(text, left, top, width, paper, ink)
  const tail = clamp(x, left + 5, left + width - 6)
  for (let i = 0; i < 5; i++) {
    rect(tail - 5 + i, top + 13 + i, 11 - 2 * i, 1, ink)
    if (i < 4) rect(tail - 3 + i, top + 12 + i, 7 - 2 * i, 1, paper)
  }
}
export function visitor(b: Brush, r: Run) {
  const o = r.extra.offer
  if (!o || r.zone !== 'car') return
  const age = r.tick - o.since
  const accepted = o.accepted === null ? -1 : r.tick - o.accepted
  const advance = clamp(age / 32, 0, 1)
  const sit = clamp(accepted / 26, 0, 1)
  const x = seat.x + o.origin + (58 - 34 * advance) * (1 - sit)
  const y = 145 - 20 * advance - 14 * sit
  if (sit < 1) {
    b.rect(x - 8, y - 1, 18, 3, '#21152b88')
    const moving = advance < 1 || accepted >= 0
    if (moving) stride(b, 'baba', x, y, true, phase(advance * 39.45 + sit * 27.78, true))
    else b.draw('ch', 'baba_idle_0', x - 16, y - 44, true)
  }
  if (accepted >= 0 && accepted < 104) speech(b, r, x, y - 46, 7)
  else if (!r.extra.speaker && accepted < 0 && age >= 25 && (age < 205 || age % 450 < 112))
    speech(b, r, x, y - 46, 6)
}
