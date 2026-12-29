import { type Brush } from './art'
import { season, asForecast } from '../sim/timetable'
import { camera } from '../sim/space'
import { type Run } from '../sim/model'
const ink = '#201d38',
  gold = '#ffd483',
  frost = '#e1f3fc'
export function district({ rect, sign }: Brush, r: Run) {
  const n = Number(r.route.slice(-1)),
    winter = season(r.dayId) === 'Зима'
  // В этом квартале ориентиры находятся в глубине за площадью, до начала ремонта.
  const x = -256
  if (n === 2 || n === 6) {
    rect(x, 16, 134, 85, n === 2 ? '#ffcd9b' : '#f8cb86')
    for (let i = 0; i < 15; i++) {
      const y = 31 + ((i * 19) % 28)
      rect(x + 9 * i, y, 9, 47, n === 2 ? '#84657c' : '#467060')
      if (n === 6) rect(x + 9 * i - 3, y + 6, 10, 27, '#689052')
      else for (let j = 0; j < 4; j++) rect(x + 9 * i + 3, y + 4 + j * 7, 3, 3, gold)
    }
    rect(x, 69, 134, 27, n === 2 ? '#477896' : '#80a679')
    if (n === 2) {
      for (let i = 0; i < 36; i++) rect(x + ((i * 23) % 123), 69 + ((i * 7) % 23), 4 + (i % 7), 1, '#a4cdcc')
      rect(x + 20, 73, 43, 6, ink)
      rect(x + 25, 76, 33, 5, '#c24c40')
      rect(x + 40, 39, 2, 35, ink)
      for (let j = 0; j < 13; j++) rect(x + 42, 42 + j * 2, 2 * j, 2, frost)
      for (let j = 0; j < 8; j++) rect(x + 38 - 2 * j, 52 + j * 2, 2 * j, 2, gold)
    } else {
      rect(x + 42, 83, 56, 6, ink)
      rect(x + 47, 89, 46, 5, '#866675')
      rect(x + 45, 82, 50, 4, '#b3d5cf')
      rect(x + 65, 62, 10, 20, '#5e657b')
      for (let i = -19; i <= 19; i += 2) rect(x + 70 + i, 49 + (i * i) / 12, 2, 4, '#c4f4f4')
      rect(x + 68, 45, 4, 19, '#bbe7ee')
    }
    rect(x, 94, 134, 7, ink)
    rect(x, 94, 134, 2, '#efe5c2')
    for (let i = 0; i < 11; i++) rect(x + 2 + i * 13, 82, 2, 14, ink)
    rect(x, 81, 134, 2, ink)
  } else if (n === 3 || n === 8) {
    for (let j = 0; j < 12; j++) {
      const u = x + j * 11
      const tone = j % 2 ? '#ffe5ae' : n === 3 ? '#ac3859' : '#45789c'
      rect(u, 66, 11, 14, ink)
      rect(u, 66, 11, 10, tone)
      rect(u + 1, 76, 9, 3, tone)
      if (n === 3) rect(u, 91, 10, 7, j % 2 ? '#eb9558' : '#8ca85d')
    }
    if (n === 8)
      for (let j = 0; j < 21; j++) {
        const u = -429 + j * 17,
          y = 26 + Math.sin(j * 0.5) * 7
        rect(u, y, 17, 1, ink)
        for (let i = 0; i < 9; i++)
          rect(u + 2 + i / 2, y + i, 10 - i, 1, ['#da5163', '#ffe282', '#68c5ad'][j % 3]!)
      }
    sign(n === 3 ? 'РЫНОК' : 'ЯРМАРКА', x + 18, 47, 94, '#943158')
  } else if (n !== 1) {
    const glass = n === 5,
      rail = n === 7
    rect(x, 14, 134, 86, ink)
    for (let j = 0; j < 7; j++) {
      const u = x + 3 + j * 18
      rect(u, 17, 16, 79, glass ? '#4b7f99' : '#665576')
      for (let k = 0; k < 4; k++) {
        rect(u, 18 + k * 20, 16, 15, glass ? '#76a7b3' : (k + j) % 4 ? '#474667' : gold)
        rect(u, 18 + k * 20, 2, 14, '#efe7cb77')
      }
    }
    if (rail) {
      rect(x - 65, 34, 252, 11, ink)
      rect(x - 65, 34, 252, 3, '#9b909c')
      for (let i = 0; i < 4; i++) {
        rect(x - 54 + i * 75, 44, 9, 56, '#424356')
        rect(x - 53 + i * 75, 44, 3, 56, '#867787')
      }
      for (let i = 0; i < 4; i++) {
        const u = x - 63 + i * 62
        rect(u, 15, 60, 19, '#c4bac1')
        rect(u, 28, 60, 3, '#c32242')
        for (let j = 0; j < 5; j++) rect(u + 4 + j * 11, 18, 8, 7, '#343c5c')
      }
    }
    sign(
      glass ? 'ДЕЛОВОЙ ЦЕНТР' : rail ? 'ВИАДУК' : 'ПАРК № 42',
      x + 12,
      49,
      108,
      glass ? '#1a585d' : '#394861'
    )
    rect(x + 44, 65, 46, 36, ink)
    for (const u of [x + 47, x + 69]) {
      rect(u, 68, 18, 31, '#645074')
      rect(u + 2, 70, 14, 20, glass ? '#96bdcc' : '#ce744d')
      rect(u + 4, 72, 3, 18, '#fff5b579')
    }
  }
  if (n === 4) {
    rect(x + 8, 78, 116, 22, ink)
    rect(x + 10, 79, 112, 12, '#cee5cc')
    rect(x + 10, 91, 112, 7, '#3e967f')
    for (let i = 0; i < 8; i++) rect(x + 13 + i * 14, 81, 10, 8, '#283953')
    for (const u of [x + 22, x + 103]) {
      rect(u, 94, 9, 7, ink)
      rect(u + 2, 95, 5, 3, '#abaabb')
    }
  }
  if (n === 1) {
    rect(x + 6, 91, 81, 8, ink)
    for (let i = 0; i < 6; i++) rect(x + 7 + i * 14, 79, 10, 18, i % 2 ? '#966248' : '#bb7252')
    rect(x + 5, 84, 83, 3, '#ffe09a')
  }
  if (n === 5) for (let j = 0; j < 12; j++) rect(x + 5 + j * 3, 45 - j * 2, 4, 10, '#bfefff55')
  if (winter) rect(x, 99, 134, 3, frost)
}
export function outdoorsLight(b: Brush, r: Run, t: number) {
  const { rect } = b
  const s = season(r.dayId),
    weather = asForecast(r),
    view = camera(r)
  const winter = s === 'Зима',
    autumn = s === 'Осень'
  const palettes = winter
    ? ['#394c65', '#7c9aaf', frost]
    : autumn
      ? ['#883d37', '#db6830', '#ffb43f']
      : s === 'Весна'
        ? ['#854668', '#e68494', '#ffd7c7']
        : ['#235753', '#499264', '#9ed666']
  if (view < 0) district(b, r)
  if (r.zone !== 'bus')
    for (const x of [-352, -125, 31, 415]) {
      if (x < view - 23 || x > view + 471) continue
      rect(x - 17, 100, 38, 4, '#341d3a66')
      rect(x - 4, 56, 7, 46, ink)
      rect(x - 3, 58, 4, 41, '#8e5945')
      for (const dir of [-1, 1]) for (let i = 0; i < 11; i++) rect(x + dir * i, 80 - i, 3, 4, '#663940')
      for (const [a, y, w] of [
        [-21, 57, 21],
        [0, 53, 21],
        [-13, 39, 26],
        [-15, 60, 24]
      ] as const) {
        rect(x + a - 2, y + 4, w + 4, 13, palettes[0]!)
        rect(x + a, y, w, 16, palettes[1]!)
        rect(x + a + 3, y - 3, w - 7, 7, palettes[2]!)
        rect(x + a + 2, y + 4, 5, 4, palettes[2]!)
        rect(x + a + w - 6, y + 11, 6, 5, palettes[0]!)
      }
    }
  if (winter) {
    for (const [x, w] of [
      [-448, 610],
      [272, 176]
    ] as const) {
      rect(x, 154, w, 6, '#bdd4e0')
      rect(x, 153, w, 3, frost)
      rect(x, 102, w, 50, '#d7eaff50')
    }
    for (let i = 0; i < 38; i++) {
      const x = view + ((i * 71) % 448)
      const world = Math.floor(x / 26) * 26
      if (world < 148 || world > 265) rect(world, 150 + Math.abs(world % 3), 17, 4, frost)
    }
  }
  // Дальний слой облаков отстаёт от фасадов. Координаты не участвуют в столкновениях.
  for (let i = 0; i < 5; i++) {
    const x = view + ((i * 141 + 601 - Math.round(view * 0.22)) % 600) - 80
    const y = 6 + ((i * 7) % 11)
    rect(x, y, 52, 3, '#fff2dc4f')
    rect(x + 10, y - 4, 24, 4, '#fff4c952')
  }
  if (weather === 'Туман') {
    rect(view, 0, 448, 100, '#d6ecf061')
    rect(view, 88, 448, 21, '#f1ebe855')
    for (let j = 0; j < 7; j++) rect(view + ((j * 111 + t * 0.13) % 606) - 158, 36 + j * 9, 158, 5, '#f6eddc2d')
  } else if (winter) rect(view, 0, 448, 158, '#718cdb3a')
  else if (autumn) rect(view, 0, 448, 160, '#c64c2019')
}
export function particles({ rect }: Brush, r: Run, t: number) {
  const snow = asForecast(r) === 'Снег'
  if (!snow && asForecast(r) !== 'Ветер') return
  for (let j = 0; j < (snow ? 92 : 28); j++) {
    const speed = 0.4 + (j % 5) * 0.11
    const y = ((j * 31 + j * j * 17 + t * speed) % 213) - 5
    const x =
      ((j * 117 + j * j * 31 + 500 + t * speed * (snow ? 0.34 : 2.1) + Math.sin(y * 0.08) * 5) % 460) - 6
    if (snow) rect(x, y, j % 6 ? 1 : 2, j % 6 ? 1 : 2, j % 3 ? '#ffffffb5' : frost)
    else {
      const tone = season(r.dayId) === 'Осень' ? '#ffae46' : '#d6ed9d'
      rect(x, y, 3, 1, tone)
      rect(x + 1, y + 1, 2, 1, '#ad623e')
    }
  }
}
