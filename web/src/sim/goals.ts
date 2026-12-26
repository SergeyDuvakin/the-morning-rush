import { cityGoal, otherAction, otherHint } from './city'
import { askedHint } from './pressure'
import { station } from '../content/catalog'
import { type Run, door, doors, atDoor, opening, doorOpen, corner, pole, seat, gate, distance } from './model'
export const green = (r: Run) => r.elapsed % 600 >= 240
export function fare(r: Run) {
  const w = r.initial
  if (r.paid || r.imperfect || (w.unlim !== '' && w.unlim === r.passDate)) return 'Пройти'
  if (w.rides > 0) return 'Проездной'
  if (w.tokens > 0) return 'Жетон'
  if (w.coins - r.spent.coins >= 5) return 'Купить · 5'
  return 'В долг −15 с'
}
export function ready(r: Run) {
  return r.elapsed >= 360 && r.elapsed < 900 && !r.seatGiven
}
export function context(r: Run) {
  const p = r.player
  if (r.asleep) return 'Проснуться'
  const extra = otherAction(r)
  if (extra) return extra
  if (r.zone === 'gate' && !r.paid && distance(p, gate) <= 23) return fare(r)
  if (r.zone === 'platform' && atDoor(p) && (!isLesson(r) || r.asked)) return 'Войти'
  if (r.zone === 'car') {
    if (atDoor(p) && r.mode !== 'tutorial') return 'Выйти'
    if (r.mode !== 'quick') {
      if (r.comfort === 3 && r.hold >= 30) return 'Уступить'
      if (distance(p, seat) < 19 && ready(r)) return 'Сесть'
      if (distance(p, pole) < 19) return 'Держаться'
      if (distance(p, corner) < 18) return 'В угол'
    }
  }
  if (r.zone === 'street2' && p.x >= 322 && p.y <= 130)
    return r.plan.includes('office') ? 'Войти в БЦ' : 'В офис'
  return 'Пропустите'
}
const isLesson = (r: Run) => r.mode === 'tutorial'
export const lightTime = (r: Run) => Math.ceil(((green(r) ? 600 : 240) - (r.elapsed % 600)) / 60)
export function goal(r: Run) {
  const p = r.player
  const extra = cityGoal(r)
  if (extra) return extra
  switch (r.zone) {
    case 'street1':
      return p.x < 252 ? { x: 259, y: 137 } : { x: 365, y: 119 }
    case 'gate':
      return r.paid ? { x: 365, y: 130 } : gate
    case 'escalator':
      return { x: 368, y: p.y < 130 ? 115 : 150 }
    case 'platform':
      return isLesson(r) && !r.asked ? { x: 295, y: 111 } : door
    case 'car':
      return isLesson(r) ? pole : door
    case 'exit':
      return { x: 360, y: 122 }
    case 'street2':
      return { x: 341, y: 114 }
    default:
      return { x: 360, y: 134 }
  }
}
export function instruction(r: Run) {
  const p = r.player,
    t = r.elapsed
  if (r.asleep) return 'Проснись! Скоро депо'
  if (r.notice && r.noticeUntil > r.tick && !(r.zone === 'car' && t >= doors(r) - 60)) return r.notice
  const warning = askedHint(r)
  if (warning) return warning
  const city = otherHint(r)
  if (city) return city
  if (r.stall >= 600) return 'Веди героя к жёлтой метке'
  switch (r.zone) {
    case 'street1':
      return p.x >= 252
        ? r.plan[1] === 'bus'
          ? 'К автобусу →'
          : r.plan[1] === 'mcd'
            ? 'К электричке →'
            : 'Справа вход в метро'
        : !green(r)
          ? 'Красный · подожди ' + lightTime(r) + ' с'
          : 'Зелёный · переходи по зебре!'
    case 'gate':
      return r.paid
        ? 'Проход открыт · иди вправо'
        : distance(p, gate) < 23
          ? 'Нажми «' + fare(r) + '»'
          : 'К турникету по центру'
    case 'escalator':
      return 'Сверху иди, снизу стой · выход →'
    case 'platform':
      if (isLesson(r) && !r.asked)
        return distance(p, { x: 312, y: 111 }) < 35 ? 'Попроси пассажира отойти' : 'Веди Серёгу к жёлтой метке'
      if (!doorOpen(r))
        return (
          'До открытия дверей ' + Math.ceil((t < doors(r) ? doors(r) - t : opening(r) + 720 - t) / 60) + ' с'
        )
      return atDoor(p) ? 'Нажми «Войти»' : 'К жёлтой двери · ' + Math.ceil((opening(r) + 480 - t) / 60) + ' с'
    case 'car':
      if (isLesson(r)) return distance(p, pole) < 19 ? 'Нажми «Держаться»' : 'К поручню под жёлтой меткой'
      if (r.mode === 'quick')
        return atDoor(p)
          ? doorOpen(r)
            ? 'Сейчас! Нажми «Выйти»'
            : 'Приготовься выйти'
          : 'Протиснись к жёлтой двери'
      if (r.missed) return 'Проехали! Возвращаемся обратно'
      if (doorOpen(r))
        return atDoor(p) ? 'Нажми «Выйти»' : 'Выход · ' + Math.ceil((doors(r) + 480 - t) / 60) + ' с'
      if (t >= doors(r) - (r.hero === 'varya' ? 120 : 180))
        return 'Двери откроются через ' + Math.ceil((doors(r) - t) / 60) + ' с'
      if (t >= 510 && t < 570) return '! Качка · держись'
      if (t >= 360 - (r.hero === 'kostya' ? 180 : 90) && t < 360) return 'Сейчас освободится место'
      if (r.comfort === 3) return 'Уступишь место? Бонус останется'
      if (ready(r)) return 'Свободно! Сядь или иди к двери'
      return t < 270
        ? 'Хватай поручень или иди к двери'
        : 'Скоро «' + station(r.plan, r.index) + '» · к двери →'
    case 'exit':
      return 'Выход № 2 · в город →'
    case 'street2':
      return r.plan.includes('office')
        ? 'К вывеске «Вход в БЦ» →'
        : context(r) === 'В офис'
          ? 'Нажми «В офис»'
          : 'Мимо курьеров к вывеске «ОФИС»'
    default:
      return 'К жёлтой метке'
  }
}
