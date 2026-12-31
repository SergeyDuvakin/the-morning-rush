import { outdoorsLight } from './neighbourhood'
import { extension, lowerDetour, barrier, camera } from '../sim/space'
import { brush, type Brush } from './art'
import { type Run } from '../sim/model'
import { green, lightTime } from '../sim/traffic'
import { boulevard } from './traffic'
import { pavement, rooftop, frost, type Season } from './season'
import { asForecast, season } from '../sim/timetable'

const ink = '#201d38',
  cream = '#ffe5ad'
export const streetY = (y: number) => Math.round(98 + (y - 100) * 0.79)
const backdrops = new Map<number, HTMLCanvasElement>()
let cachedSeason: Season | undefined

// Здания, проулок и швы мостовой строятся один раз на вариант освещения.
function backdrop(b: Brush, first: boolean, rain: boolean, s: Season) {
  const { rect, sign } = b
  const sky = rain ? ['#737da3', '#97afc4', '#d9d3ca'] : ['#ed9180', '#ffb77d', '#ffdc99']
  rect(0, 0, 448, 207, sky[0]!)
  rect(0, 20, 448, 40, sky[1]!)
  rect(0, 37, 448, 34, sky[2]!)
  for (let i = 0; i < 5; i++) {
    const w = [7, 13, 17, 13, 7][i]!
    rect(212 - w / 2, 24 + i * 3, w, 3, rain ? '#edd3bd' : '#fff1c1')
  }
  for (const x of [38, 176, 302, 401]) {
    rect(x, 18 + (x % 16), 35, 2, '#ffecbd60')
    rect(x + 8, 15 + (x % 16), 17, 3, '#ffecbd65')
  }
  for (let layer = 0; layer < 2; layer++) {
    for (let i = 0; i < 33; i++) {
      const x = 15 * i - 14 + layer * 7,
        y = 21 + layer * 11 + ((i * 19 + layer * 11) % 23)
      if (Math.abs(x - 210) < 16) continue
      rect(x, y, 16, 55, layer ? '#92677d' : '#c37f81')
      rect(x + 3, y - 3, 6, 3, layer ? '#92677d' : '#c37f81')
      for (let k = 0; k < 3; k++)
        for (let j = 0; j < 4; j++)
          rect(x + 2 + k * 5, y + 3 + j * 6, 2, 3, (i + j + k) % 4 ? '#ffc58866' : cream)
    }
  }
  // Торцы домов сходятся по направлению к тоннелю.
  for (const d of [-1, 1]) {
    for (let i = 0; i < 38; i++) {
      const x = 218 + d * (16 + i),
        top = 48 - i * 0.67
      rect(x, top, 1, 16 + i * 1.1, d < 0 ? '#795774' : '#ac7173')
      rect(x, top, 1, 2, '#efaa78')
      if (i % 8 < 4) {
        rect(x, top + 6 + i * 0.21, 1, 4 + i * 0.24, '#383451')
        rect(x, top + 13 + i * 0.46, 1, 4 + i * 0.4, '#423650')
      }
    }
  }
  for (const [x, w, top, wall, trim] of (first
    ? [
        [-15, 108, 31, '#af625d', '#c83d42'],
        [93, 75, 38, '#77617b', '#327470'],
        [270, 127, 33, '#956271', '#9e254d'],
        [397, 68, 25, '#635875', '#346477']
      ]
    : [
        [-24, 131, 32, '#995465', '#a43142'],
        [107, 121, 26, '#567282', '#17645c'],
        [228, 67, 38, '#bf785d', '#c15345'],
        [295, 102, 18, '#525572', '#285975'],
        [397, 64, 33, '#82546d', '#bc4548']
      ]) as [number, number, number, string, string][]) {
    rect(x, top, w, 102 - top, ink)
    rect(x + 2, top + 3, w - 4, 94 - top, wall)
    rect(x - 1, top, w + 2, 2, cream)
    rect(x + 1, top + 3, w - 2, 3, '#301e4055')
    rect(x + 3, top + 4, 3, 92 - top, '#f9ba886b')
    rect(x + w - 8, top + 3, 6, 95 - top, '#24173847')
    rect(x + 10, top - 5, 16, 5, ink)
    rect(x + 11, top - 5, 14, 2, '#e1a280')
    rooftop(rect, s, x, top, w)
    for (let j = 0; j < Math.floor((w - 10) / 18); j++) {
      const k = x + 9 + j * 18,
        h = 57 - top
      rect(k, top + 8, 13, h, ink)
      rect(k + 1, top + 9, 11, h - 3, (j + x) % 3 ? '#515471' : '#ffc471')
      rect(k + 2, top + 10, 10, 3, '#ffffff3b')
      rect(k + 5, top + 8, 2, h, ink)
      rect(k - 1, 64, 15, 2, '#e49779')
    }
    rect(x + 5, 71, w - 11, 28, ink)
    for (let j = 0; j < w - 25; j += 16) {
      rect(x + 8 + j, 75, 14, 21, '#67465c')
      rect(x + 9 + j, 80, 13, 15, '#ed935f')
      rect(x + 10 + j, 81, 3, 12, '#ffc980')
      rect(x + 13 + j, 89, 9, 6, '#492d4266')
      rect(x + 9 + j, 75, 13, 4, '#281e41')
    }
    for (let i = 0; i < w - 9; i += 7) {
      const u = x + 4 + i
      rect(u, 67, 7, 9, i % 2 ? trim : cream)
      rect(u, 73, 7, 4, '#1d122935')
      rect(u + 1, 76, 5, 2, i % 2 ? trim : '#f1b881')
    }
  }
  if (first) sign('АПТЕКА', 100, 55, 52, '#276465')
  rect(0, 100, 448, 70, '#d1a183')
  for (let j = 0; j < 6; j++) {
    const y = 100 + 7 * j + j * j,
      h = 8 + j * 2
    rect(0, y, 448, 1, '#986d6b')
    rect(0, y + 1, 448, 1, '#ffd3a0')
    for (let k = -10; k <= 10; k++)
      for (let i = 0; i < h; i++) {
        const x = 218 + (k + (j % 2) * 0.5) * (25 + (y + i - 100) * 0.36)
        rect(x, y + i, 1, 1, '#ad7f70')
      }
  }
  for (let j = 0; j < 12; j++) rect(0, 100 + j, 448, 1, j < 4 ? '#42244272' : '#54355039')
  for (let i = 0; i < 30; i++) rect((i * 71) % 448, 117 + ((i * 13) % 38), (i % 5) + 1, 1, '#ffd197')
  pavement(rect, s)
  if (first) {
    rect(199, 46, 39, 20, ink)
    rect(195, 51, 46, 15, ink)
    rect(199, 48, 38, 2, '#ffd396')
    for (let i = 0; i < 3; i++) rect(201 + i * 13, 54, 7, 2, cream)
    for (let y = 63; y < 162; y++) {
      const hw = 12 + (y - 63) * 0.31
      rect(218 - hw, y, hw * 2 + 1, 1, y < 92 ? '#49455d' : y < 150 ? '#534e63' : '#43435a')
      for (const d of [-1, 1]) {
        const x = 218 + d * hw
        rect(x - 2, y, 4, 1, ink)
        rect(x - 1, y, 2, 1, s === 'Зима' ? frost : '#edc399')
        rect(x - d * 4, y, 1, 1, '#b59283')
        rect(218 + d * hw * 0.52 - 2, y, 5, 1, '#302b452e')
      }
      if ((y - 63) % 14 < 8) rect(217, y, 2, 1, '#f5c27b')
    }
    for (let i = -3; i <= 3; i++)
      for (let y = 112; y < 141; y++) {
        rect(
          218 + i * (7.5 + (y - 112) * 0.067) - 3,
          y,
          5 + (y - 112) * 0.054,
          1,
          y === 140 ? '#a78e86' : '#ffe6b5'
        )
      }
    rect(190, 107, 25, 2, cream)
    rect(222, 144, 31, 2, cream)
  }
  if (rain) rect(0, 0, 448, 168, '#35446752')
}

