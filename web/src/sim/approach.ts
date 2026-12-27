import { actionPoint, context } from './goals'
import { type Run, type Input, distance, round } from './model'

// Удержание опоры и подход к цели подчиняются одному правилу отпускания стика.
export function brace(r: Run, i: Input) {
  r.focus = { x: r.player.x, y: r.player.y, dx: i.x, dy: i.y, bypass: false, holding: true }
}
export function settle(r: Run, i: Input) {
  const p = r.player
  let f = r.focus
  const dest = f?.holding && r.comfort ? f : actionPoint(r)
  if (!dest || (f && (f.x !== dest.x || f.y !== dest.y || (f.holding && !r.comfort)))) f = r.focus = null
  if (!dest) return false
  const d = distance(p, dest)
  const strength = Math.hypot(i.x, i.y)
  const moving = strength > 0.14
  if (d > 24) {
    r.focus = null
    return false
  }
  if (f?.bypass) return false
  if (f) {
    // Палец остался на месте — не пробегаем мимо. Повернули или начали новый жест — сразу уходим.
    if (!moving) f.dx = f.dy = 0
    else if (i.x * f.dx + i.y * f.dy <= 0.6 * strength * Math.hypot(f.dx, f.dy)) {
      f.bypass = true
      return false
    }
    if (d > 14 && moving) {
      r.focus = null
      return false
    }
  } else {
    if (moving) {
      if (d > 12 || (d > 1 && (dest.x - p.x) * i.x + (dest.y - p.y) * i.y < 0.25 * d * strength)) return false
    } else if (context(r) === 'Пропустите' && d > 10) return false
    f = r.focus = {
      x: dest.x,
      y: dest.y,
      dx: moving ? i.x : 0,
      dy: moving ? i.y : 0,
      bypass: false,
      holding: false
    }
  }
  p.vx = p.vy = 0
  // Слегка довести до центра можно только при активном вводе. Без ввода удерживаем место.
  if (moving && d > 0) {
    const amount = Math.min(1, Math.max(0.18, Math.min(1.3, d * 0.28)) / d)
    p.x = round(p.x + (dest.x - p.x) * amount)
    p.y = round(p.y + (dest.y - p.y) * amount)
  }
  return true
}
