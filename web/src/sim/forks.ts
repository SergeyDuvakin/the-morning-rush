import { bridgeSeconds, hasFlow, inspectionBonus, inspectionTicks } from './rules'
import type { Run } from './model'
import type { RouteId, Zone } from '../content/catalog'
type Fork = { zone: Zone; preview: string; options: [string, string]; result: [string, string] }
const choices: Record<RouteId, Fork> = {
  R01: {
    preview: 'У поручня или в хвосте',
    zone: 'platform',
    options: ['Поручень рядом', 'Хвост · дальше'],
    result: ['У поручня тесно', 'В хвосте свободнее · до двери дальше']
  },
  R02: {
    preview: 'К кассе или в тихий зал',
    zone: 'street1',
    options: ['Касса · толпа', 'В обход · тише'],
    result: ['Касса близко · час пик', 'Малый зал · касса справа']
  },
  R03: {
    preview: 'Сквозь арку или рынок',
    zone: 'car',
    options: ['Арка ↑ · тесно', 'Рынок ↓ · крюк'],
    result: ['Арка · сверху, сквозь толпу', 'Рынок · снизу, до поезда дальше']
  },
  R04: {
    preview: 'Выйти во дворе или у метро',
    zone: 'bus',
    options: ['Метро · тише', 'Двор · на 2 с раньше'],
    result: ['Метро · до кассы близко', 'Двор · к кассе через очередь']
  },
  R05: {
    preview: 'Лифт или 14 этажей пешком',
    zone: 'street2',
    options: ['Ждать лифт', 'Пешком · 14 эт.'],
    result: ['Покажи пропуск · лифт сверху', 'Покажи пропуск · лестница внизу']
  },
  R06: {
    preview: 'Левый вагон ближе к МЦК',
    zone: 'platform',
    options: ['Через зал', 'К МЦК · выход ←'],
    result: ['К переходу через зал', 'Из левого вагона ближе на МЦК']
  },
  R07: {
    preview: 'Контролёр или общая очередь',
    zone: 'street1',
    options: ['Сразу · очередь', 'Проверка ' + inspectionTicks / 60 + ' с · +' + inspectionBonus],
    result: ['Валидатор у платформы', 'Приложи билет у контролёра · +' + inspectionBonus]
  },
  R08: {
    preview: 'Мост за ' + bridgeSeconds + ' с или пересадка',
    zone: 'car',
    options: ['Вторая линия', 'Мост · −' + bridgeSeconds + ' с'],
    result: ['На второй поезд через переход', 'Мост · −' + bridgeSeconds + ' с вместо поезда']
  }
}
export const routePreview = (id: RouteId) => choices[id].preview
export function selectedPath(r: Run) {
  if (!r.extra.fork) return ''
  const choice = choices[r.route].options[r.extra.fork - 1]!
  if (r.route === 'R05' && r.status === 'office')
    return choice + ' · финиш ' + (r.extra.stairs ? 'пешком' : 'на лифте')
  if (via(r, 'R06') && r.index > r.plan.indexOf('car'))
    return choice + ' · ' + (r.extra.shortExit ? 'короткий выход' : 'через зал')
  return choice
}
export function fork(r: Run) {
  if (
    r.planVersion < 6 ||
    r.extra.fork ||
    r.zone !== choices[r.route].zone ||
    r.index !== r.plan.indexOf(r.zone)
  )
    return null
  if (r.zone === 'bus') {
    if (!r.extra.busStart) {
      if (!hasFlow(r.planVersion) || r.extra.waiting || r.extra.taxi || r.player.x < 202) return null
    } else if (r.elapsed - r.extra.busStart >= 205) return null
  }
  if (r.zone === 'car' && (r.elapsed < 240 || r.elapsed > 720)) return null
  if (r.zone === 'street1' && r.player.x > 100) return null
  return choices[r.route]
}
export function choose(r: Run, key: string) {
  const pair = fork(r)
  if (!pair) return false
  r.extra.fork = key === 'forkB' ? 2 : 1
  r.notice = pair.result[r.extra.fork - 1]!
  r.noticeUntil = r.tick + 109
  return true
}
export const via = (r: Run, route: RouteId) => r.route === route && r.extra.fork === 2
export const firstTrain = (r: Run) =>
  r.zone === 'car' && (!hasFlow(r.planVersion) || r.index === r.plan.indexOf('car'))
export const bridge = (r: Run) =>
  via(r, 'R08') && r.zone === 'transfer' && r.index === r.plan.indexOf('transfer')
export function entrance(r: Run) {
  if (r.planVersion < 6) return
  const p = r.player,
    alt = r.extra.fork === 2
  if (firstTrain(r)) {
    if (alt && (r.route === 'R01' || r.route === 'R06')) p.x -= 448
    if (via(r, 'R01')) p.x -= 55
    if (via(r, 'R07') && r.extra.validated) {
      p.x = 221
      r.tally.score += inspectionBonus
    }
  }
  if (r.zone === 'gate') {
    if (r.route === 'R02') Object.assign(p, alt ? { x: 55, y: 169 } : { x: 106, y: 119 })
    if (r.route === 'R04') Object.assign(p, alt ? { x: 55, y: 166 } : { x: 108, y: 120 })
  }
  if (r.zone === 'transfer') {
    if (r.route === 'R03') Object.assign(p, alt ? { x: 55, y: 157 } : { x: 126, y: 110 })
    if (via(r, 'R06') && r.extra.shortExit) p.x = 240
  }
  if (r.zone === 'platform' && r.route === 'R03' && r.index > r.plan.indexOf('transfer')) p.x = alt ? 57 : 153
  if (via(r, 'R07') && r.zone === 'mcd') p.y = 162
  if (via(r, 'R08') && r.zone === 'mck') p.y = 166
}
export function populationChange(r: Run) {
  if (r.planVersion < 6) return 0
  const alt = r.extra.fork === 2
  if (r.zone === 'gate' && r.route === 'R02') return alt ? -7 : 4
  if (r.zone === 'transfer' && r.route === 'R03') return alt ? -6 : 6
  if (r.zone === 'gate' && r.route === 'R04') return alt ? 7 : -4
  if (r.zone === 'mcd' && via(r, 'R07')) return -8
  if (r.zone === 'mck' && via(r, 'R08')) return 7
  return 0
}
