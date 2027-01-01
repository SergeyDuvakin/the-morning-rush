import { rideLength, busAge, busArrived, shortRide, inStation } from './space'
import { canRequest, stairHint } from './steps'
import { incline, inclineGoal, detour, passY, barrier, extension, lowerDetour, onBus } from './space'
import { serviceHint, lineStop, stopInterval, stopOpens } from './timetable'
import { cityGoal, otherAction, otherHint, busHere, trainHere, liftHere } from './city'
import { askedHint } from './pressure'
import { via, fork, firstTrain } from './forks'
import { passageHint, supportHint } from './passage'
import { station } from '../content/catalog'
import {
  type Run,
  localPoint,
  door,
  doors,
  byDoor,
  opening,
  doorOpen,
  boardingTicks,
  corner,
  pole,
  seat,
  desk,
  gate,
  distance
} from './model'
import { green, lightTime } from './traffic'
export { green, lightTime }
export function fare(r: Run) {
  const w = r.initial
  if (r.extra.issuing) return w.tokens > 0 ? 'Жетон' : 'Купить · 5'
  if (r.extra.issued && !r.paid) return 'Жетон'
  if (r.paid || r.imperfect || (w.unlim !== '' && w.unlim === r.passDate)) return 'Пройти'
  if (w.rides > 0) return 'Проездной'
  if (w.tokens > 0) return 'Жетон'
  if (w.coins - r.spent.coins >= 5) return 'Купить · 5'
  return 'В долг −15 с'
}
export function needsDesk(r: Run) {
  return r.zone === 'gate' && r.extra.counter && !r.extra.issued && ['Жетон', 'Купить · 5'].includes(fare(r))
}
function deskAction(r: Run) {
  return r.extra.issuing ? 'Выдача…' : r.initial.tokens ? 'Взять жетон' : 'Купить · 5'
}
export function seatDeadline(r: Run) {
  const limit = r.planVersion < 3 || r.route === 'R01' ? 900 : r.schedule?.service[r.index]?.rush ? 570 : 720
  return limit
}
export function ready(r: Run) {
  return r.elapsed >= 360 && r.elapsed < seatDeadline(r) && !r.seatGiven
}
export function context(r: Run) {
  const p = r.player
  if (r.asleep) return 'Проснуться'
  const extra = otherAction(r)
  if (extra) return extra
  if (needsDesk(r)) return distance(p, desk) <= 21 ? deskAction(r) : 'Пропустите'
  if (r.zone === 'gate' && !r.paid && distance(p, gate) <= 23) return fare(r)
  if (r.zone === 'platform' && byDoor(r) && (!isLesson(r) || r.asked)) return 'Войти'
  if (r.zone === 'car') {
    if (byDoor(r) && r.mode !== 'tutorial') return 'Выйти'
    if (r.mode !== 'quick') {
      if (r.comfort === 3) return r.hold >= 30 ? 'Уступить' : 'Сажусь…'
      if (distance(p, localPoint(r, seat)) < 19 && ready(r)) return 'Сесть'
      if (distance(p, localPoint(r, pole)) < 19) return 'Держаться'
      if (distance(p, localPoint(r, corner)) < 18) return 'В угол'
    }
  }
  if (r.zone === 'street2' && p.x >= 322 && p.y <= 130)
    return r.plan.includes('office') ? 'Войти в БЦ' : 'В офис'
  return 'Пропустите'
}
const isLesson = (r: Run) => r.mode === 'tutorial'
export function goal(r: Run) {
  const p = r.player
  if (incline(r)) return inclineGoal(r)
  if (detour(r)) return { x: barrier(r) + 67, y: passY(r) }
  const extra = cityGoal(r)
  if (extra) return extra
  switch (r.zone) {
    case 'street1':
      return p.x < 252 ? { x: 259, y: 137 } : { x: 365, y: 119 }
    case 'gate':
      return r.paid ? { x: 365, y: 130 } : needsDesk(r) ? desk : gate
    case 'escalator':
      return { x: 368, y: p.y < 130 ? 115 : 150 }
    case 'platform':
      return isLesson(r) && !r.asked ? { x: 295, y: 111 } : door
    case 'car':
      return isLesson(r) ? pole : localPoint(r, door)
    case 'exit':
      return { x: 360, y: 122 }
    case 'street2':
      return { x: 341, y: 114 }
    default:
      return { x: 360, y: 134 }
  }
}
// Только точки, требующие нажатия. Зебра, выход и проход мимо ремонта остаются сквозными.
export function actionPoint(r: Run) {
  switch (r.zone) {
    case 'gate':
      return r.paid ? null : goal(r)
    case 'shop':
    case 'garden':
    case 'park':
      return r.extra.taken ? null : goal(r)
    case 'office':
      return r.extra.stairs ? null : goal(r)
    case 'bus':
    case 'mcd':
    case 'mck':
    case 'platform':
    case 'car':
    case 'street2':
      return detour(r) ? null : goal(r)
    default:
      return null
  }
}
export function highlight(r: Run, action: string) {
  if (incline(r) && action === 'Пропустите') return canRequest(r) ? 'ready' : r.askCool ? 'wait' : 'away'
  const target = actionPoint(r)
  if (!target || distance(r.player, target) > 23) return 'away'
  if (action === 'Пропустите' && !(r.zone === 'platform' && r.mode === 'tutorial' && !r.asked)) return 'away'
  if (
    r.extra.issuing > 0 ||
    !!r.extra.inspection ||
    (onBus(r) && !!r.comfort) ||
    ((r.zone === 'platform' || r.zone === 'car') && (r.zone === 'platform' || !isLesson(r)) && !doorOpen(r)) ||
    (r.zone === 'bus' && !onBus(r) && !busHere(r)) ||
    (action === 'В лифт' && !liftHere(r)) ||
    ((r.zone === 'mcd' || r.zone === 'mck') && action === 'Войти' && !trainHere(r))
  )
    return 'wait'
  return 'ready'
}
export function instruction(r: Run) {
  const p = r.player,
    t = r.elapsed
  if (r.asleep) return 'Проснись! Скоро депо'
  if (r.extra.inspection) return 'Проверка билета · ' + Math.ceil(r.extra.inspection / 60) + ' с'
  if (onBus(r)) {
    const left = rideLength(r) - busAge(r)
    if (busArrived(r)) return shortRide(r) ? 'Двор · выходим раньше' : 'Метро · выходим'
    if (left <= 180 && left > 120) return r.comfort ? 'Тормозим · держишься' : 'Тормозим · держись!'
  }
  if (
    r.zone === 'car' &&
    r.mode !== 'quick' &&
    !isLesson(r) &&
    t % stopInterval >= stopOpens - 60 &&
    t % stopInterval < stopOpens &&
    t < doors(r)
  )
    return r.comfort ? 'Качка · есть опора' : 'Качка · держись!'
  if (needsDesk(r)) {
    if (r.extra.issuing) return 'Кассир выдаёт жетон · ' + Math.ceil((r.extra.issuing - r.elapsed) / 60) + ' с'
    if (distance(p, desk) <= 21) return 'У кассы нажми «' + deskAction(r) + '»'
    return (
      (p.x > desk.x ? '← К кассе' : 'К кассе →') +
      (r.initial.tokens ? ' · жетон оплачен' : ' · жетон за 5 монет')
    )
  }
  const warning = askedHint(r)
  if (warning && (r.zone === 'street2' || r.zone === 'platform')) return warning
  const boarding = r.zone === 'platform' && doorOpen(r)
  const exiting = r.zone === 'car' && t >= doors(r) - 60
  if (inStation(r) && t % stopInterval < stopOpens + 48) {
    const stop = serviceHint(r)
    if (stop) return stop
  }
  if (r.notice && r.noticeUntil > r.tick && !boarding && !exiting) return r.notice
  if (incline(r)) return stairHint(r)
  if (detour(r)) return lowerDetour(r) ? 'Ремонт · обойди снизу ↓' : 'Ремонт · обойди сверху ↑'
  if (r.zone === 'street1' && p.x < 42 && extension(r)) return 'Вдоль улицы к переходу →'
  if (warning) return warning
  const city = otherHint(r)
  if (city) return city
  if (firstTrain(r) && via(r, 'R06') && p.x >= 0 && t < doors(r) - 210 && t % stopInterval < 152)
    return 'Короткий выход на МЦК ← влево'
  const train = (r.zone === 'car' && (passageHint(r) || (!fork(r) && supportHint(r)))) || serviceHint(r)
  if (train) return train
  if (r.zone === 'car' && r.mode !== 'quick' && !isLesson(r) && byDoor(r) && !doorOpen(r) && t < doors(r))
    return 'У двери · до выхода ' + Math.ceil((doors(r) - t) / 60) + ' с'
  if (r.stall >= 600 && context(r) === 'Пропустите') return 'Веди героя к жёлтой метке'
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
        : distance(p, gate) <= 23
          ? 'Нажми «' + fare(r) + '»'
          : 'К турникету по центру'
    case 'escalator':
      return 'Держи вправо → · внизу лента'
    case 'platform':
      if (isLesson(r) && !r.asked)
        return distance(p, { x: 312, y: 111 }) < 35 ? 'Попроси пассажира отойти' : 'Веди Серёгу к жёлтой метке'
      if (!doorOpen(r))
        return (
          'До открытия дверей ' + Math.ceil((t < doors(r) ? doors(r) - t : opening(r) + 720 - t) / 60) + ' с'
        )
      return (
        (byDoor(r) ? 'Войти' : 'К двери № 2') +
        ' · ' +
        Math.ceil((opening(r) + boardingTicks(r) - t) / 60) +
        ' с'
      )
    case 'car':
      if (isLesson(r))
        return distance(p, localPoint(r, pole)) < 19 ? 'Нажми «Держаться»' : 'К поручню под жёлтой меткой'
      if (r.mode === 'quick')
        return byDoor(r)
          ? doorOpen(r)
            ? 'Сейчас! Нажми «Выйти»'
            : 'Приготовься выйти'
          : 'Протиснись к двери № 2'
      if (r.missed) return 'Проехали! Возвращаемся обратно'
      if (r.comfort && r.hold >= 30 && r.hold < 200 && t < doors(r) - 300)
        return r.comfort === 3 ? 'Уступи место или двинь стик ещё раз' : 'Отпусти стик и веди снова'
      if (doorOpen(r))
        return byDoor(r) ? 'Нажми «Выйти»' : 'Выход · ' + Math.ceil((doors(r) + 480 - t) / 60) + ' с'
      if (t >= doors(r) - (r.hero === 'varya' ? 120 : 180))
        return 'Двери откроются через ' + Math.ceil((doors(r) - t) / 60) + ' с'
      if (t >= 360 - (r.hero === 'kostya' ? 180 : 90) && t < 360) return 'Сейчас освободится место'
      if (byDoor(r)) return 'У двери · до выхода ' + Math.ceil((doors(r) - t) / 60) + ' с'
      if (r.comfort === 3) return 'Уступишь место? Бонус останется'
      if (ready(r)) return 'Зелёное сиденье свободно'
      const stop = lineStop(r)
      if (stop && !stop.final && t >= 270) return 'Дальше «' + stop.current + '» · ' + stop.remaining + ' с'
      return t < 270
        ? extension(r)
          ? 'Дверь № 2 в любом вагоне'
          : 'Поручень слева · выход у двери № 2'
        : 'Скоро «' + station(r.plan, r.index) + '» · дверь № 2'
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
