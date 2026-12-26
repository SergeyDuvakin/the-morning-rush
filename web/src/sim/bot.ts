import { type Run, type Input, doorOpen, distance, atDoor } from './model'
import { goal, context, green } from './goals'
export function command(r: Run, level = 1): Input {
  const g = goal(r),
    p = r.player,
    action = context(r)
  if (r.zone === 'transfer' && p.x < 235) g.y = 105
  if (r.extra.stairs) return { x: 1, y: 0 }
  const dx = g.x - p.x,
    dy = g.y - p.y,
    m = Math.max(1, Math.hypot(dx, dy))
  const i: Input = { x: dx / m, y: dy / m }
  if (r.zone === 'street1' && p.x >= 160 && !green(r) && !r.crossed) i.x = 0
  if (r.zone === 'street1' && !r.crossed && Math.abs(dy) > 11) i.x = 0
  if (distance(g, p) < 5 || (atDoor(p) && ['car', 'platform'].includes(r.zone))) i.x = i.y = 0
  if (r.mode === 'tutorial' && r.zone === 'platform' && !r.asked && distance(g, p) < 15) i.action = 'Пропустите'
  if (action === 'Пропустите') {
    if (r.stall >= 60) i.action = action
    if (r.stall >= 180 && level > 0) i.push = true
  } else if (action === 'Выйти' || action === 'Войти') {
    if (doorOpen(r) || r.zone === 'mcd' || r.zone === 'mck') i.action = action
  } else if (
    !['В угол', 'Держаться', 'Сесть', 'Уступить', 'Такси · 8'].includes(action) ||
    r.mode === 'tutorial'
  )
    i.action = action
  if (r.stall >= 1080) i.assist = true
  return i
}
