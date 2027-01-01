import { bridge, choose, via, firstTrain } from './forks'
import {
  inputWindow,
  scooterPenalty,
  scandalPenalty,
  bridgeSeconds,
  passageBonus,
  hasFlow,
  supportBonus
} from './rules'
import { giveWay, steady } from './passage'
import { readCommand } from './reading'
import { riseRate, rightLane, stairStride } from './steps'
import { follow, incline, onBus, inStation, busAge, rideLength } from './space'
import { brace } from './approach'
import { keepClear } from './traffic'
import { nextBeat, stopInterval, stopOpens } from './timetable'
import {
  type Input,
  localPoint,
  type Run,
  byDoor,
  distance,
  doorOpen,
  opening,
  boardingTicks,
  doors,
  clamp,
  desk,
  pole,
  seat,
  corner
} from './model'
import { ask, crowd, push } from './crowd'
import { goal, green, context, fare, needsDesk } from './goals'
import { hazard } from './pressure'
import { cityStep } from './city'
import { arrive } from './plan'
export type Cue =
  'step' | 'go' | 'alarm' | 'door' | 'ticket' | 'farewell' | 'please' | 'push' | 'hold' | 'win' | 'lose'
export type Event = { attempt: number; tick: number; sequence: number; cue: Cue }
function note(r: Run, text: string, n = 90) {
  r.notice = text
  r.noticeUntil = r.tick + n
}
function penalty(r: Run, seconds: number) {
  const ticks = clamp(60 * seconds, 0, 2700 - r.penalties)
  r.penalties += ticks
  r.left = Math.max(0, r.left - ticks)
}
function pay(r: Run) {
  switch (fare(r)) {
    case 'Жетон':
      if (r.initial.tokens > 0) r.spent.tokens++
      break
    case 'Проездной':
      r.spent.rides++
      break
    case 'Купить · 5':
      r.spent.coins += 5
      break
    case 'В долг −15 с':
      r.spent.debt++
      penalty(r, 15)
      break
  }
  r.paid = true
  r.granted = r.elapsed + (r.hero === 'rustam' ? 47 : 11)
  note(r, 'Проход оплачен ✓', 54)
}
function advance(r: Run) {
  r.tally.score += 40
  if (r.index + 1 >= r.plan.length) {
    r.status = r.mode === 'tutorial' ? 'learned' : 'office'
    return
  }
  if (firstTrain(r) && via(r, 'R06')) r.extra.shortExit = r.player.x < 0
  if (hasFlow(r.planVersion) && r.zone === 'bus' && !onBus(r)) r.extra.fork = 0
  if (bridge(r)) {
    r.left = Math.max(0, r.left - bridgeSeconds * 60)
    if (!r.left) {
      r.status = 'late'
      return
    }
    arrive(r, r.plan.indexOf('mck'))
    note(r, 'По мосту к МЦК · −' + bridgeSeconds + ' с', 96)
    return
  }
  arrive(r, r.index + 1)
}
export function step(r: Run, input: Input): Event[] {
  const events: Event[] = []
  function emit(cue: Cue) {
    events.push({ cue, attempt: r.attempt, tick: r.tick, sequence: events.length })
  }
  if (r.status !== 'active') return events
  if (!r.started && r.mode === 'tutorial' && !input.action && !input.push && !input.x && !input.y) return events
  r.started = true
  if (r.mode === 'quick' && r.elapsed >= 840) {
    r.status = 'missed'
    emit('lose')
    return events
  }
  const p = r.player,
    zone = r.zone,
    t = r.elapsed
  if (r.extra.speaker && r.extra.speaker.until <= r.tick) r.extra.speaker = null
  const target = goal(r)
  if ((input.action === 'forkA' || input.action === 'forkB') && choose(r, input.action)) emit('ticket')
  const before = context(r)
  const reading = input.action !== before && readCommand(r, before)
  const atDoorBefore = byDoor(r)
  const fromX = p.x,
    fromY = p.y
  crowd(r, input)
  const belt = zone === 'escalator' && !incline(r) && p.y >= 130 ? 17 / 60 : 0
  const slope = incline(r)
  const stride = slope
    ? Math.hypot(
        (p.x - fromX) * 1.25,
        Math.max(0, (p.y - fromY) * slope - (rightLane(p.x) ? riseRate(r) : 0)) * stairStride(r, p.x)
      )
    : Math.hypot(p.x - fromX - belt, p.y - fromY)
  if (
    stride > 0.06 &&
    !r.comfort &&
    (Math.abs(p.vx) + Math.abs(p.vy) > 3 || Math.hypot(input.x, input.y) > 0.15)
  ) {
    r.extra.stride = (r.extra.stride + stride) % 20
    r.extra.walking = 6
  } else if (r.extra.walking) r.extra.walking--
  if (hazard(r)) {
    const loss = scooterPenalty(r.planVersion)
    note(r, 'Чуть не сбил! −' + loss + ' с')
    penalty(r, loss)
    emit('alarm')
  }
  if (input.push && push(r)) {
    emit('push')
    if (r.anger >= 100) {
      r.anger = 0
      r.immune = 120
      r.tally.scandals++
      const loss = scandalPenalty(r.planVersion, r.tally.scandals)
      penalty(r, loss)
      note(r, 'Скандал! −' + loss + ' с')
      emit('alarm')
    }
  }
  const action = input.action === before ? before : ''
  if (action === 'Пропустите') {
    if (ask(r)) {
      note(r, 'Проходите!', 48)
      emit('please')
    } else note(r, r.askCool ? 'Подожди немного' : 'Подойди поближе', 42)
  }
  let next = cityStep(
    r,
    action,
    (text) => note(r, text, 72),
    (n) => penalty(r, n)
  )
  if (
    action &&
    [
      'Зарядить',
      'Кофе · 3',
      'Пропуск',
      'Приложить',
      'Показать билет',
      'Находка',
      'Лестница',
      'В корзину',
      'Снимок',
      'Рассада'
    ].includes(action)
  )
    emit('ticket')
  if (zone === 'street1') {
    if (r.crossed && !green(r) && p.x < 264 && p.x > 174) p.x = 264
    if (!r.crossed && p.x > 174) {
      if (!green(r) || p.y < 117 || p.y > 154) {
        if (p.vx > 0 && t >= r.granted) {
          if (!green(r)) {
            penalty(r, 3)
            note(r, 'Красный! −3 с')
            emit('alarm')
          } else note(r, 'Иди по полосам перехода')
          r.granted = green(r) ? t + 120 : t + 360
        }
        p.x = 174
        p.vx = 0
      } else r.crossed = true
    }
    if (r.crossed && p.x <= 174) r.crossed = false
    if (r.crossed && p.x >= 174 && p.x <= 262) p.y = clamp(p.y, 117, 154)
    keepClear(r)
    next = p.x >= 355 && p.y <= 143
  }
  if (zone === 'gate') {
    if (needsDesk(r)) {
      if (!r.extra.issuing && (action === 'Купить · 5' || action === 'Взять жетон')) {
        r.extra.issuing = t + 108
        emit('ticket')
      }
      if (r.extra.issuing) {
        Object.assign(p, desk, { vx: 0, vy: 0 })
        if (t + 1 >= r.extra.issuing) {
          if (!r.initial.tokens) r.spent.coins += 5
          r.extra.issued = true
          r.extra.issuing = 0
          r.focus = null
          note(r, 'Жетон на руках · к турникету →', 76)
          emit('ticket')
        }
      }
    } else if (!r.paid && action && action === fare(r)) {
      pay(r)
      emit('ticket')
    }
    if (!r.paid || r.elapsed < r.granted) {
      if (p.x >= 248) {
        p.x = 248
        p.vx = Math.min(0, p.vx)
      }
    } else if (p.x >= 248 && p.x < 276) p.y = clamp(p.y, 115, 151)
    next = p.x >= 355 && r.paid
  }
  if (zone === 'escalator' || zone === 'exit')
    next = incline(r) > 0 ? p.y >= 172 : incline(r) < 0 ? p.y <= 101 : p.x >= 355
  if (zone === 'platform' || zone === 'car') {
    if (t === opening(r) || t === opening(r) - 60) emit('door')
    r.selectedDoor = byDoor(r)
    if (r.selectedDoor || (atDoorBefore && (action === 'Войти' || action === 'Выйти'))) {
      r.nearDoor = true
      if (action === 'Войти' || action === 'Выйти') {
        const nextOpening =
          zone === 'platform' && t >= opening(r) + boardingTicks(r) ? opening(r) + 720 : opening(r)
        if (t >= nextOpening - inputWindow(r.planVersion)) r.buffer = nextOpening + 1
        else note(r, 'Дождись открытия', 42)
      }
      if (doorOpen(r) && (r.buffer > t || action === 'Войти' || action === 'Выйти') && !r.asleep) {
        if (r.mode === 'quick') r.status = 'escaped'
        else next = true
      }
    } else r.buffer = 0
  }
  if (onBus(r)) {
    if (r.extra.busStart === t + 1) emit('go')
    if (action === 'Держаться' && !r.comfort) {
      r.comfort = 1
      Object.assign(p, pole, { vx: 0, vy: 0, dir: 1 })
      brace(r, input)
    }
    if (r.comfort && ++r.hold === 30) {
      emit('hold')
      r.tally.gripped = true
      r.tally.bestComfort = Math.max(1, r.tally.bestComfort)
    }
    if (busAge(r) === rideLength(r) - 180) emit('alarm')
    if (busAge(r) === rideLength(r) - 60) emit('door')
  }
  if (zone === 'car' && r.mode !== 'quick') {
    if (action === 'Проснуться') {
      r.asleep = false
      p.y = 135
      r.focus = null
      r.comfort = 0
      note(r, 'Чуть не проспал!', 45)
    }
    if (action === 'Держаться' || action === 'В угол' || action === 'Сесть') {
      const rank = action === 'Сесть' ? 3 : action === 'В угол' ? 2 : 1
      if (rank !== r.comfort) {
        r.hold = 0
        r.comfort = rank
        if (rank === 3) r.extra.offer = { origin: p.x < 0 ? -448 : 0, since: r.tick, accepted: null }
        Object.assign(p, localPoint(r, rank === 3 ? seat : rank === 2 ? corner : pole))
        p.dir = 1
        brace(r, input)
        p.vx = p.vy = 0
      }
    }
    if (steady(r)) {
      r.tally.score += supportBonus
      if (r.noticeUntil <= r.tick) note(r, 'Удержался · +' + supportBonus, 64)
    }
    if (r.comfort && ++r.hold === 30) {
      r.tally.bestComfort = Math.max(r.tally.bestComfort, r.comfort)
      if (r.comfort === 1) r.tally.gripped = true
      emit('hold')
      note(r, r.comfort === 3 ? 'Можно уступить · бонус останется' : 'Есть опора!', 52)
      if (r.mode === 'tutorial') next = true
    }
    if (action === 'Уступить' && !r.seatGiven) {
      r.seatGiven = true
      if (r.extra.offer) r.extra.offer.accepted = r.tick
      p.y = 135
      r.focus = null
      r.comfort = 0
      r.hold = 0
      r.tally.courtesy++
      emit('farewell')
      note(r, 'Уступил место · +20', 48)
    }
    if (r.comfort !== 3 && !r.seatGiven) r.extra.offer = null
    if (t % stopInterval === stopOpens - 60 && t < doors(r)) emit('alarm')
    if (giveWay(r, input) && r.noticeUntil <= r.tick) note(r, 'Дал пассажирам выйти · +' + passageBonus, 78)
    if (nextBeat(r) && t < doors(r) && !r.comfort && r.hero !== 'gena') {
      if (!r.selectedDoor) r.focus = null
      r.nerves = Math.max(0, r.nerves - 8)
    }
    if (r.mode !== 'tutorial') {
      if (t === doors(r) + 240 && r.comfort === 3) r.asleep = true
      if (t >= doors(r) + 480 && !next) {
        r.missed = true
        if (t >= doors(r) + 1080) {
          if (r.asleep) r.status = 'depot'
          else next = true
        }
      }
    }
  }
  if (zone === 'street2' && (action === 'В офис' || action === 'Войти в БЦ')) next = true
  if (inStation(r) && nextBeat(r)) emit('door')
  if (!r.left && r.mode !== 'weekend') r.status = 'late'
  if (next && r.status === 'active') {
    advance(r)
    emit('go')
  }
  if (r.status === 'active' && r.mode !== 'tutorial' && r.mode !== 'weekend' && !reading && !--r.left)
    r.status = r.mode === 'quick' ? 'missed' : 'late'
  if (r.status !== 'active') emit(['office', 'escaped', 'learned'].includes(r.status) ? 'win' : 'lose')
  if (r.mode === 'weekend' && r.left > 0) r.left--
  if (r.mode === 'ranked' && r.noticeUntil <= r.tick && !['car', 'platform', 'street1'].includes(zone)) {
    const rest = r.left / r.total
    if (rest <= 0.05 && r.extra.boss < 2) {
      r.extra.boss = 2
      note(r, r.hero === 'serega' ? 'Шеф · Серёжа…' : 'Шеф · Мы начинаем')
    } else if (rest <= 0.45 && !r.extra.boss) {
      r.extra.boss = 1
      note(r, 'Шеф · Ты уже близко?')
    }
  }
  r.tick++
  if (zone === r.zone) {
    follow(r)
    r.elapsed++
    const marker = goal(r)
    if (Math.abs(target.x - marker.x) > 15 || Math.abs(target.y - marker.y) > 15) {
      r.stall = 0
      r.nearest = 999
    }
    const d = distance(marker, p)
    if (d <= 18 || r.comfort || ((zone === 'platform' || zone === 'car') && r.selectedDoor)) r.stall = 0
    else if (d < r.nearest - 2) {
      r.stall = 0
      r.nearest = d
    } else if (d > 18 && !(zone === 'street1' && !green(r) && p.x >= 154)) r.stall++
    if (r.tick % 27 === 0 && r.extra.walking && !r.comfort) emit('step')
  }
  return events
}
