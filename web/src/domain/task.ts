import { seatDeadline } from '../sim/goals'
import { tasks } from '../content/catalog'
import type { Run } from '../sim/model'

export function meetsTask(r: Run) {
  const t = r.tally
  return !![
    t.pushHits === 0,
    t.bestComfort === 3,
    t.gripped,
    t.courtesy > 0,
    r.left >= 1200,
    t.scandals === 0,
    r.extra.coffee,
    r.extra.charged,
    r.extra.secret,
    r.extra.risk
  ][r.task]
}
export function taskReason(r: Run) {
  if (r.status === 'late' || r.status === 'depot') return 'Нужно успеть в офис'
  return [
    'Был толчок',
    'Не успел сесть',
    'Не удержал поручень',
    'Не уступил место',
    'Осталось меньше 20 с',
    'Случился скандал',
    'Не купил кофе',
    'Телефон не заряжен',
    'Значок не найден',
    r.extra.validated ? 'Билет подтверждён' : 'Была проверка'
  ][r.task]!
}
export function taskHint(r: Run) {
  const satisfied = meetsTask(r)
  // Условия «без толчков», «с запасом» и «без скандалов» проверяются до самого финиша.
  if ([0, 4, 5].includes(r.task)) return satisfied ? tasks[r.task]! : taskReason(r)
  if (r.task === 9 && r.extra.risk && !r.extra.checked) return 'Жди контроля'
  if (satisfied) return 'Задание выполнено ✓'
  const upcoming = r.plan.slice(r.index)
  const anotherCar = r.plan.indexOf('car', r.index + 1) !== -1
  const canSit =
    anotherCar || (r.zone === 'car' && !r.seatGiven && (r.elapsed < seatDeadline(r) || r.comfort === 3))
  const possible = [
    true,
    canSit,
    upcoming.includes('car'),
    canSit,
    true,
    true,
    upcoming.includes('street2') && r.initial.coins - r.spent.coins >= 3,
    r.plan.some((z, i) => i >= r.index && z === 'car' && ['mcd', 'mck'].includes(r.plan[i - 1]!)),
    upcoming.includes('transfer'),
    !r.extra.validated && upcoming.includes('mcd')
  ]
  return possible[r.task] ? tasks[r.task]! : taskReason(r)
}