function entrance({ rect, sign }: Brush, r: Run) {
  const metro = r.zone === 'street1' && r.plan[1] === 'gate'
  const title =
    r.zone === 'street1'
      ? metro
        ? 'М  МЕТРО'
        : r.plan[1] === 'mcd'
          ? 'МЦД'
          : 'АВТОБУС'
      : r.plan.includes('office')
        ? 'ВХОД В БЦ'
        : 'ОФИС  ↑'
  rect(310, 60, 67, 42, ink)
  rect(316, 65, 55, 36, '#57516b')
  for (let i = 0; i < 7; i++) {
    rect(318 + i * 8, 68, 7, 28, i === 3 ? '#27223b' : '#834e65')
    rect(319 + i * 8, 68, 6, 13, '#edaf78')
  }
  for (let i = 0; i < 5; i++) {
    rect(317 - i * 2, 93 + i * 3, 53 + i * 4, 3, '#453a50')
    rect(317 - i * 2, 93 + i * 3, 53 + i * 4, 1, '#c2af9e')
  }
  for (const x of [309, 370]) {
    rect(x, 62, 7, 39, ink)
    rect(x + 1, 62, 3, 39, '#e6aa86')
    rect(x - 1, 96, 10, 6, '#67485d')
  }
  sign(title, 307, 47, 72, metro ? '#a11d43' : '#126452')
  rect(305, 61, 76, 2, cream)
}

