import { needsDesk } from '../sim/goals'
import { tracks } from './depth'
import { seating } from './bench'
import { outside } from './street'
import { lineStop } from '../sim/timetable'
import { railTrip, serviceMotion } from '../sim/city'
import { station } from '../content/catalog'
import { otherScene, roadside } from './city'
import type { Brush } from './art'
import { type Run, doorOpen, opening, boardingTicks, doors } from '../sim/model'
const night = '#14172c',
  gold = '#ffcc4a',
  lamp = '#fff6ce'
function tiles({ rect }: Brush, wall = true) {
  rect(0, 0, 448, 207, '#675e73')
  for (let row = 0; row < 8; row++) {
    const y = 95 + 10 * row + Math.floor(row * row * 0.83),
      h = 11 + Math.ceil(row * 1.66)
    rect(0, y, 448, 1, '#494353')
    rect(0, y + 1, 448, 1, '#897f96')
    for (let i = -9; i <= 9; i++) {
      const dx = i + (row % 2) * 0.5
      for (let k = 1; k < h; k += 2) rect(224 + dx * (28 + (y + k - 95) * 0.27), y + k, 1, 2, '#554c67')
    }
  }
  rect(0, 95, 448, 9, '#17132b48')
  for (let i = 0; i < 6; i++) rect(0, 177 + 5 * i, 448, 5, '#1c173322')
  if (!wall) return
  rect(0, 0, 448, 97, '#ae978f')
  for (let row = 0; row < 10; row++)
    for (let x = -10 * (row % 2); x < 448; x += 20) {
      rect(x, row * 10, 19, 9, row % 3 ? '#d8c6ad' : '#dfcdb2')
      rect(x, row * 10, 19, 1, '#f1dfc080')
    }
  rect(0, 61, 448, 6, '#a5274a')
  rect(0, 90, 448, 7, '#363048')
  for (let x = 14; x < 448; x += 85) {
    rect(x, 29, 44, 7, night)
    rect(x + 2, 30, 40, 4, lamp)
    for (let j = 0; j < 20; j++) rect(x - j, 34 + j * 4, 44 + j * 2, 4, '#ffec8a19')
  }
}
function rail(b: Brush, r: Run, time: number) {
  const { draw, rect, sign } = b,
    car = r.zone === 'car',
    open = doorOpen(r)
  tiles(b, false)
  rect(0, 0, 448, 98, night)
  const first = doors(r)
  const train =
    r.elapsed < first
      ? serviceMotion(r.elapsed, first + 600, first, 480, 502, 800)
      : serviceMotion(((r.elapsed - first) % 720) + 120, 720, 120, boardingTicks(r), 502, 800)
  if (car) {
    for (let x = -55; x < 448; x += 100)
      draw(
        'gtr',
        x === 245 || x === 45 ? (open ? 'mi_door_s' : 'mi_door_t') : open ? 'mi_wall_s' : 'mi_wall_t',
        x,
        38
      )
    if (railTrip(r)) {
      for (let x = -55; x < 448; x += 100)
        draw('tr', r.plan[r.index - 1] === 'mcd' ? 'mcd_int' : 'lastochka_int', x, 38)
      sign(r.extra.charged ? '100%' : 'USB', 249, 67, 38, '#155248')
      if (r.extra.risk && r.elapsed > 220 && r.elapsed < 460)
        draw('ch', 'ctrlM_walk_' + (Math.floor(time / 10) % 4), Math.min(281, 38 + r.elapsed * 0.55), 84)
    }
    for (let x = 18; x < 448; x += 100) {
      rect(x, 38, 2, 68, '#372e3e')
      rect(x + 1, 38, 2, 68, '#fae3bb')
    }
    seating(b, r)
    if (!open && !railTrip(r)) {
      for (let x = 0; x < 448; x += 100) {
        const slide = (Math.floor(time / 2) + x) % 37
        rect(x + 2 + slide, 66, 2, 7, '#ffffff33')
      }
    }
  } else {
    tracks(b, false)
    for (let x = 282; x > -350; x -= 166) draw('tr', 'metro_ext', x + train.shift, 38)
    rect(0, 97, 448, 6, night)
    rect(0, 104, 448, 3, gold)
    for (let x = 0; x < 448; x += 15) rect(x, 108, 8, 2, '#d9b047')
  }
  rect(0, 0, 448, 36, '#252742')
  rect(0, 34, 448, 2, '#94546c')
  for (let x = 12; x < 448; x += 90) {
    rect(x, 36, 49, 2, '#ffe9a3')
    rect(x, 38, 49, 9, '#fff18023')
  }
  sign(
    r.mode === 'quick' ? 'ВЫХОД  →' : car ? station(r.plan, r.index).toUpperCase() : 'ПРОСПАЛЬНАЯ',
    171,
    32,
    104,
    '#a1264b'
  )
  let yieldAtStop = false
  if (car && r.mode !== 'quick' && r.mode !== 'tutorial') {
    const stop = lineStop(r)
    if (stop) {
      const size = stop.names.length
      rect(94, 47, 38, 12, night)
      rect(98, 52, 29, 2, '#597085')
      for (let i = 0; i < size; i++) {
        const x = 98 + (i * 26) / Math.max(size - 1, 1)
        rect(x, 51, 4, 4, i < stop.index ? '#72ffd0' : i === stop.index ? gold : lamp)
      }
      sign(
        stop.final ? 'К № 2 →' : 'ЕЩЁ ' + (size - stop.index) + ' ОСТ.',
        132,
        47,
        55,
        night,
        stop.final ? gold : lamp
      )
      yieldAtStop = !stop.final && stop.remaining <= 2
    }
  }
  const pulse = r.elapsed >= opening(r) - 180
  if (!car && Math.abs(train.shift) > 0.5) {
    sign('№ 2', 311, 33, 40, night, gold)
    sign(train.shift < 0 ? 'ПОЕЗД ПРИБЫВАЕТ' : 'ПОЕЗД ОТПРАВЛЯЕТСЯ', 24, 44, 132)
    return
  }
  rect(313, 46, 36, 53, '#646682')
  rect(312, 46, 38, 3, open ? '#70ffd0' : pulse ? gold : '#a9adb9')
  rect(315, 98, 32, 2, open ? '#70ffd0' : pulse ? gold : '#ceabba')
  if (open) for (let i = 0; i < 14; i++) rect(316 - i * 0.5, 100 + i, 30 + i, 1, '#ffe49040')
  rect(316, 49, 30, 49, '#212238')
  if (open) {
    rect(317, 55, 28, 41, '#ffc980')
    rect(318, 59, 26, 17, '#ffe8a6')
    rect(318, 82, 26, 14, '#c69577')
    for (let j = 0; j < 3; j++) rect(318, 88 + 4 * j, 26, 1, '#875969')
  } else {
    draw(
      'tr',
      'metro_door_' +
        (opening(r) - r.elapsed <= 12 && opening(r) > r.elapsed
          ? Math.min(2, Math.floor((12 - opening(r) + r.elapsed) / 4))
          : 0),
      318,
      52
    )
    rect(330, 50, 2, 46, night)
  }
  if (yieldAtStop) sign('ПРОПУСТИ', 300, 33, 62, '#923651')
  else
    sign(open ? (car ? 'ВЫХОД' : 'ВХОД') : '№ 2', 311, 33, 40, open ? '#106148' : '#1c2546', open ? lamp : gold)
}
function escalator({ rect, sign }: Brush, t: number) {
  rect(0, 0, 448, 207, '#23243d')
  for (let x = 0; x < 448; x += 45) {
    rect(x, 0, 4, 97, '#534960')
    for (let j = 0; j < 12; j++) rect(x + 5 - j, 49 + j * 4, 31 + j * 2, 4, '#edc3a312')
    rect(x + 6, 44, 29, 4, lamp)
    rect(x + 6, 48, 29, 30, '#ffd77b17')
  }
  for (const y of [92, 130, 174]) {
    rect(0, y, 448, 7, night)
    rect(0, y + 1, 448, 3, '#db5971')
    if (y !== 174) {
      rect(0, y + 7, 448, 31, '#82788a')
      for (let x = -12 + (Math.floor(t / 3) % 12); x < 448; x += 12) {
        for (let i = 0; i < 31; i += 2) rect(x + Math.round(i * 0.16), y + 7 + i, 2, 2, '#353249')
        for (let i = 0; i < 31; i += 2) rect(x + 2 + Math.round(i * 0.16), y + 7 + i, 1, 2, '#c89b73')
      }
    }
  }
  sign('ИДИ  →', 94, 65, 56)
  sign('СТОЙ  →', 296, 65, 61)
}
export function scene(b: Brush, r: Run, t: number) {
  const { rect, sign, draw } = b
  if (r.zone.startsWith('street') || r.zone === 'bus') {
    outside(b, r, t)
    roadside(b, r, t)
    return
  }
  if (r.zone === 'car' || r.zone === 'platform') return rail(b, r, t)
  if (r.zone === 'escalator') return escalator(b, t)
  tiles(b)
  if (r.zone !== 'gate' && r.zone !== 'exit') return otherScene(b, r, t)
  if (r.zone === 'gate') {
    rect(98, 49, 77, 52, '#372940')
    rect(101, 52, 71, 46, '#9b4859')
    rect(105, 60, 63, 29, '#341f36')
    rect(108, 63, 57, 23, '#f1a96e')
    b.c.save()
    b.c.beginPath()
    b.c.rect(108, 63, 57, 23)
    b.c.clip()
    draw('ch', 'ctrlF_idle_0', 103, 55)
    b.c.restore()
    rect(106, 63, 59, 25, '#5376a344')
    for (const x of [113, 157]) rect(x, 63, 2, 23, '#fffada91')
    rect(102, 86, 69, 15, '#70364b')
    rect(98, 86, 77, 5, night)
    rect(98, 86, 77, 2, '#ffdc9b')
    rect(107, 94, 58, 4, '#99515d')
    rect(130, 87, 17, 3, '#e8c08f')
    sign('КАССА', 103, 45, 67, '#a02c43')
    if (r.extra.issuing) {
      rect(107, 59, 59, 4, night)
      rect(108, 60, 57 * (1 - (r.extra.issuing - r.elapsed) / 108), 2, gold)
    }
    sign('ВХОД В МЕТРО  →', 212, 52, 112, '#116452')
    for (let y = 92; y < 190; y += 29) {
      rect(251, y, 18, 12, night)
      rect(252, y + 1, 16, 7, '#9b95ae')
      rect(255, y + 2, 8, 3, r.paid ? '#6dff97' : y === 121 ? gold : '#ff5964')
      draw('pr', y === 121 ? 'turnstile_0' : 'turnstile_no', 252, y - 8)
    }
    if (!r.paid) rect(259, 133, 2, 15, '#a9274e')
    if (!r.paid) {
      const counter = needsDesk(r)
      const x = counter ? 141 : 242,
        y = counter ? 60 : 67
      rect(x - 11, y, 22, 2, gold)
      rect(x - 7, y + 2, 14, 1, gold)
    }
  } else {
    sign('К ПОЕЗДАМ  ←', 74, 53, 90)
    sign('2  В ГОРОД  →', 279, 50, 98, '#116452')
    for (let x = 289; x < 399; x += 39) {
      rect(x, 66, 37, 40, night)
      rect(x + 3, 68, 31, 34, '#c88783')
      rect(x + 5, 69, 27, 19, '#ffcd92')
    }
  }
}
