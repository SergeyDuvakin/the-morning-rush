import { meetsTask } from './task'
import type { Run } from '../sim/model'
import { collect } from './week'
import { cityTime } from '../content/catalog'
import { unlock, type Profile, type Receipt } from './profile'
export function outcome(r: Run): Receipt {
  const won = r.status === 'office'
  const t = r.tally,
    time = Math.floor(r.left / 60),
    personal = r.mode === 'practice'
  const target = r.planVersion >= 6 && r.route !== 'R01' ? 6 * 60 : r.total / 5
  const margin = Math.max(0, Math.ceil((target - r.left) / 60))
  const stars = won ? (margin ? 1 : t.bestComfort >= 2 ? 3 : 2) : 0
  const task = won && meetsTask(r)
  const points = won
    ? Math.max(
        50,
        100 +
          t.score +
          3 * time +
          40 * t.bestComfort +
          20 * t.courtesy +
          5 * r.extra.found +
          (r.extra.secret ? 50 : 0) -
          30 * t.scandals
      )
    : 0
  return {
    dayId: r.dayId,
    attempt: r.attempt,
    route: r.route,
    won,
    time,
    city: cityTime(r.left, r.total),
    margin,
    points,
    stars,
    task,
    coins: personal || !won ? 0 : 3 * stars + r.extra.found + (task ? 5 : 0),
    personal
  }
}
export function settle(p: Profile, r: Run) {
  if (!['office', 'late', 'depot'].includes(r.status)) throw Error('Незавершённый день')
  const receipt = outcome(r)
  const { points, stars, coins, won } = receipt
  if (r.mode === 'ranked') {
    if (p.lastDay === r.dayId && p.receipt) return p.receipt
    if (r.dayId !== p.days + 1 || r.attempt !== p.run?.attempt || p.run.route !== r.route)
      throw Error('День изменился')
    for (const field of ['coins', 'tokens', 'rides'] as const)
      if (p.wallet[field] < r.spent[field]) throw Error('Неверные расходы')
    for (const field of ['coins', 'tokens', 'rides'] as const) p.wallet[field] -= r.spent[field]
    p.wallet.debt += r.spent.debt
    p.wallet.coins += coins
    p.career += points
    p.days++
    p.lastDay = r.dayId
    p.streak = won ? p.streak + 1 : 0
    p.bestStreak = Math.max(p.bestStreak, p.streak)
    if (won) collect(p, r)
    p.run = null
    p.receipt = receipt
    p.last = r
    unlock(p)
  } else if (!receipt.personal) throw Error('Режим без зачёта')
  p.best[r.route] = Math.max(p.best[r.route] ?? 0, points)
  p.stars[r.route] = Math.max(p.stars[r.route] ?? 0, stars)
  return receipt
}
