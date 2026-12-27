import { cars } from './traffic'
import { lineStop } from '../sim/timetable'
import { railTrip, serviceMotion } from '../sim/city'
import { station } from '../content/catalog'
import { otherScene, roadside } from './city'
import type { Brush } from './art'
import { type Run, doorOpen, opening, doors } from '../sim/model'
import { green, lightTime } from '../sim/goals'
const night = '#14172c',
  gold = '#ffcc4a',
  lamp = '#fff6ce'
function tiles({ rect }: Brush, wall = true) {
  rect(0, 0, 448, 207, '#675e73')
  for (let row = 0; row < 8; row++) {
    const y = 95 + 14 * row
    rect(0, y, 448, 1, '#494353')
    for (let x = -18 * (row % 2); x < 448; x += 36) {
      rect(x, y, 1, 14, '#50465e')
      rect(x + 1, y + 1, 35, 1, '#776d83')
    }
  }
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
    rect(x + 1, 33, 42, 12, '#ffec8a30')
  }
}
function outside(b: Brush, r: Run, time: number) {
  const { rect, draw, sign } = b,
    first = r.zone === 'street1'
  rect(0, 0, 448, 207, '#ffbf90')
  for (let i = 0; i < 20; i++) {
    const y = 17 + ((i * 7) % 30)
    rect(23 * i, y, 22, 82, '#a17f94')
    for (let j = 0; j < 4; j++) rect(23 * i + 2 + j * 5, y + 5, 3, 7, '#f1b591')
  }
  for (let x = 0; x < 448; x += 115) {
    const base = x % 2 ? '#725e76' : '#896376'
    rect(x, 38, 109, 66, night)
    rect(x + 2, 40, 105, 63, base)
    rect(x, 40, 109, 3, '#fecb97')
    for (let j = 0; j < 5; j++) {
      const u = x + 6 + 20 * j
      rect(u, 47, 15, 16, night)
      rect(u + 1, 48, 13, 12, j % 3 === 0 ? '#f7cb81' : '#536080')
      rect(u + 7, 48, 1, 12, night)
      rect(u - 1, 62, 17, 2, '#d49982')
    }
    rect(x + 5, 72, 98, 28, '#393552')
    rect(x + 7, 73, 94, 26, '#d99560')
    for (let j = 1; j < 6; j++) rect(x + 6 + 16 * j, 73, 3, 27, '#40334b')
    rect(x + 5, 67, 98, 9, '#a12349')
    for (let j = 0; j < 7; j++) rect(x + 6 + j * 14, 67, 7, 9, '#f4cb9a')
  }
  rect(0, 103, 448, 104, '#ba9e8a')
  for (let y = 107; y < 207; y += 12) {
    rect(0, y, 448, 1, '#987f79')
    for (let x = (y % 8) * 5; x < 448; x += 40) rect(x, y, 1, 12, '#a9887d')
  }
  rect(0, 104, 448, 7, '#502f4b66')
  rect(0, 182, 448, 25, '#403c56')
  rect(0, 179, 448, 3, night)
  for (let i = 0; i < 448; i += 30) rect(i, 179, 15, 3, '#f0ceaa')
  sign('ШАУРМА', 10, 66, 65, '#ad2e42')
  sign('КОФЕ', first ? 118 : 122, 65, first ? 40 : 56, '#1b6355')
  rect(317, 65, 60, 41, night)
  rect(322, 67, 50, 37, '#383953')
  for (let i = 0; i < 6; i++) rect(319 - i, 96 + i * 2, 56 + i * 2, 1, '#c7bac0')
  sign(
    first ? 'М  МЕТРО' : r.zone === 'bus' ? 'СТАНЦИЯ' : r.plan.includes('office') ? 'ВХОД В БЦ' : 'ОФИС  ↑',
    314,
    52,
    66,
    first ? '#b42350' : '#107758'
  )
  draw('pg', 'pigeon_peck_' + (Math.floor(time / 27) % 2), 129, 160)
  draw('pg', 'pigeon_stand_1', 106, 156, true)
  if (first) {
    rect(184, 0, 69, 207, '#47435b')
    for (let y = 0; y < 207; y += 21) rect(217, y, 2, 11, '#ebc696')
    for (let x = 188; x < 250; x += 9) rect(x, 117, 6, 37, '#e7d8b8')
    for (const x of [180, 251]) {
      rect(x, 0, 4, 207, night)
      rect(x + 1, 0, 2, 207, '#cdb291')
    }
    cars(b, r)
    rect(169, 79, 3, 45, night)
    rect(161, 60, 19, 37, night)
    for (let i = 0; i < 2; i++) {
      rect(165, 64 + i * 16, 11, 12, '#363853')
      if (+green(r) === i) rect(166, 65 + i * 16, 9, 10, i ? '#6affac' : '#ff5166')
    }
    sign((green(r) ? 'ИДИ ' : 'СТОЙ ') + lightTime(r), 123, 80, 36, green(r) ? '#12614c' : '#a82d43')
  } else {
    if (r.zone !== 'bus') draw('tr', 'taxi', 231, 171)
    draw('pr', 'puddle', 158, 127)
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
      : serviceMotion(((r.elapsed - first) % 720) + 120, 720, 120, 480, 502, 800)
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
    rect(157, 49, 3, 69, night)
    rect(158, 49, 1, 69, gold)
    rect(154, 116, 8, 2, night)
    if (!open)
      for (let x = 0; x < 448; x += 100) rect(x + 45 + (Math.floor(time / 4) % 24), 66, 2, 7, '#ffffff33')
  } else {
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
        stop.final ? 'ВЫХОД' : 'ЕЩЁ ' + (size - stop.index) + ' ОСТ.',
        132,
        47,
        55,
        stop.final ? '#136553' : night
      )
      if (!stop.final && stop.remaining <= 2) sign('ПРОПУСТИ', 305, 60, 57, '#923651')
    }
  }
  const pulse = r.elapsed >= opening(r) - 180
  if (!car && Math.abs(train.shift) > 0.5) {
    sign(train.shift < 0 ? 'ПОЕЗД ПРИБЫВАЕТ' : 'ПОЕЗД ОТПРАВЛЯЕТСЯ', 24, 44, 132)
    return
  }
  rect(313, 46, 36, 53, open ? '#70ffd0' : pulse ? gold : '#505471')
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
  sign(open ? (car ? 'ВЫХОД' : 'ВХОД') : '▼  2', 311, 33, 40, open ? '#106148' : '#1c2546', open ? lamp : gold)
}
function escalator({ rect, sign }: Brush, t: number) {
  rect(0, 0, 448, 207, '#23243d')
  for (let x = 0; x < 448; x += 45) {
    rect(x, 0, 4, 97, '#534960')
    rect(x + 6, 44, 29, 4, lamp)
    rect(x + 6, 48, 29, 30, '#ffd77b17')
  }
  for (const y of [92, 130, 174]) {
    rect(0, y, 448, 7, night)
    rect(0, y + 1, 448, 3, '#db5971')
    if (y !== 174) {
      rect(0, y + 7, 448, 31, '#82788a')
      for (let x = -12 + (Math.floor(t / 3) % 12); x < 448; x += 12) {
        rect(x, y + 7, 2, 31, '#353249')
        rect(x + 2, y + 7, 1, 31, '#f7c16f')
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
    sign('КАССА', 74, 52, 56)
    rect(75, 67, 53, 28, '#47344b')
    rect(78, 69, 47, 24, '#85798c')
    sign('ВХОД В МЕТРО  →', 212, 52, 112, '#116452')
    for (let y = 92; y < 190; y += 29) {
      rect(251, y, 18, 12, night)
      rect(252, y + 1, 16, 7, '#9b95ae')
      rect(255, y + 2, 8, 3, r.paid ? '#6dff97' : y === 121 ? gold : '#ff5964')
      draw('pr', y === 121 ? 'turnstile_0' : 'turnstile_no', 252, y - 8)
    }
    if (!r.paid) rect(259, 133, 2, 15, '#a9274e')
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