// Первый квартал. Отдельные фасады и непрерывная мостовая с переходом на главную улицу.
function block({ rect, sign }: Brush, first: boolean, rain: boolean, s: Season) {
  rect(0, 0, 448, 163, rain ? '#7b849e' : '#ffb083')
  rect(0, 28, 448, 45, rain ? '#b3b0ae' : '#ffdc9d')
  for (let i = 0; i < 19; i++) {
    const x = i * 24,
      y = 12 + ((i * 31) % 23)
    rect(x, y, 23, 60, '#a57783')
    rect(x + 2, y - 3, 6, 3, '#a57783')
    for (let k = 0; k < 12; k++) rect(x + 3 + (k % 4) * 5, y + 4 + Math.floor(k / 4) * 6, 2, 3, '#ffd7af')
  }
  for (const [x, w, top, wall] of [
    [-5, 103, 30, '#795b75'],
    [98, 94, 41, '#43637b'],
    [192, 135, 23, '#a9554e'],
    [327, 121, 34, '#72566f']
  ] as const) {
    rect(x, top, w, 102 - top, ink)
    rect(x + 3, top + 3, w - 7, 97 - top, wall)
    rect(x, top, w, 2, cream)
    rect(x + 4, top + 4, w - 9, 3, '#0e122a60')
    rooftop(rect, s, x, top, w)
    for (let i = 0; i < w - 17; i += 18) {
      const u = x + i + 7
      rect(u, top + 9, 13, 56 - top, ink)
      rect(u + 2, top + 11, 9, 52 - top, i % 4 ? '#5e657e' : '#ffcb8b')
      rect(u + 6, top + 10, 1, 55 - top, ink)
      rect(u - 1, 64, 15, 2, '#eda482')
    }
    rect(x + 6, 69, w - 12, 31, ink)
    for (let j = 0; j < w - 25; j += 16) {
      rect(x + j + 9, 74, 14, 23, '#f1a063')
      rect(x + j + 10, 76, 3, 17, '#ffdea2')
      rect(x + j + 9, 89 - (j % 3), 14, 8 + (j % 3), '#744057')
    }
    rect(x + 9, 71, 22, 28, '#242135')
    rect(x + 11, 73, 18, 17, '#4e5368')
    rect(x + 25, 88, 2, 4, cream)
    rect(x + 3, 68, w - 6, 5, '#40213b')
    rect(x + 3, 67, w - 6, 2, cream)
    rect(x + 5, 73, w - 11, 6, '#2816344a')
  }
  sign(first ? 'ДОМ  17' : 'ПОЧТА', 13, 52, 63, '#395375')
  sign(first ? 'ЦВЕТЫ' : 'КНИГИ', 111, 53, 70, '#14634e')
  sign(first ? 'БУЛОЧНАЯ' : 'ОПТИКА', 209, 48, 90, '#9b2b48')
  sign(first ? 'АТЕЛЬЕ' : 'РЕМОНТ', 351, 51, 68, '#304759')
  rect(0, 100, 448, 63, '#d1a183')
  for (let j = 0; j < 6; j++) {
    const y = 100 + 7 * j + j * j
    rect(0, y, 448, 1, '#986d6b')
    rect(0, y + 1, 448, 1, '#ffd3a0')
    for (let i = 0; i < 8 + 2 * j; i++)
      for (let x = -16; x < 449; x += 34) rect(x + 15 * (j % 2) - i * 0.68, y + i, 1, 1, '#ad7f70')
  }
  rect(0, 100, 448, 11, '#54355039')
  pavement(rect, s)
  for (const x of [88, 310]) {
    rect(x - 12, 103, 32, 3, '#40203955')
    rect(x, 52, 4, 52, ink)
    rect(x + 1, 53, 1, 49, '#957883')
    rect(x - 6, 48, 16, 13, ink)
    rect(x - 4, 50, 12, 8, cream)
    rect(x - 2, 51, 8, 5, '#fffada')
    rect(x - 3, 45, 10, 3, ink)
    for (let j = 0; j < 16; j++) rect(x - 5 - j, 61 + 3 * j, 14 + 2 * j, 3, '#fff8a61b')
  }
  for (const x of [59, 160, 262, 407]) {
    rect(x - 1, 102, 31, 3, '#341d3a77')
    rect(x, 93, 26, 10, ink)
    rect(x + 2, 95, 22, 6, '#a05442')
    if (s === 'Зима') {
      rooftop(rect, s, x, 93, 26)
      continue
    }
    for (let j = 0; j < 5; j++) {
      rect(x + j * 5, 86 + (j % 2) * 4, 6, 9, '#26504a')
      rect(x + j * 5, 86 + (j % 2) * 4, 5, 4, '#779954')
      rect(x + j * 5 + 1, 86 + (j % 2) * 4, 2, 2, j % 2 ? cream : '#ff7b78')
    }
  }
  if (rain) rect(0, 0, 448, 163, '#35446752')
}
function works(b: Brush, r: Run) {
  const x = barrier(r),
    y = lowerDetour(r) ? 108 : 133
  const { rect, draw } = b
  rect(x - 25, y + 1, 51, 21, '#624657')
  rect(x - 23, y + 4, 47, 15, ink)
  for (let i = 0; i < 4; i++) {
    rect(x - 19 + 11 * i, y + 1, 7, 21, '#936351')
    rect(x - 19 + 11 * i, y + 1, 2, 20, '#ebb072')
  }
  for (const d of [-1, 1]) {
    rect(x + d * 20, y - 12, 3, 21, ink)
    draw('pr', 'cone', x + d * 25 - 5, y + 11)
  }
  rect(x - 23, y - 13, 48, 10, ink)
  rect(x - 22, y - 12, 46, 7, cream)
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) rect(x - 22 + j * 11 + i, y - 12 + i, 5, 1, '#d04636')
  rect(x - 3, y - 17, 6, 4, '#ff9b37')
}
export function streetBase(b: Brush, r: Run) {
  const first = r.zone === 'street1',
    rain = asForecast(r) === 'Дождь',
    s = season(r.dayId)
  if (s !== cachedSeason) {
    backdrops.clear()
    cachedSeason = s
  }
  for (let tile = camera(r) < 0 ? 1 : 0; tile >= 0; tile--) {
    const key = Number(first) + 2 * Number(rain) + 4 * tile
    let bg = backdrops.get(key)
    if (!bg) {
      bg = document.createElement('canvas')
      bg.width = 448
      bg.height = 207
      const drawTile = tile ? block : backdrop
      drawTile(brush(bg.getContext('2d')!), first, rain, s)
      backdrops.set(key, bg)
    }
    b.c.drawImage(bg, -448 * tile, 0)
  }
}

