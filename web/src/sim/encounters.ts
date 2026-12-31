import { type Run, distance, doors, pole, byDoor, seat } from './model'
import { inStation, intermediateLeg } from './space'
// Небольшие просьбы на перегоне с паузой перед предупреждением о выходе.
const stories = [
  { ask: 'ГДЕ ПОРУЧЕНЬ?', action: 'Показать', hint: 'Подведи к поручню', reply: 'Вот он! Спасибо!' },
  { ask: 'БУДИ НА МОЕЙ!', action: 'Разбудить', hint: 'Разбуди на остановке', reply: 'Я чуть не проспал!' },
  {
    ask: 'ЕСТЬ ПРОХОД?',
    action: 'Проводить',
    hint: 'Проведи в соседний вагон',
    reply: 'Нашёл своих! Спасибо!'
  },
  { ask: 'КАКАЯ ДВЕРЬ?', action: 'Подсказать', hint: 'Покажи вторую дверь', reply: 'Значит, вторая. Спасибо!' }
] as const
export function encounter(r: Run) {
  if (
    r.planVersion < 5 ||
    r.zone !== 'car' ||
    r.extra.helped ||
    r.elapsed < 140 ||
    r.elapsed > doors(r) - 300 ||
    !r.schedule
  )
    return
  let leg = 0
  for (let i = 0; i < r.index; i++) if (r.plan[i] === 'car') leg++
  const kind = (Number(r.route.slice(-1)) - 1 + leg + ((r.dayId - 1) % 4)) % 4
  if (kind === 1 && !intermediateLeg(r)) return
  const request = stories[kind]!
  const actor = r.people.find((a) => a.id === 1)
  if (!actor) return
  return { actor, kind, request }
}
export function interaction(r: Run) {
  const story = encounter(r)
  if (
    !story ||
    r.extra.escort ||
    r.comfort ||
    byDoor(r) ||
    distance(r.player, story.actor) > 24 ||
    distance(r.player, pole) < 19 ||
    distance(r.player, seat) < 19
  )
    return ''
  if (story.kind === 1 && !inStation(r)) return ''
  return story.request.action
}
export function encounterStep(r: Run, action: string, note: (text: string) => void) {
  const story = encounter(r)
  if (!story) {
    r.extra.escort = false
    return
  }
  const { kind, request, actor } = story
  if (action === request.action) r.extra.escort = true
  if (!r.extra.escort) return
  if (kind !== 1) {
    if (Math.abs(actor.x - r.player.x) > 16) actor.home.x = r.player.x + (actor.x < r.player.x ? -15 : 15)
    actor.home.y = Math.max(138, r.player.y - 6)
  }
  const done =
    kind === 0 ? distance(r.player, pole) < 19 : kind === 1 ? true : kind === 2 ? r.player.x < -65 : byDoor(r)
  if (!done || (kind !== 1 && Math.abs(actor.x - r.player.x) > 44)) return
  r.extra.escort = false
  r.extra.helped = true
  r.extra.speaker = { id: actor.id, line: 7, until: r.tick + 90 }
  r.tally.score += 15
  note(request.reply + ' +15')
}
