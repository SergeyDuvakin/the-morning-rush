import { via, bridge } from './forks'
import { bridgeSeconds, inputWindow, walkToMetroTicks, hasFlow, inspectionTicks } from './rules'
import { interaction, encounterStep, encounter } from './encounters'
import { shortRide, onBus, busAge, rideLength, extension, aroundWorks, outdoors } from './space'
import { weatherFor, asForecast, laneY } from './timetable'
import { type Run, distance, clamp, pole, localPoint } from './model'
const mark = (x: number, y = 117) => ({ x, y })
const stop = mark(306),
  validator = mark(172, 127),
  inspector = mark(125, 162),
  train = mark(340),
  security = mark(154, 133),
  lift = mark(302, 112),
  stairs = mark(302, 158)
const van = mark(160),
  secret = mark(244, 162),
  kiosk = mark(184, 115),
  end = mark(365, 134)
const weekend = { shop: mark(210, 160), park: mark(182), garden: mark(222) }
const near = (r: Run, p: { x: number; y: number }, radius = 23) => distance(r.player, p) <= radius
export const money = (r: Run) => r.initial.coins - r.spent.coins
export const weather = weatherFor
// Одна фаза для подсказки, входа и анимации. Смена транспорта происходит за краями экрана.
export function serviceMotion(
  elapsed: number,
  period: number,
  arrival: number,
  dwell: number,
  enter: number,
  leave: number
) {
  const t = elapsed % period
  const open = t >= arrival && t < arrival + dwell
  const wait = open ? 0 : (arrival + period - t) % period
  const shift =
    t < arrival
      ? -enter * (1 - t / arrival) ** 2
      : open
        ? 0
        : leave * ((t - arrival - dwell) / (period - arrival - dwell)) ** 2
  return { open, wait, shift }
}
export const busMotion = (r: Run) => serviceMotion(r.elapsed, 480, 195, 170, 345, 265)
export const railMotion = (r: Run) => serviceMotion(r.elapsed, 720, 300, 256, 475, 690)
export const busHere = (r: Run) => busMotion(r).open
const liftCycle = 600,
  descent = 390
