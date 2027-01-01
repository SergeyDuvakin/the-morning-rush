import { incline, onBus } from '../sim/space'
import { stairHint } from '../sim/steps'
import { needsDesk } from '../sim/goals'
import { railEntry } from '../sim/rail-entry'
import { laneY } from '../sim/timetable'
import { labels, lineName, routes, stages, station } from '../content/catalog'
import type { Run } from '../sim/model'

// Электричка до метро относится к первому этапу даже после посадки.
export function stageAt(r: Run) {
  return r.zone === 'car' && r.plan[r.index - 1] === 'mcd' ? 1 : stages[r.zone]
}

export function marker(r: Run) {
  const { plan, index, zone, route } = r
  const nodes = routes[route].nodes
  if (r.status === 'office') return 'Офис'
  if (zone === 'street1')
    return nodes.includes('Переход') && (r.crossed || r.player.x >= 160) ? 'Переход' : 'Дом'
  if (zone === 'bus') return 'Автобус'
  if (zone === 'street2' || zone === 'office') return nodes.includes('БЦ') ? 'БЦ' : 'Офис'
  // При выходе сохраняем отметку последнего поезда, пока герой не вышел в город.
  const leg = zone === 'exit' ? index - 1 : index
  const line = lineName(plan[leg]!, plan, leg)
  if (line !== 'Метро') return line
  if (zone === 'transfer' && plan[index + 1] === 'mck') return 'МЦК'
  if (nodes.includes('Пересадка') && plan.slice(0, index + 1).includes('transfer')) return 'Пересадка'
  return 'Метро'
}
export function locationText(r: Run) {
  return r.zone === 'car' ? 'Вагон · ' + lineName(r.zone, r.plan, r.index) : labels[r.zone]
}

export function resumeHint(r: Run) {
  if (incline(r)) return stairHint(r)
  if (onBus(r)) return 'Держись за поручень до метро.'
  switch (r.zone) {
    case 'car':
      return r.asleep
        ? 'Проснись, пока поезд не ушёл в депо!'
        : r.missed
          ? 'Дождись обратного поезда.'
          : 'Выход на «' + station(r.plan, r.index) + '».'
    case 'street1':
      return r.crossed ? 'Продолжай вправо к транспорту.' : 'Перейди дорогу на зелёный.'
    case 'gate':
      return r.paid
        ? 'Проход уже оплачен.'
        : needsDesk(r)
          ? 'Сначала получи жетон в кассе.'
          : 'Оплати проход в центре.'
    case 'escalator':
      return 'Держи вправо →. Снизу едет лента.'
    case 'platform':
      return 'Войди через дверь № 2.'
    case 'exit':
      return 'Иди направо к выходу.'
    case 'street2':
      return 'Вход в здание справа.'
    case 'office':
      return !r.extra.pass
        ? 'Покажи пропуск у стойки.'
        : r.extra.stairs
          ? 'Поднимись на 14-й этаж.'
          : 'Выбери лифт или лестницу.'
    case 'bus':
      return 'Автобус справа, такси слева.'
    case 'mcd':
    case 'mck':
      if (railEntry(r).required && !r.extra.validated)
        return r.extra.inspection ? 'Контролёр проверяет билет.' : 'Покажи билет контролёру перед посадкой.'
      return r.extra.validated ? 'Билет проверен, иди к поезду.' : 'Приложи билет перед посадкой.'
    case 'transfer':
      return laneY(r) > 130 ? 'Обойди ремонт снизу.' : 'Обойди ремонт сверху.'
    default:
      return 'Продолжишь с места остановки.'
  }
}

// Силуэты в сетке 16 × 16. Подписи остаются доступны без иконок.
const symbols: Record<string, string> = {
  Дом: 'M1 7 8 1 15 7V9H13V15H9V10H7V15H3V9H1Z',
  Переход: 'M1 3H15V5H1ZM1 11H15V13H1ZM2 6H5V10H2ZM7 6H10V10H7ZM12 6H15V10H12Z',
  Автобус: 'M3 1H13V4H15V8H13V15H10V13H6V15H3V8H1V4H3ZM5 4V8H11V4ZM5 10V11H7V10ZM9 10V11H11V10Z',
  Метро: 'M0 13 4 2 8 8 12 2 16 13H11L10 9 8 13 6 9 5 13Z',
  Пересадка: 'M1 4H10V1L15 5 10 9V6H1ZM15 10H6V7L1 11 6 15V12H15Z',
  МЦК: 'M8 1A7 7 0 1 0 8.01 1ZM8 4A4 4 0 1 0 8.01 4Z',
  МЦД: 'M3 1H13V11H11L14 15H11L10 13H6L5 15H2L5 11H3ZM5 4V7H11V4ZM5 9V10H7V9ZM9 9V10H11V9Z',
  БЦ: 'M2 3H7V15H2ZM9 1H14V15H9ZM4 5V7H5V5ZM4 9V11H5V9ZM11 3V5H12V3ZM11 7V9H12V7Z',
  Офис: 'M5 2H11V5H15V14H1V5H5ZM7 4V5H9V4ZM2 8V9H7V11H9V9H14V8Z'
}
export function stopIcon(name: string) {
  return (
    '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' +
    symbols[name] +
    '"/></svg>'
  )
}
