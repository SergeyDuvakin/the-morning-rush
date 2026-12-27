import { asForecast, laneY } from '../sim/timetable'
import { frame, type Brush } from './art'
import { type Run } from '../sim/model'
import { riskZone } from '../sim/pressure'
import { hasFind, findSpot, busMotion, liftHere, railMotion } from '../sim/city'
const navy = '#1b243d',
  mint = '#71ffbd',
  gold = '#ffd25d',
  blush = '#ec5963'
export function roadside(b: Brush, r: Run, time: number) {
  const { rect, sign, draw } = b
  if (r.zone === 'bus') {
    const { open, shift } = busMotion(r)
    rect(0, 94, 448, 12, '#414157')
    rect(0, 106, 448, 2, '#ffde83')
    draw('tr', open ? 'bus_ext_open' : 'bus_ext', 199 + shift, 57)
    sign('№ 42  •  МЕТРО', 213, 39, 84)
    draw('tr', 'taxi', 118, 101)
    sign('ТАКСИ  •  8', 122, 85, 57, '#deb042', navy)
    sign('ПЕШКОМ →', 348, 115, 69)
    return
  }
  if (r.route === 'R01') return
  if (r.zone === 'street1') {
    draw('pr', asForecast(r) === 'Гололёд' ? 'ice' : 'puddle', 276, 145)
    if (r.route === 'R04' || r.route === 'R08') sign('АВТОБУС', 314, 52, 66, '#107758')
    const event = r.schedule?.event
    if (event === 'roadwork') {
      draw('pr', 'cone', 298, 143)
      draw('pr', 'pit_boards', 306, 148)
      draw('pr', 'cone', 323, 140)
    } else if (event === 'market') {
      rect(268, 85, 40, 20, navy)
      for (let i = 0; i < 5; i++) rect(268 + i * 8, 84, 8, 7, i % 2 ? gold : blush)
      draw('pr', 'seedbox_0', 274, 93)
      draw('pr', 'seedbox_1', 288, 93)
    } else if (event === 'pigeons') {
      const flight = r.extra.bird ? r.tick + 1 - r.extra.bird : 0
      for (let i = 0; i < 5; i++) {
        const a = Math.max(0, flight - i * 5)
        if (a > 108 || (!time && a)) continue
        const pose =
          a > 12
            ? 'fly_' + (Math.floor(a / 5) % 2)
            : a
              ? 'takeoff_' + Math.min(2, Math.floor(a / 4))
              : 'peck_' + (Math.floor(time / 23 + i) % 2)
        draw('pg', 'pigeon_' + pose, 277 + i * 12 + a * 1.6, 126 + (i % 2) * 10 - a * 1.45)
      }
    }
    if (hasFind(r)) {
      const { x, y } = findSpot
      rect(x - 8, y + 4, 17, 3, '#201e4280')
      rect(x - 6, y - 6, 13, 12, navy)
      rect(x - 5, y - 5, 11, 10, '#e89b35')
      rect(x - 4, y - 5, 9, 8, gold)
      rect(x - 1, y - 4, 2, 6, '#a04a23')
      if (time % 90 < 34) {
        rect(x + 5, y - 12, 1, 7, '#fff')
        rect(x + 2, y - 9, 7, 1, '#fff')
      }
    }
    if (r.route === 'R07') sign('МЦД', 314, 52, 66, '#a12750')
    if (asForecast(r) === 'Дождь')
      for (let i = 0; i < 60; i++)
        rect((i * 149 + Math.floor(time / 4)) % 448, (i * 31 + time * 2) % 207, 1, 6, '#bddff883')
  } else {
    const bike = riskZone(r)
    if (bike?.warning) sign('! ←', 312, bike.y - 22, 27, '#a82d43')
    else if (bike) draw('ch', 'scoot_ride_' + (Math.floor(time / 8) % 2), bike.x - 24, bike.y - 50, true)
    sign('КОФЕ  •  3', 150, 76, 68, '#105845')
    draw('pr', 'coffee_0', 181, 98)
    if (r.extra.coffee) sign('КУПЛЕНО', 152, 76, 64)
  }
}
// Промежуточный вагон МЦК составлен из окон, дверей и тележек той же «Ласточки».
function ringCar({ c }: Brush, origin: number) {
  const sprite = frame('tr', 'lastochka_ext')
  const x = Math.round(origin)
  c.drawImage(sprite.img, sprite.x, sprite.y, 89, sprite.h, x, 41, 89, sprite.h)
  c.drawImage(sprite.img, sprite.x + 31, sprite.y, 26, sprite.h, x + 89, 41, 26, sprite.h)
  c.save()
  c.translate(x + 178, 41)
  c.scale(-1, 1)
  c.drawImage(sprite.img, sprite.x, sprite.y, 63, sprite.h, 0, 0, 63, sprite.h)
  c.restore()
}
export function otherScene(b: Brush, r: Run, t: number) {
  const { draw, rect, sign } = b,
    z = r.zone,
    e = r.extra
  if (z === 'mck' || z === 'mcd') {
    const { open: here, shift: offset } = railMotion(r)
    const car = z === 'mck' ? 'lastochka_ext' : 'mcd_ext'
    rect(0, 39, 448, 64, '#3f526e')
    const front = (z === 'mck' ? 264 : 274) + offset
    draw('tr', car, front, 41)
    for (let i = 1; i <= 3; i++) {
      const x = front - i * 179
      if (z === 'mck') ringCar(b, x)
      else draw('tr', 'mcd2_ext', x, 41)
    }
    rect(0, 99, 448, 5, navy)
    rect(0, 106, 448, 2, gold)
    if (here) {
      rect(325, 55, 30, 44, navy)
      rect(328, 58, 24, 41, '#ffe7bc')
      rect(328, 96, 24, 3, gold)
    }
    sign(z === 'mck' ? 'МЦК   •   КОЛЬЦЕВАЯ' : 'МЦД   •   СОННАЯ', 148, 31, 151, '#982855')
    rect(148, 95, 5, 35, navy)
    rect(142, 93, 17, 18, '#222c49')
    rect(145, 96, 11, 6, e.validated ? mint : blush)
    sign(e.validated ? 'БИЛЕТ  ✓' : 'БИЛЕТ', 124, 77, 52)
    return
  }
  if (z === 'transfer') {
    sign(r.plan[r.index + 1] === 'mck' ? 'МЦК    →' : 'ЛИНИЯ  2    →', 273, 43, 113, '#155747')
    const dy = laneY(r) > 130 ? -33 : 0
    rect(184, 134 + dy, 35, 26, navy)
    for (let i = 0; i < 4; i++) {
      rect(186 + i * 8, 135 + dy, 6, 6, gold)
      rect(186 + i * 8, 148 + dy, 6, 6, blush)
    }
    sign('РЕМОНТ', 175, 125 + dy, 56)
    for (const x of [165, 229]) draw('pr', 'cone', x, 153 + dy)
    if (!e.secret) draw('pr', 'badge', 240, 158)
    return
  }
  if (z === 'office') {
    rect(0, 0, 448, 94, '#24445e')
    for (let x = 0; x < 448; x += 47) {
      rect(x, 16, 43, 69, '#6491a6')
      rect(x + 3, 23, 2, 50, '#ffffff3c')
      rect(x + 1, 60 + (x % 11), 40, 25, '#35566c')
    }
    rect(268, 37, 67, 62, navy)
    rect(271, 52, 61, 44, liftHere(r) ? '#f6c68b' : '#9fafc2')
    if (!liftHere(r)) rect(301, 52, 2, 44, navy)
    sign(liftHere(r) ? 'ЛИФТ  ↑' : 'ЛИФТ', 274, 38, 53, navy, liftHere(r) ? mint : gold)
    for (let j = 0; j < 7; j++) rect(350 + j * 8, 162 - j * 6, 56 - j * 8, 6, j % 2 ? '#435067' : '#727f92')
    sign(e.stairs ? 'ЭТАЖ  ' + e.floor : 'ЛЕСТНИЦА', 337, 104, 75)
    draw('ch', 'guard_idle_0', 115, 75)
    rect(94, 103, 49, 26, '#875748')
    rect(91, 100, 55, 5, '#40293b')
    sign(e.pass ? 'ПРОХОДИТЕ' : 'ПРОПУСК', 91, 111, 58, navy, e.pass ? mint : gold)
    return
  }
  if (z === 'shop') {
    for (let i = 0; i < 10; i++) {
      rect(45 * i, 54, 43, 43, navy)
      for (let j = 0; j < 5; j++) {
        draw('pr', 'coffee_0', 45 * i + 8 * j, 61)
        draw('pr', 'bread', 45 * i + 8 * j, 79)
      }
    }
    sign('ХЛЕБ   И   СОЛЬ', 165, 40, 114, '#a22f4b')
    draw('pr', 'stroller_0', 203, 148)
    draw('pr', 'bread', 199, 141)
  } else if (z === 'park' || z === 'garden') {
    rect(0, 0, 448, 103, '#92c4d2')
    rect(0, 80, 448, 127, '#5e996d')
    rect(0, 114, 448, 55, '#c7aa7b')
    for (let i = 0; i < 9; i++) {
      const y = 25 + ((i * 11) % 24),
        x = i * 54
      rect(x + 15, y + 25, 7, 37, '#704136')
      rect(x, y + 6, 37, 34, '#22584b')
      rect(x + 6, y, 27, 24, '#478c52')
      rect(x + 10, y, 12, 10, '#8dc666')
    }
    if (z === 'park') {
      draw('ch', 'nastya_idle_' + (Math.floor(t / 24) % 3), 151, 75)
      sign('ПАРК   МАЯ', 177, 59, 86)
    } else {
      draw('pr', 'seedlings_0', 220, 105)
      sign('ДАЧА   •   42 КМ', 174, 57, 102)
    }
  }
}