export function outside(b: Brush, r: Run, time: number) {
  const { rect, sign, draw } = b
  const first = r.zone === 'street1',
    rain = asForecast(r) === 'Дождь'
  streetBase(b, r)
  const shops = ['ШАУРМА', 'ПРИЧАЛ', 'ОВОЩИ', 'ДЕПО', 'ПРЕССА', 'ЦВЕТЫ', 'БИЛЕТЫ', 'ЯРМАРКА']
  const shop = Number(r.route.slice(1)) - 1
  const tone = ['#a72e43', '#205279', '#ae4a3b', '#276659', '#264f78', '#42743b', '#99374c', '#764593'][shop]!
  sign(shops[shop]!, 12, 52, 66, tone)
  for (let i = 0; i < 6; i++) rect(5 + i * 14, 67, 7, 9, tone)
  if (shop === 4 || shop === 6) for (let i = 0; i < 3; i++) rect(7 + i * 19, 84, 11, 9, i % 2 ? cream : ink)
  outdoorsLight(b, r, time)
  if (camera(r) < 0 && extension(r)) works(b, r)
  if (r.zone !== 'bus') entrance(b, r)
  if (first) {
    const go = green(r),
      color = go ? '#58ff9b' : '#ff5169'
    rect(165, 76, 4, 44, ink)
    rect(166, 77, 1, 41, '#968396')
    rect(160, 115, 14, 5, ink)
    rect(157, 50, 20, 39, ink)
    for (let i = 0; i < 2; i++) {
      const y = 53 + i * 17
      rect(160, y, 14, 14, '#413950')
      if (+go === i) {
        rect(163, y + 1, 8, 12, color)
        rect(161, y + 3, 12, 8, color)
        rect(164, y + 3, 3, 2, cream)
      }
    }
    sign((go ? 'ИДИ ' : 'СТОЙ ') + lightTime(r), 144, 34, 46, go ? '#155848' : '#a02d4a')
  } else if (r.zone === 'street2') {
    sign(r.extra.coffee ? 'КОФЕ  ✓' : r.route === 'R01' ? 'КОФЕ' : 'КОФЕ  ·  3', 150, 51, 64, '#105845')
    if (!r.extra.coffee && r.route !== 'R01') draw('pr', 'coffee_0', 181, 90)
    if (rain) draw('pr', 'puddle', 158, 119)
  }
  const flight = r.extra.flock ? r.tick - r.extra.flock + 1 : 0
  for (let i = 0; i < 2; i++) {
    const a = Math.max(0, flight - i * 4)
    if (a > 108 || (!time && a)) continue
    const pose =
      a > 12
        ? 'fly_' + (Math.floor(a / 5) % 2)
        : a
          ? 'takeoff_' + Math.min(2, Math.floor(a / 4))
          : 'peck_' + (Math.floor(time / 27 + i) % 2)
    draw('pg', 'pigeon_' + pose, 106 + i * 23 + (i ? 1 : -1) * a * 1.35, 139 + i * 4 - a * 1.55, !i)
  }
  boulevard(b, r, time)
}

export function rainfall({ rect }: Brush, t: number) {
  // Потоки разной глубины с независимым сдвигом на каждом пролёте капли.
  for (let i = 0; i < 149; i++) {
    const near = i % 7 === 0
    const length = near ? 5 + (i % 2) : 1 + (i % 3)
    const phase = i * 83 + t * (near ? 3.7 : 1.55 + (i % 5) * 0.25)
    const y = (phase % 214) - 6
    const x = (i * 197 + i * i * 23 + Math.floor(phase / 214) * 137 + 4480 - Math.floor(y * 0.15)) % 449
    rect(x, y, 1, length, near ? '#c4efff99' : '#d6edff60')
    if (near) rect(x - 1, y + length, 1, 2, '#c4efff72')
  }
}
