import { extension, exchanging, intermediateLeg, barrier, passY } from './space'
import { type Run, type Passenger, clamp, distance, door, doors } from './model'
import { planDay, stopInterval, stopOpens } from './timetable'
import { hasFlow } from './rules'

// Две очереди оставляют середину выхода свободной. Цель корректируется до
// шага и разделения соседей, сами координаты и места после поездки не меняем.
export function queueTarget(a: Passenger) {
  const origin = a.home.x < 0 ? -448 : 0
  const center = origin + door.x
  const dx = a.home.x - center
  if (Math.abs(dx) >= 22 || a.home.y + a.offset >= 147 || a.told || a.yielding) return a.home.x
  const side = dx === 0 ? (a.id % 2 ? 1 : -1) : Math.sign(dx)
  return center + side * (22 + (a.id % 3) * 3)
}
export const approachingExit = (r: Run) =>
  hasFlow(r.planVersion) && r.zone === 'car' && !!r.schedule && r.elapsed >= doors(r) - 210
export function dailyNews(route: Run['route'], day: number, seed: number) {
  if (day === 1) return ''
  const plan = planDay(route, day, seed)
  const event = {
    market: 'Уличный рынок',
    couriers: 'Спешат курьеры',
    roadwork: 'Ремонт у метро',
    pigeons: 'Стая голубей',
    none: ''
  }[plan.event]
  const news = {
    peak: 'Утренний пик',
    meeting: 'Планёрка в девять',
    quiet: 'Свободнее в пятницу',
    rush: plan.forecast,
    alley: 'У двора есть проход',
    clear: '',
    works: 'Ремонт'
  }[plan.news]
  return plan.forecast !== 'Ясно'
    ? plan.forecast
    : plan.news === 'alley' || plan.news === 'works'
      ? event || 'Пропусти выходящих'
      : news
}
export function riskZone(r: Run) {
  if (r.route === 'R01' || r.zone !== 'street2') return null
  const lane = r.seed % 2 === 0 ? 153 : 127
  const size = extension(r)
  const cycle = 270 - Number(r.route.slice(-1)) * 10 + Math.round(size / 3.2)
  const phase = (r.elapsed + (r.seed % 97)) % cycle
  const x = 476 - 3.2 * (phase - 30)
  const detour = Math.min(1, Math.max(0, (130 - Math.abs(x - barrier(r))) / 85))
  const y = size ? lane + (passY(r) - lane) * detour : lane
  return { x, y, warning: phase < 30 }
}
export function expressCrowd(r: Run) {
  if (r.zone !== 'car' || r.mode === 'quick' || r.mode === 'tutorial' || r.route === 'R01') return
  const local = r.elapsed % stopInterval,
    before = doors(r) - r.elapsed,
    elapsed = r.elapsed
  for (const a of r.people) {
    if (a.yielding || a.told || a.x < 0 || exchanging(r, a)) continue
    if (a.id === 2 || a.id === 3) {
      if (elapsed > 370 && elapsed < 655 && r.comfort !== 3) {
        a.home.x = 215 + (a.id === 2 ? -13 : 13)
        a.home.y = 135
      } else if (elapsed >= 655) {
        a.home.x = a.id === 2 ? 128 : 257
        a.home.y = 154
      }
    }
    if (a.id >= 5 && a.id < (r.schedule?.service[r.index]?.rush ? 15 : 12)) {
      if (local >= 440 && intermediateLeg(r)) {
        a.home.x = 251 + ((a.id * 31) % 122)
        a.home.y = local >= stopOpens ? 135 + (a.id % 3) * 16 : 145
      } else if (elapsed > stopInterval && local < 200 && before > 850) {
        a.home.x = 120 + ((a.id * 47) % 180)
        a.home.y = 137 + (a.id % 3) * 13
      } else if (before <= 370) {
        a.home.x = before > -80 ? 271 + (a.id - 5) * 13 : 277 + (a.id % 5) * 24
        a.home.y = before <= -80 ? 163 : before > 145 ? 144 : Math.max(100, 144 - (145 - before) * 0.32)
      }
    }
  }
}
export function hazard(r: Run) {
  const risk = riskZone(r)
  if (
    !risk ||
    (r.player.x >= 322 && r.player.y <= 130) ||
    risk.warning ||
    r.extra.daze > r.tick ||
    distance(risk, r.player) > 15
  )
    return false
  r.nerves = Math.max(0, r.nerves - 8)
  r.player.x = clamp(r.player.x - 10, 54 - extension(r), 393)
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
  if (r.zone === 'platform' && r.elapsed >= doors(r) - 60 && r.elapsed < doors(r) + 30 && r.mode !== 'tutorial')
    return 'Сначала дай пассажирам выйти'
  if (
    r.zone === 'car' &&
    r.elapsed >= doors(r) - 210 &&
    r.elapsed < doors(r) - 135 &&
    r.route !== 'R01' &&
    r.mode !== 'quick'
  )
    return 'Выходящие двинулись к дверям'
  return ''
}