const liftWait = (r: Run) => Math.max(0, descent - (r.elapsed % liftCycle))
export const liftHere = (r: Run) => !liftWait(r)
export function liftStatus(r: Run) {
  const wait = liftWait(r)
  return { open: !wait, wait, seconds: Math.ceil(wait / 60), floor: 1 + Math.ceil((13 * wait) / descent) }
}
export const trainHere = (r: Run) => railMotion(r).open
export const railTrip = (r: Run) => r.plan[r.index - 1] === 'mcd' || r.plan[r.index - 1] === 'mck'
export function cityGoal(r: Run) {
  const x = r.extra
  switch (r.zone) {
    case 'bus':
      return onBus(r) ? pole : stop
    case 'transfer':
      return r.player.x < 234 ? mark(240, laneY(r)) : end
    case 'mcd':
    case 'mck':
      return x.validated ? train : via(r, 'R07') ? inspector : validator
    case 'office':
      return !x.pass ? security : x.stairs || via(r, 'R05') ? stairs : lift
    case 'park':
    case 'garden':
    case 'shop':
      return x.taken ? end : weekend[r.zone]
  }
}
export function otherAction(r: Run) {
  const e = r.extra
  switch (r.zone) {
    case 'bus':
      if (onBus(r)) return r.comfort ? 'Держусь' : near(r, pole, 19) ? 'Держаться' : ''
      if (near(r, van) && money(r) >= 8) return e.taxi ? 'Да · 8 монет' : 'Такси · 8'
      if (near(r, stop)) return 'В автобус'
      break
    case 'mcd':
    case 'mck':
      if (e.inspection) return 'Проверка…'
      if (near(r, via(r, 'R07') ? inspector : validator) && !e.validated) return 'Приложить'
      if (near(r, train)) return e.validated ? 'Войти' : 'Рискнуть'
      break
    case 'car':
      if (railTrip(r) && near(r, localPoint(r, mark(265, 111))) && !e.charged) return 'Зарядить'
      return interaction(r)
    case 'transfer':
      if (!e.secret && near(r, secret)) return 'Находка'
      break
    case 'street2':
      if (r.route !== 'R01' && !e.coffee && near(r, kiosk) && money(r) >= 3) return 'Кофе · 3'
      break
    case 'office':
      if (!e.pass && near(r, security)) return 'Пропуск'
      if (e.pass && !e.stairs) {
        if (near(r, lift, 22)) return 'В лифт'
        if (near(r, stairs, 22)) return 'Лестница'
      }
      break
    case 'shop':
    case 'garden':
    case 'park':
      if (!e.taken && near(r, weekend[r.zone]))
        return r.zone === 'shop' ? 'В корзину' : r.zone === 'park' ? 'Снимок' : 'Рассада'
      break
  }
  return ''
}
export function otherHint(r: Run) {
  const e = r.extra
  switch (r.zone) {
    case 'bus':
      if (onBus(r)) {
        const t = busAge(r)
        return (
          (r.comfort ? 'Держишься' : 'К поручню') +
          (shortRide(r) ? ' · двор через ' : ' · метро через ') +
          Math.ceil((rideLength(r) - t) / 60) +
          ' с'
        )
      }
      return e.taxi
        ? 'Едем на такси за 8 монет?'
        : busHere(r)
          ? 'Автобус здесь · успей сесть'
          : 'Автобус через ' + Math.ceil(busMotion(r).wait / 60) + ' с · такси слева'
    case 'transfer':
      if (bridge(r)) return 'Мост −' + bridgeSeconds + ' с · обход ' + (laneY(r) > 130 ? 'снизу' : 'сверху')
      return (
        (r.plan[r.index + 1] === 'mck' ? 'На МЦК' : 'На другую линию') +
        ' · обойди ремонт ' +
        (laneY(r) > 130 ? 'снизу' : 'сверху') +
        ''
      )
    case 'mcd':
    case 'mck':
      return !e.validated
        ? 'Приложи билет или рискни штрафом'
        : trainHere(r)
          ? 'Поезд у платформы · вход справа'
          : 'Поезд через ' + Math.ceil(railMotion(r).wait / 60) + ' с'
    case 'office':
      if (!e.pass) return 'Покажи пропуск у стойки'
      if (e.stairs) return 'Этаж ' + e.floor + '/14 · силы ' + e.floorsEnergy + '% · вперёд →'
      return liftHere(r)
        ? 'Лифт открыт ↑ · лестница ↓'
        : 'Лифт через ' + liftStatus(r).seconds + ' с ↑ · лестница ↓'
    case 'street2':
      return near(r, kiosk) && otherAction(r) ? 'Кофе · 3 монеты, ускорение 6 с' : ''
    case 'car':
      if (e.escort) return encounter(r)?.request.hint ?? ''
      return railTrip(r) && !e.charged && r.elapsed < 290 ? 'Зарядка у окна с табличкой USB' : ''
    case 'shop':
    case 'garden':
    case 'park':
      return e.taken
        ? 'Направо, к выходу →'
        : r.zone === 'shop'
          ? 'Забери пакет с хлебом'
          : r.zone === 'park'
            ? 'Сделай фото с Настей'
            : 'Забери рассаду у дорожки'
  }
  return ''
}
function timedEntry(r: Run, pressed: boolean, motion: { open: boolean; wait: number }, inside: boolean) {
  if (!inside) r.buffer = 0
  if (inside && pressed && !motion.open && motion.wait <= inputWindow(r.planVersion))
    r.buffer = r.elapsed + motion.wait + 1
  return motion.open && (pressed || r.buffer > r.elapsed)
}
export function cityStep(r: Run, a: string, note: (text: string) => void, fine: (n: number) => void) {
  const e = r.extra,
    t = r.elapsed,
    p = r.player
  if (outdoors(r)) {
    if (extension(r)) aroundWorks(r, p)
    if (!e.flock && Math.hypot(p.x - 122, (p.y - 156) * 0.79) <= 46) e.flock = r.tick + 1
  }
  if (e.waiting > 0 && --e.waiting === 0) return true
  switch (r.zone) {
    case 'street1': {
      const event = r.schedule?.event
      if (event === 'pigeons' && !e.bird && near(r, mark(304, 142), 52)) {
        e.bird = r.tick + 1
        note('Голуби, берегись!')
      }
      if (event === 'roadwork' && p.x >= 300 && p.x <= 330 && p.y > 138) {
        if (p.x < 305) {
          p.x = 299
          p.vx = Math.min(0, p.vx)
        } else if (p.x > 325) {
          p.x = 331
          p.vx = Math.max(0, p.vx)
        } else {
          p.y = 138
          p.vy = Math.min(0, p.vy)
        }
        note('Обойди ремонт сверху')
      }
      if (
        r.route !== 'R01' &&
        r.dayId >= 3 &&
        ['Дождь', 'Гололёд'].includes(asForecast(r)) &&
        near(r, mark(285, 147), 14) &&
        !e.hint
      ) {
        e.hint = 1
        e.daze = r.tick + 66
        note(asForecast(r) === 'Гололёд' ? 'Осторожно, скользко!' : 'Угодил в лужу!')
      }
      break
    }
    case 'bus':
      if (onBus(r)) return busAge(r) >= rideLength(r)
      if (!near(r, van)) e.taxi = false
      if (a === 'Такси · 8') e.taxi = true
      if (a === 'Да · 8 монет' && money(r) >= 8) {
        r.spent.coins += 8
        return true
      }
      if (a === 'В автобус' && !busHere(r) && busMotion(r).wait > inputWindow(r.planVersion))
        note('Подожди автобус')
      if (timedEntry(r, a === 'В автобус', busMotion(r), near(r, stop))) {
        if (r.planVersion < 4) return true
        e.busStart = t + 1
        e.taxi = false
        r.focus = null
        r.buffer = 0
        r.noticeUntil = 0
        Object.assign(p, { x: 113, y: 133, vx: 0, vy: 0 })
        for (const a of r.people) {
          a.x = 66 + ((a.id * 73) % 323)
          a.y = 136 + (a.id % 3) * 15
          a.home = { x: a.x, y: a.y }
          a.lane = a.offset = a.told = a.yielding = 0
        }
        break
      }
      if (p.x >= 385 && p.y > 148) {
        if (!e.waiting) e.waiting = walkToMetroTicks(r.planVersion)
        note('Пешком · ещё ' + Math.ceil(e.waiting / 60) + ' с')
      }
      break
    case 'transfer':
      if (a === 'Находка') {
        e.secret = true
        note('Нашёл значок! +50')
      }
      if ((laneY(r) > 130 ? p.y < 143 : p.y > 126) && p.x >= 178 && p.x < 223) {
        if (p.x < 200) p.x = 177
        else p.x = 223
      }
      return p.x >= 352
    case 'mcd':
    case 'mck':
      if (a === 'Приложить' && hasFlow(r.planVersion) && via(r, 'R07') && !e.inspection)
        e.inspection = inspectionTicks
      if (e.inspection) {
        Object.assign(p, inspector, { vx: 0, vy: 0 })
        if (--e.inspection) break
        delete e.inspection
        r.focus = null
        e.validated = true
        note('Билет проверен · к поезду →')
      } else if (a === 'Приложить') {
        e.validated = true
        note('Билет подтверждён ✓')
      }
      if (
        (a === 'Рискнуть' || a === 'Войти') &&
        !trainHere(r) &&
        railMotion(r).wait > inputWindow(r.planVersion)
      )
        note('Поезд ещё не подошёл')
      if (timedEntry(r, a === 'Рискнуть' || a === 'Войти', railMotion(r), near(r, train))) {
        if (!e.validated) e.risk = true
        e.ride = true
        return true
      }
      break
    case 'car':
      encounterStep(r, a, note)
      if (railTrip(r)) {
        if (a === 'Зарядить') {
          e.charged = true
          note('Телефон заряжен ✓')
        }
        if (e.risk && !e.checked && t === 370) {
          e.checked = true
          if (r.seed % 3 !== 0) {
            fine(10)
            e.risk = false
            note('Контроль билетов · −10 с')
          } else note('Контроль прошёл мимо')
        }
      }
      break
    case 'street2':
      if (a === 'Кофе · 3' && money(r) >= 3) {
        e.coffee = true
        r.spent.coins += 3
        e.coffeeTime = r.tick + 360
        note('Кофе! Быстрее на 6 с')
      }
      break
    case 'office':
      if (a === 'Пропуск') {
        e.pass = true
        note(via(r, 'R05') ? 'Лестница внизу · 14 этажей' : 'Коллега придержит лифт')
      }
      if (!e.pass) p.x = Math.min(p.x, 173)
      if (timedEntry(r, a === 'В лифт', liftStatus(r), e.pass && !e.stairs && near(r, lift, 22))) return true
      if (a === 'Лестница') {
        e.stairs = true
        e.floor = 1
      }
      if (e.stairs) {
        p.x = 302
        p.y = 158
        if (p.vx > 0 && t % 36 === 0 && e.floorsEnergy >= 6) {
          e.floor = clamp(e.floor + 1, 0, 14)
          e.floorsEnergy -= 6
        } else if (p.vx <= 0 && t % 3 === 0) e.floorsEnergy = Math.min(100, e.floorsEnergy + 1)
        if (e.floor === 14) return true
      }
      break
    case 'shop':
    case 'garden':
    case 'park':
      if (a === 'Рассада' || a === 'В корзину' || a === 'Снимок') {
        e.taken = true
        note(r.zone === 'shop' ? 'Хлеб в пакете · к выходу →' : 'Готово! К выходу →')
      }
      return e.taken && p.x >= 350
  }
  return false
}
