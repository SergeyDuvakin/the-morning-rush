import { type Run, type Input, carOrigin, byDoor } from './model'
import { legIndex, stopInterval, stopOpens } from './timetable'
import { intermediateLeg } from './space'
import { hasFlow, supportBonus, hasConnections, passageBonus, passageLead } from './rules'

// Интервал подхода к станции и обмена пассажирами. Выход на своей станции сюда не входит.
function available(r: Run) {
  const age = r.elapsed % stopInterval
  return (
    hasConnections(r.planVersion) &&
    intermediateLeg(r) &&
    age >= stopOpens - passageLead &&
    age <= stopOpens + 90
  )
}
function clear(r: Run, x: number) {
  const delta = x - r.player.x
  return delta >= 26 && delta <= 69 && r.player.y < 139
}
export function steady(r: Run) {
  return (
    hasFlow(r.planVersion) &&
    r.comfort === 1 &&
    r.hold >= 30 &&
    r.elapsed % stopInterval === stopOpens &&
    intermediateLeg(r)
  )
}
export function supportHint(r: Run) {
  const age = r.elapsed % stopInterval
  if (
    !hasFlow(r.planVersion) ||
    age < 162 ||
    age >= stopOpens - passageLead ||
    r.extra.offer ||
    r.extra.escort ||
    r.comfort > 1 ||
    !intermediateLeg(r)
  )
    return ''
  return r.comfort ? 'Держись до торможения · +' + supportBonus : 'За поручень до торможения · +' + supportBonus
}
export function passageHint(r: Run) {
  const p = r.extra.passage
  if (
    !p ||
    p.paid ||
    r.comfort ||
    r.extra.escort ||
    r.extra.offer ||
    !available(r) ||
    p.stop !== legIndex(r) ||
    r.elapsed % stopInterval >= stopOpens
  )
    return ''
  if (p.moved && clear(r, p.door)) return 'Проход свободен · дождись остановки'
  return byDoor(r) ? 'Отойди влево ← дай выйти · +' + passageBonus : ''
}
export function giveWay(r: Run, i: Input) {
  if (!available(r) || r.comfort || r.extra.escort) return false
  const stop = legIndex(r),
    age = r.elapsed % stopInterval
  const p = r.extra.passage
  if (!p || p.stop !== stop) {
    if (!byDoor(r) || age >= stopOpens) return false
    r.extra.passage = { stop, door: carOrigin(r) ? -117 : 331, moved: false, paid: false }
    return false
  }
  if (p.paid) return false
  if (i.x < -0.3 && p.door - r.player.x > 12) p.moved = true
  if (age < stopOpens || !p.moved || !clear(r, p.door)) return false
  p.paid = true
  r.tally.score += passageBonus
  return true
}
