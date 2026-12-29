import { onBus, detour } from './space'
import { trainHere, busHere, liftHere } from './city'
import { type Run, type Input, doorOpen, distance, localPoint, atDoor, seat, pole, idle } from './model'
import { goal, context, green, ready } from './goals'
export function command(r: Run, level = 1): Input {
  // Стандартный игрок пробует выполнить видимую задачу и заработать третью звезду.
  if (onBus(r) && r.comfort) return idle
  if (onBus(r) && context(r) === 'Держаться') return { ...idle, action: 'Держаться' }
  const standard = level === 1 && (r.mode === 'ranked' || r.mode === 'practice')
  if (standard && r.comfort && r.hold < 30) return idle
  if (standard && r.comfort === 3 && context(r) === 'Уступить') return { ...idle, action: 'Уступить' }
  const wantGrip = standard && r.zone === 'car' && r.task === 2 && !r.tally.gripped && r.elapsed < 265
  const wantSeat =
    standard && r.zone === 'car' && r.tally.bestComfort < 3 && !r.seatGiven && (r.elapsed < 360 || ready(r))
  const secret = standard && r.zone === 'transfer' && r.player.x >= 234 && r.task === 8 && !r.extra.secret
  const g = wantGrip
      ? localPoint(r, pole)
      : wantSeat
        ? localPoint(r, seat)
        : secret
          ? { x: 244, y: 162 }
          : goal(r),
    p = r.player,
    action = context(r)
  if (action === 'Лестница' && r.route === 'R05' && r.extra.fork === 2) return { ...idle, action }
  if (r.extra.stairs) return { x: 1, y: 0 }
  const dx = g.x - p.x,
    dy = g.y - p.y,
    m = Math.max(1, Math.hypot(dx, dy))
  const i: Input = { x: dx / m, y: dy / m }
  if (r.zone === 'street1' && p.x >= 160 && !green(r) && !r.crossed) i.x = 0
  if (r.zone === 'street1' && !r.crossed && !detour(r) && Math.abs(dy) > 11) {
    i.x = 0
    i.y = Math.sign(dy)
  }
  if (distance(g, p) < 5 || (atDoor(p) && ['car', 'platform'].includes(r.zone))) i.x = i.y = 0
  if (r.mode === 'tutorial' && r.zone === 'platform' && !r.asked && distance(g, p) < 15) i.action = 'Пропустите'
  if ((wantGrip && action === 'Держаться') || (wantSeat && action === 'Сесть')) return { ...idle, action }
  if (action === 'Пропустите') {
    if (r.stall >= 60 && !r.askCool && r.people.some((a) => distance(a, p) <= 32) && r.stall % 120 < 27)
      i.action = action
    if (r.stall >= 180 && level > 0) i.push = true
  } else if (action === 'Выйти' || action === 'Войти') {
    if (r.zone === 'mcd' || r.zone === 'mck' ? trainHere(r) : doorOpen(r)) i.action = action
  } else if (
    ![
      'Подсказать',
      'Показать',
      'Разбудить',
      'Проводить',
      'В угол',
      'Держаться',
      'Сесть',
      'Уступить',
      'Такси · 8'
    ].includes(action) ||
    r.mode === 'tutorial'
  )
    i.action = action
  if ((i.action === 'В автобус' && !busHere(r)) || (i.action === 'В лифт' && !liftHere(r))) delete i.action
  if (level === 0 && i.action) return { ...idle, action: i.action }
  return i
}
