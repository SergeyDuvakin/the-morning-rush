import { type Run, distance, doors, pole, byDoor, seat, workWeek } from './model'
import { inStation, intermediateLeg } from './space'
import { stopInterval, stopOpens, laneY } from './timetable'
import { hasConnections, passengerMass, encounterBonus, replyLead, hasFlow } from './rules'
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
  let kind = (Number(r.route.slice(-1)) - 1 + leg + ((r.dayId - 1) % 4)) % 4
  const last = r.extra.weekStories?.at(-1)
  if (last) {
    if (last.day === r.dayId && last.scene === r.index) kind = last.story
    else if (kind === last.story) kind = (kind + 1) % stories.length
  }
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
  const contact = r.extra.contact
  if (
    contact &&
    contact.scene === r.index &&
    contact.replyAt &&
    r.elapsed >= contact.replyAt &&
    hasConnections(r.planVersion)
  ) {
    const friend = r.people.find((a) => a.id === 1)
    contact.replyAt = 0
    if (friend && friend.kind === contact.kind && !friend.told) {
      friend.yielding = 108
      friend.offset = friend.y > 137 ? -21 : 21
      if (!r.extra.speaker && !r.extra.offer && !r.selectedDoor && r.elapsed < doors(r) - 90)
        r.extra.speaker = { id: friend.id, line: 8 + contact.story, until: r.tick + 84 }
    }
  }
  const story = encounter(r)
  if (!story) {
    r.extra.escort = false
    return
  }
  const { kind, request, actor } = story
  if (hasFlow(r.planVersion)) {
    const history = (r.extra.weekStories ??= [])
    const last = history.at(-1)
    if (!last || last.day !== r.dayId || last.scene !== r.index)
      history.push({ day: r.dayId, scene: r.index, kind: actor.kind, story: kind, helped: false })
  }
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
  const memory = r.extra.weekStories?.at(-1)
  if (memory) memory.helped = true
  if (hasConnections(r.planVersion)) {
    const segment = Math.ceil((r.elapsed + 96 - stopOpens) / stopInterval)
    const arrival = segment * stopInterval + stopOpens
    const stops = r.schedule?.service[r.index]?.stops.length ?? 0
    // Завершить реплику до предупреждения о своей станции.
    const replyAt = segment < stops - 1 ? arrival : doors(r) - replyLead
    r.extra.contact = { scene: r.index, kind: actor.kind, story: kind, replyAt }
  }
  r.extra.speaker = { id: actor.id, line: 7, until: r.tick + 90 }
  r.tally.score += encounterBonus
  note(request.reply + ' +' + encounterBonus)
}
// Только события до начала дня. Повтор не наследует уже выданный бонус.
export function rememberWeek(r: Run, previous: Run | null) {
  if (!hasFlow(r.planVersion) || !previous?.extra.weekStories || workWeek(previous.dayId) !== workWeek(r.dayId))
    return
  const history = previous.extra.weekStories.filter((s) => s.day < r.dayId)
  if (history.length) r.extra.weekStories = structuredClone(history)
}
function familiar(r: Run) {
  const history = r.extra.weekStories
  if (!history || !hasFlow(r.planVersion)) return
  const morning = r.zone === 'car' && r.index === r.plan.indexOf('car')
  const final = r.zone === 'street2' && r.route === 'R08'
  if (!morning && !final) return
  const day = morning ? r.dayId - 1 : r.dayId
  let last: (typeof history)[number] | undefined
  for (const event of history) if (event.day === day && event.helped) last = event
  const person = r.people.find((a) => a.id === 1)
  if (!last || !person) return
  const other = r.people.find((a) => a.id !== 1 && a.kind === last.kind)
  if (other) {
    other.kind = person.kind
    other.mass = person.mass
  }
  person.kind = last.kind
  person.mass = passengerMass(last.kind)
  person.x = person.home.x = r.player.x + 44
  person.y = person.home.y = 145
  person.yielding = 122
  person.offset = 14
  if (final) person.lane = 1
  r.extra.speaker = { id: person.id, line: morning ? 14 + last.story : 18, until: r.tick + 128 }
}
// Попутчик занимает существующее место в потоке. Состав и PRNG не растут.
export function meetAgain(r: Run) {
  familiar(r)
  const link = r.extra.contact
  if (!link) return
  delete r.extra.contact
  if (!hasConnections(r.planVersion) || link.scene + 1 !== r.index || r.zone !== 'transfer') return
  const friend = r.people.find((a) => a.id === 1)
  if (!friend) return
  const lane = laneY(r)
  friend.kind = link.kind
  friend.mass = passengerMass(friend.kind)
  friend.lane = 0
  friend.x = friend.home.x = 148
  friend.y = friend.home.y = lane
  friend.yielding = 150
  friend.offset = lane < 130 ? -10 : 11
  r.extra.speaker = { id: friend.id, line: lane < 130 ? 12 : 13, until: r.tick + 137 }
}
