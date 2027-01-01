import { bridge, via } from '../sim/forks'
import { bridgeSeconds } from '../sim/rules'
import { camera } from '../sim/space'
import { panels } from './panels'
import { railEntry } from '../sim/rail-entry'
import { park } from './depth'
import { stationBackdrop } from './platform'
import { streetY } from './street'
import { frost } from './season'
import { asForecast, laneY, season } from '../sim/timetable'
import { frame, type Brush } from './art'
import { type Run } from '../sim/model'
import { riskZone } from '../sim/pressure'
import { busMotion, liftStatus, railMotion } from '../sim/city'
const navy = '#1b243d',
  mint = '#71ffbd',
  gold = '#ffd25d',
  blush = '#ec5963'
export function roadside(b: Brush, r: Run, time: number) {
  const { rect, sign, draw } = b
  if (r.zone === 'bus') {
    const { open, shift } = busMotion(r)
    rect(0, 89, 448, 17, '#414157')
    for (let i = 0; i < 448; i += 29) rect(i, 97, 16, 1, '#e1c896')
    rect(0, 106, 448, 2, '#ffde83')
    // Такси в отдельном ближнем кармане. Подъезжающий автобус проходит за ним.
    rect(100, 96, 99, 15, '#34334b')
    rect(99, 109, 102, 3, '#ffd289')
    rect(106, 107, 81, 1, '#ffcd56')
    draw('tr', open ? 'bus_ext_open' : 'bus_ext', 199 + shift, 48)
    sign('№ 42  •  МЕТРО', 213, 39, 84)
    sign(open ? 'ВХОД' : 'ЖДИ', 299, 39, 40, navy, open ? mint : gold)
    if (open) {
      rect(295, 95, 24, 11, navy)
      for (let j = 0; j < 3; j++) rect(295, 96 + j * 3, 24, 2, '#a8b8b2')
      rect(295, 105, 24, 2, mint)
    }
    draw('tr', 'taxi', 117, 81, false, 1.08)
    sign('ТАКСИ  •  8', 122, 48, 57, '#deb042', navy)
    sign('ПЕШКОМ →', 352, 48, 69)
    return
  }
  if (r.route === 'R01') return
  if (r.zone === 'street1') {
    if (['Дождь', 'Гололёд'].includes(asForecast(r)))
      draw('pr', asForecast(r) === 'Гололёд' ? 'ice' : 'puddle', 276, 132)
    const event = r.schedule?.event
    if (event === 'roadwork') {
      draw('pr', 'cone', 298, 132)
      draw('pr', 'pit_boards', 306, 138)
      draw('pr', 'cone', 323, 130)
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
  } else {
    const bike = riskZone(r)
    if (bike?.warning) {
      sign('! ←', camera(r) + 384, streetY(bike.y) - 20, 29, '#a82d43')
      for (let i = 0; i < 5; i++) rect(camera(r) + 368 - 18 * i, streetY(bike.y), 9, 2, '#ee5b4b')
    }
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
    const s = season(r.dayId)
    stationBackdrop(b, s, z, asForecast(r) === 'Дождь')
    if (s === 'Зима') {
      rect(0, 108, 448, 99, '#c7e2ff40')
      rect(0, 104, 448, 2, frost)
      for (let x = 0; x < 448; x += 13) rect(x, 108, 8 + (x % 5), 2 + (x % 4), frost)
    }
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
      b.c.save()
      b.c.translate(0, -1)
      panels(b, 340, 1, mint, '#d7e1ed')
      b.c.restore()
    }
    if (e.validated) sign(here ? 'ВХОД' : 'ПОЕЗД', 315, 33, 50, navy, here ? mint : gold)
    sign(z === 'mck' ? 'МЦК   •   КОЛЬЦЕВАЯ' : 'МЦД   •   СОННАЯ', 148, 31, 151, '#982855')
    const entry = railEntry(r)
    if (entry.staffed) {
      const { x, y } = entry.point
      const desk = x - 42
      const light = e.validated ? mint : gold
      rect(desk - 15, y, 43, 4, '#19152e66')
      draw('ch', 'ctrlM_idle_0', desk - 16, y - 51)
      rect(desk - 14, y - 14, 38, 16, navy)
      rect(desk - 12, y - 11, 34, 11, '#425877')
      rect(desk - 14, y - 14, 38, 2, '#9fb5cf')
      rect(desk + 8, y - 22, 10, 9, navy)
      rect(desk + 10, y - 20, 6, 3, light)
      if (e.inspection) {
        rect(desk + 17, y - 18, 8, 5, '#fff4d7')
        rect(desk + 18, y - 17, 6, 1, '#ac4451')
      }
      sign(e.validated ? 'БИЛЕТ ✓' : 'КОНТРОЛЬ', desk - 22, y - 11, 52, navy, light)
      if (e.inspection) {
        rect(desk - 22, y + 3, 52, 3, navy)
        rect(desk - 21, y + 4, 50 * (1 - e.inspection / entry.duration), 1, mint)
      }
      return
    }
    rect(148, 95, 5, 35, navy)
    rect(142, 93, 17, 18, '#222c49')
    rect(145, 96, 11, 6, e.validated ? mint : blush)
    sign(e.validated ? 'БИЛЕТ  ✓' : 'БИЛЕТ', 124, 77, 52)
    return
  }
  if (z === 'transfer') {
    const hall = bridge(r) ? 'bridge' : r.route === 'R03' ? (via(r, 'R03') ? 'market' : 'arcade') : null
    if (hall) stationBackdrop(b, season(r.dayId), hall, hall === 'bridge' && asForecast(r) === 'Дождь')
    const label =
      hall === 'bridge'
        ? 'МОСТ · −' + bridgeSeconds + ' С →'
        : hall === 'market'
          ? 'РЫНОК →'
          : hall === 'arcade'
            ? 'АРКА →'
            : r.plan[r.index + 1] === 'mck'
              ? 'МЦК    →'
              : 'ЛИНИЯ  2    →'
    sign(label, 273, 43, 113, '#155747')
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
      for (let j = 0; j < 4; j++) {
        const y = 51 + ((x * 3 + j * 17) % 22)
        rect(x + 1 + 10 * j, y, 11, 85 - y, '#35566c')
        for (let k = 0; k < 3; k++) rect(x + 4 + 10 * j, y + 4 + k * 6, 4, 2, '#fce5a278')
      }
      for (let i = 0; i < 39; i++) rect(x + 40 - i, 40 + i, 4, 1, '#c3eeff31')
      rect(x, 79, 43, 2, '#aad4e3')
      rect(x, 82, 43, 3, '#192436')
    }
    for (let j = 0; j < 7; j++) for (let i = 0; i < 29; i++) rect(j * 66 - i, 94 + i * 2, 43, 2, '#aee7e718')
    rect(268, 37, 67, 62, navy)
    const lift = liftStatus(r)
    rect(271, 52, 61, 44, lift.open ? '#f6c68b' : '#9fafc2')
    if (!lift.open) {
      rect(301, 52, 2, 44, navy)
      rect(273, 52, 2, 43, '#daeaf5')
      rect(304, 52, 2, 43, '#daeaf5')
      rect(329, 52, 3, 44, '#526079')
      for (let i = 0; i < 14; i++) rect(335, 92 - i * 3, 4, 2, i === lift.floor - 1 ? gold : navy)
    }
    sign(lift.open ? 'ЛИФТ ↑' : 'ЛИФТ ' + lift.floor + '↓', 269, 38, 64, navy, lift.open ? mint : gold)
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
    if (!e.taken) shoppingBag(b, 210, 159)
  } else if (z === 'park' || z === 'garden') {
    park(b, z === 'garden', season(r.dayId))
    if (z === 'park') {
      draw('ch', 'nastya_idle_' + (Math.floor(t / 24) % 3), 151, 75)
      sign('ПАРК   МАЯ', 177, 59, 86)
    } else {
      if (!e.taken) draw('pr', 'seedlings_0', 216, 99, false, 2)
      sign('ДАЧА   •   42 КМ', 174, 57, 102)
    }
  }
}
export function shoppingBag({ draw, rect }: Brush, x: number, y: number, carried = false) {
  if (carried) {
    rect(x - 4, y - 12, 7, 5, navy)
    rect(x - 3, y - 11, 5, 3, '#ffdda0')
    draw('pr', 'bread', x, y - 12)
    rect(x - 6, y - 9, 12, 10, navy)
    rect(x - 5, y - 8, 10, 8, '#ba5b3e')
    rect(x - 4, y - 8, 8, 7, '#e99e54')
    rect(x - 5, y - 8, 10, 1, '#ffe2a8')
    rect(x - 2, y - 6, 4, 4, '#fff2bb')
    return
  }
  rect(x - 8, y - 15, 16, 15, navy)
  rect(x - 7, y - 14, 14, 12, '#ba5b3e')
  rect(x - 6, y - 13, 10, 11, '#e99e54')
  rect(x - 5, y - 20, 8, 6, navy)
  rect(x - 3, y - 18, 4, 4, '#ffdea2')
  draw('pr', 'bread', x - 3, y - 18, false, 1.3)
  rect(x - 7, y - 14, 14, 2, '#ffe2a8')
  rect(x - 3, y - 10, 5, 5, '#fff2bb')
}
