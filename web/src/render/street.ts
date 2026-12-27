import { brush, type Brush } from './art'
import { type Run } from '../sim/model'
import { green, lightTime } from '../sim/traffic'
import { cars, boulevard } from './traffic'
import { asForecast } from '../sim/timetable'

const ink = '#201d38',
  cream = '#ffe5ad'
export const streetY = (y: number) => Math.round(98 + (y - 100) * 0.79)
const backdrops = new Map<string, HTMLCanvasElement>()

// Здания, проулок и швы мостовой строятся один раз на вариант освещения.
function backdrop(b: Brush, first: boolean, rain: boolean) {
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
  sign('ШАУРМА', 12, 52, 66, '#aa293e')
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
  if (first) {
    rect(199, 46, 39, 20, ink)
    rect(195, 51, 46, 15, ink)
    rect(199, 48, 38, 2, '#ffd396')
    for (let i = 0; i < 3; i++) rect(201 + i * 13, 54, 7, 2, cream)
    for (let y = 63; y < 172; y++) {
      const hw = 12 + (y - 63) * 0.31
      rect(218 - hw, y, hw * 2 + 1, 1, y < 92 ? '#49455d' : y < 156 ? '#534e63' : '#333049')
      for (const d of [-1, 1]) {
        const x = 218 + d * hw
        rect(x - 2, y, 4, 1, ink)
        rect(x - 1, y, 2, 1, '#edc399')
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

export function outside(b: Brush, r: Run, time: number) {
  const first = r.zone === 'street1',
    rain = asForecast(r) === 'Дождь'
  const { rect, sign, draw } = b
  const key = Number(first) + '/' + Number(rain)
  let bg = backdrops.get(key)
  if (!bg) {
    bg = document.createElement('canvas')
    bg.width = 448
    bg.height = 207
    backdrop(brush(bg.getContext('2d')!), first, rain)
    backdrops.set(key, bg)
  }
  b.c.drawImage(bg, 0, 0)
  if (r.zone !== 'bus') entrance(b, r)
  if (first) {
    cars(b, r)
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
    draw('pr', 'puddle', 158, 119)
  }
  draw('pg', 'pigeon_peck_' + (Math.floor(time / 27) % 2), 129, 143)
  draw('pg', 'pigeon_stand_1', 106, 139, true)
  boulevard(b, time)
}
