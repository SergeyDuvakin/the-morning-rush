import type { Profile } from './profile'
import type { Run } from '../sim/model'
import { outings, souvenirs } from '../content/catalog'
export function weekendPending(p: Profile) {
  return p.days > 0 && p.days % 5 === 0 && p.week.completed < Math.floor(p.days / 5)
}
export function suggestions(p: Profile) {
  const n = p.week.completed % 3
  return [outings[n]!, outings[(n + 1) % 3]!]
}
function grant(p: Profile, id: number) {
  if (!p.week.owned.includes(id)) p.week.owned.push(id)
}
export function collect(p: Profile, r: Run) {
  if (r.extra.coffee) p.week.coffee++
  if (r.extra.risk) p.week.hare++
  for (const [index, n] of [1, 5, 10].entries()) if (p.week.coffee >= n) grant(p, index + 7)
  for (const [index, n] of [5, 10, 20].entries()) if (p.week.hare >= n) grant(p, index + 4)
}
export function closeWeekend(p: Profile, id: number) {
  if (!weekendPending(p)) return false
  if (id !== 3 && (!p.week.run || p.week.run.status !== 'office' || p.week.run.extra.chapter !== id))
    return false
  p.week.completed++
  p.week.run = null
  grant(p, id)
  if (id !== 3) {
    p.weekendDone = true
    if (!p.owned.includes('tima')) p.owned.push('tima')
  }
  return true
}
const slots = ['hand', 'hat', 'pin', 'hat', 'hat', 'face', 'hand', 'pin', 'neck', 'hand']
export function equip(p: Profile, id: number) {
  if (!p.week.owned.includes(id)) return
  const wear = p.week.equipped
  p.week.equipped = wear.filter((n) => slots[n] !== slots[id])
  if (!wear.includes(id)) p.week.equipped.push(id)
}
export function souvenirText(p: Profile) {
  return souvenirs.map((name, i) => (p.week.owned.includes(i) ? '✓ ' + name : '○ ' + name)).join(' · ')
}
