import { type Run, distance, clamp } from './model'
import { station } from '../content/catalog'
const mark = (x: number, y = 117) => ({ x, y })
const stop = mark(306),
  validator = mark(172, 127),
  train = mark(340),
  security = mark(154, 133),
  lift = mark(302, 112),
  stairs = mark(302, 158)
const van = mark(160),
  secret = mark(202, 164),
  kiosk = mark(184, 115),
  end = mark(365, 134)
const weekend = { shop: mark(210, 160), park: mark(182), garden: mark(222) }
const near = (r: Run, p: { x: number; y: number }, radius = 23) => distance(r.player, p) <= radius
export const money = (r: Run) => r.initial.coins - r.spent.coins
export function weather(day: number) {
  return day < 3 ? 'Ясно' : day % 5 === 4 ? 'Дождь' : day % 7 === 0 ? 'Гололёд' : 'Ясно'
}
export const busHere = (r: Run) => r.elapsed % 480 >= 234
export const liftHere = (r: Run) => r.elapsed % 600 >= 390
export const trainHere = (r: Run) => r.elapsed % 720 >= 300
export const railTrip = (r: Run) => r.plan[r.index - 1] === 'mcd' || r.plan[r.index - 1] === 'mck'
export function cityGoal(r: Run) {
  const x = r.extra
  switch (r.zone) {
    case 'bus':
      return stop
    case 'transfer':
      return r.player.x < 234 ? mark(240, 110) : end
    case 'mcd':
    case 'mck':
      return x.validated ? train : validator
    case 'office':
      return !x.pass ? security : x.stairs ? stairs : lift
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
      if (near(r, van) && money(r) >= 8) return e.taxi ? 'Да · 8 монет' : 'Такси · 8'
      if (near(r, stop)) return 'В автобус'
      break
    case 'mcd':
    case 'mck':
      if (near(r, validator) && !e.validated) return 'Приложить'
      if (near(r, train)) return e.validated ? 'Войти' : 'Рискнуть'
      break
    case 'car':
      if (railTrip(r) && near(r, mark(265, 111)) && !e.charged) return 'Зарядить'
      break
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
  const e = r.extra,
    t = r.elapsed
  switch (r.zone) {
    case 'bus':
      return e.taxi
        ? 'Едем на такси за 8 монет?'
        : busHere(r)
          ? 'Автобус здесь · успей сесть'
          : 'Автобус через ' + Math.ceil((234 - (t % 480)) / 60) + ' с · такси слева'
    case 'transfer':
      return (r.plan[r.index + 1] === 'mck' ? 'На МЦК' : 'На другую линию') + ' · обойди ремонт сверху'
    case 'mcd':
    case 'mck':
      return !e.validated
        ? 'Приложи билет или рискни штрафом'
        : trainHere(r)
          ? 'Поезд у платформы · вход справа'
          : 'Поезд через ' + Math.ceil((300 - (t % 720)) / 60) + ' с'
    case 'office':
      if (!e.pass) return 'Покажи пропуск у стойки'
      if (e.stairs) return 'Этаж ' + e.floor + ' из 14 · удерживай стик →'
      return liftHere(r)
        ? 'Заходи в лифт сверху'
        : 'Лифт через ' + Math.ceil((390 - (t % 600)) / 60) + ' с · внизу лестница'
    case 'street2':
      return near(r, kiosk) && otherAction(r) ? 'Кофе · 3 монеты, ускорение 6 с' : ''
    case 'car':
      return railTrip(r) && !e.charged && r.elapsed < 290
        ? 'Зарядка у окна · к станции «' + station(r.plan, r.index) + '»'
        : ''
    case 'shop':
    case 'garden':
    case 'park':
      return e.taken
        ? 'Направо, к выходу →'
        : r.zone === 'shop'
          ? 'Возьми продукты у тележки'
          : r.zone === 'park'
            ? 'Сделай фото с Настей'
            : 'Подбери рассаду на платформе'
  }
  return ''
}
export function cityStep(r: Run, a: string, note: (text: string) => void, fine: (n: number) => void) {
  const e = r.extra,
    t = r.elapsed,
    p = r.player
  if (e.waiting > 0 && --e.waiting === 0) return true
  switch (r.zone) {
    case 'street1':
      if (r.route !== 'R01' && near(r, mark(285, 147), 14) && !e.hint) {
        e.hint = 1
        e.daze = r.tick + 66
        note(weather(r.dayId) === 'Гололёд' ? 'Осторожно, скользко!' : 'Угодил в лужу!')
      }
      break
    case 'bus':
      if (!near(r, van)) e.taxi = false
      if (a === 'Такси · 8') e.taxi = true
      if (a === 'Да · 8 монет' && money(r) >= 8) {
        r.spent.coins += 8
        return true
      }
      if (a === 'В автобус' && busHere(r)) return true
      if (p.x >= 385 && p.y > 148) {
        if (!e.waiting) e.waiting = 360
        note('Пешком · ещё ' + Math.ceil(e.waiting / 60) + ' с')
      }
      break
    case 'transfer':
      if (a === 'Находка') {
        e.secret = true
        note('Нашёл значок! +50')
      }
      if (p.y > 126 && p.x >= 178 && p.x < 223) {
        if (p.x < 200) p.x = 177
        else p.x = 223
      }
      return p.x >= 352
    case 'mcd':
    case 'mck':
      if (a === 'Приложить') {
        e.validated = true
        note('Билет подтверждён ✓')
      }
      if (a === 'Рискнуть' || a === 'Войти') {
        if (!trainHere(r)) {
          note('Поезд ещё не подошёл')
          break
        }
        if (!e.validated) e.risk = true
        e.ride = true
        return true
      }
      break
    case 'car':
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
        note('Коллега придержит лифт')
      }
      if (!e.pass) p.x = Math.min(p.x, 173)
      if (a === 'В лифт' && liftHere(r)) return true
      if (a === 'Лестница') {
        e.stairs = true
        e.floor = 1
      }
      if (e.stairs) {
        p.x = 302
        p.y = 158
        if (p.vx > 0 && t % 36 === 0) e.floor = clamp(e.floor + 1, 0, 14)
        if (e.floor === 14) return true
      }
      break
    case 'shop':
    case 'garden':
    case 'park':
      if (a === 'Рассада' || a === 'В корзину' || a === 'Снимок') {
        e.taken = true
        note('Готово! К выходу →')
      }
      return e.taken && p.x >= 350
  }
  return false
}
