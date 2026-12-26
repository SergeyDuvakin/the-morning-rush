import { type Run, clamp, distance } from './model'
import { weather } from './city'
export function dailyNews(route: Run['route'], day: number) {
  if (day === 1) return ''
  if (day % 5 === 1) return 'Утренний пик'
  if (day % 5 === 3) return 'Планёрка в девять'
  if (weather(day) !== 'Ясно') return weather(day)
  if (day % 5 === 0) return 'Свободнее в пятницу'
  return route === 'R01' ? 'Сначала пропусти выходящих' : 'У двора есть проход'
}
export function riskZone(r: Run) {
  if (r.route === 'R01' || r.zone !== 'street2') return null
  const lane = r.seed % 2 === 0 ? 153 : 118
  const cycle = 270 - Number(r.route.slice(-1)) * 10
  const phase = (r.elapsed + (r.seed % 97)) % cycle
  const x = 400 - 3 * (phase - 30)
  return { x, y: lane, warning: phase < 30 }
}
export function expressCrowd(r: Run) {
  if (r.zone !== 'car' || r.mode === 'quick' || r.mode === 'tutorial' || r.route === 'R01') return
  const elapsed = r.elapsed
  for (const a of r.people) {
    if (a.yielding || a.told) continue
    if (a.id === 2 || a.id === 3) {
      if (elapsed > 370 && elapsed < 655 && r.comfort !== 3) {
        a.home.x = 215 + (a.id === 2 ? -13 : 13)
        a.home.y = 123
      } else if (elapsed >= 655) {
        a.home.x = a.id === 2 ? 128 : 257
        a.home.y = 154
      }
    }
    if (a.id >= 5 && a.id < 12 && elapsed >= 710 && elapsed < 1160) {
      a.home.x = 297 + (a.id - 5) * 11
      a.home.y = elapsed < 935 ? 144 : Math.max(100, 144 - (elapsed - 935) * 0.32)
    }
    if (a.id >= 5 && a.id < 12 && elapsed >= 1160) {
      a.home.x = 350
      a.home.y = 162
    }
  }
}
export function hazard(r: Run) {
  const risk = riskZone(r)
  if (!risk || risk.warning || r.extra.daze > r.tick || distance(risk, r.player) > 15) return false
  r.nerves = Math.max(0, r.nerves - 8)
  r.player.x = clamp(r.player.x - 10, 54, 393)
  r.extra.daze = r.tick + 64
  return true
}
export function askedHint(r: Run) {
  if (r.zone === 'gate' && !r.paid && r.player.x < 184 && r.elapsed < 140)
    return 'В очередь к центральному проходу'
  if (r.zone === 'street2') {
    const a = riskZone(r)
    if (a?.warning && Math.abs(a.y - r.player.y) < 18) return 'Самокат справа! Смени полосу'
  }
  if (r.zone === 'platform' && r.elapsed >= 300 && r.elapsed < 390 && r.mode !== 'tutorial')
    return 'Сначала дай пассажирам выйти'
  if (r.zone === 'car' && r.elapsed >= 870 && r.elapsed < 945 && r.route !== 'R01' && r.mode !== 'quick')
    return 'Выходящие двинулись к дверям'
  return ''
}
