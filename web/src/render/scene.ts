import { stride, phase } from './gait'
import { brush } from './art'
import { busInterior, railDoors, stairway, stopLabel } from './transit'
import { camera, inStation, onBus, incline } from '../sim/space'
import { needsDesk } from '../sim/goals'
import { tracks } from './depth'
import { seating } from './bench'
import { outside } from './street'
import { lineStop } from '../sim/timetable'
import { railTrip, serviceMotion } from '../sim/city'
import { station } from '../content/catalog'
import { otherScene, roadside } from './city'
import type { Brush } from './art'
import { type Run, doorOpen, boardingTicks, doors } from '../sim/model'
const night = '#14172c',
  gold = '#ffcc4a',
  lamp = '#fff6ce'
const floors = new Map<boolean, HTMLCanvasElement>()
function tiles(b: Brush, wall = true) {
  let bg = floors.get(wall)
  if (!bg) {
    bg = document.createElement('canvas')
    bg.width = 448
    bg.height = 207
    makeTiles(brush(bg.getContext('2d')!), wall)
    floors.set(wall, bg)
  }
  b.c.drawImage(bg, 0, 0)
}
function makeTiles({ rect }: Brush, wall: boolean) {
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
function rail(b: Brush, r: Run, time: number, previous = false) {
  const { draw, rect, sign } = b,
    car = r.zone === 'car',
    open = doorOpen(r) || inStation(r)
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
      if (r.extra.risk && r.elapsed > 220 && r.elapsed < 460) {
        const travel = Math.min(243, r.elapsed * 0.55)
        if (travel < 243) stride(b, 'ctrlM', 54 + travel, 128, false, phase(travel, true), true)
        else draw('ch', 'ctrlM_idle_0', 281, 84)
      }
    }
    for (let x = 18; x < 448; x += 100) {
      rect(x, 38, 2, 68, '#372e3e')
      rect(x + 1, 38, 2, 68, '#fae3bb')
    }
    // Скрываем повторяющиеся фрагменты рекламного растра по линии окон.
    if (!railTrip(r)) {
      rect(0, 39, 448, 20, '#ddc9ae')
      rect(0, 57, 448, 2, '#947986')
      for (let x = 14; x < 448; x += 90) {
        rect(x, 40, 52, 5, night)
        rect(x + 1, 41, 50, 3, lamp)
      }
    }
    // Стыкуем только облицовку стены. У исходного атласа МЦД/МЦК на срезе были две половины двери.
    if (railTrip(r) && r.planVersion >= 4) {
      const edge = previous ? 448 : 0
      rect(edge - 44, 38, 88, 59, '#bebdc5')
      rect(edge - 44, 39, 88, 3, '#f1e9d8')
      rect(edge - 44, 44, 88, 2, '#645a72')
      rect(edge - 44, 48, 88, 4, r.plan[r.index - 1] === 'mcd' ? '#259079' : '#b83458')
      rect(edge - 20, 55, 40, 22, night)
      rect(edge - 18, 57, 36, 17, '#37405c')
      rect(edge - 18, 57, 36, 3, '#607286')
      for (let j = 0; j < 7; j++) rect(edge + 3 + j, 70 - j, 2, 1, '#b3c5cd')
      rect(edge - 44, 80, 88, 14, '#9396a6')
      rect(edge - 44, 94, 88, 4, night)
    }
    seating(b, r, (r.extra.offer ? r.extra.offer.origin < 0 : r.player.x < 0) === previous)
    if (!open && !railTrip(r)) {
      for (let x = 0; x < 448; x += 100) {
        const slide = (Math.floor(time / 2) + x) % 37
        rect(x + 2 + slide, 66, 2, 7, '#ffffff33')
      }
    }
  } else {
    tracks(b, false)
    for (let x = 279; x > -350; x -= 166) draw('tr', 'metro_ext', x + train.shift, 38)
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
    r.mode === 'quick'
      ? 'ВЫХОД  →'
      : car
        ? stopLabel(r) || station(r.plan, r.index).toUpperCase()
        : 'ПРОСПАЛЬНАЯ',
    car ? 171 : 188,
    32,
    104,
    '#a1264b'
  )

  if (car && r.mode !== 'quick' && r.mode !== 'tutorial') {
    const stop = lineStop(r)
    if (stop) {
      const size = stop.names.length
      rect(172, 47, 38, 12, night)
      rect(176, 52, 29, 2, '#597085')
      for (let i = 0; i < size; i++) {
        const x = 176 + (i * 26) / Math.max(size - 1, 1)
        rect(x, 51, 4, 4, i < stop.index ? '#72ffd0' : i === stop.index ? gold : lamp)
      }
      sign(
        stop.final ? 'К № 2 →' : 'ЕЩЁ ' + (size - stop.index) + ' ОСТ.',
        210,
        47,
        65,
        night,
        stop.final ? gold : lamp
      )
    }
  }

  if (!car && Math.abs(train.shift) > 0.5) {
    sign('№ 2', 311, 33, 40, night, gold)
    sign(train.shift < 0 ? 'ПОЕЗД ПРИБЫВАЕТ' : 'ПОЕЗД ОТПРАВЛЯЕТСЯ', 24, 44, 132)
    return
  }
  railDoors(b, r)
}
export function scene(b: Brush, r: Run, t: number, equipped: readonly number[] = []) {
  const { rect, sign, draw } = b
  if (onBus(r)) {
    tiles(b, false)
    busInterior(b, r, t)
    return
  }
  if (r.zone.startsWith('street') || r.zone === 'bus') {
    outside(b, r, t)
    roadside(b, r, t)
    return
  }
  if (r.zone === 'car' || r.zone === 'platform') {
    const view = camera(r)
    if (view > -448) rail(b, r, t)
    if (view < 0) {
      b.c.save()
      b.c.translate(-448, 0)
      b.c.beginPath()
      b.c.rect(0, 0, 448, 207)
      b.c.clip()
      rail(b, r, t, true)
      b.c.restore()
    }
    return
  }
  if (r.zone === 'escalator' || incline(r)) return stairway(b, r, t, equipped)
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
