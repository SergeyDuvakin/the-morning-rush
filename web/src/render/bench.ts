import { type Run, seat, pole } from '../sim/model'
import { ready } from '../sim/goals'
import { type Brush, frame, brush } from './art'

const ink = '#1c1c37',
  mint = '#7fffc1'
// У сидящего пассажира колени вынесены вперёд, ступни опущены ниже края подушки.
function rider({ rect, c }: Brush, x: number, name: string) {
  const f = frame('ch', name + '_idle_0')
  c.drawImage(f.img, f.x, f.y, 32, 34, x - 16, 67, 32, 34)
  for (const i of [-6, 1]) {
    rect(x + i, 96, 7, 13, ink)
    rect(x + i + 1, 97, 5, 8, '#465078')
    rect(x + i + 1, 97, 5, 2, '#8485a0')
    rect(x + i, 106, 8, 4, ink)
    rect(x + i, 109, 8, 1, '#b3a5a1')
  }
}

const benchLayers = new Map<string, HTMLCanvasElement>()
export function seating(b: Brush, r: Run, active = false) {
  const free = active && ready(r) && r.comfort !== 3 && r.mode !== 'quick'
  const leaving = active && r.elapsed >= 330 && r.elapsed < 360 && r.mode !== 'quick'
  const center = free
    ? 'empty'
    : leaving || (active && r.comfort === 3)
      ? 'vacant'
      : r.seatGiven && active
        ? r.extra.offer?.accepted != null && r.tick - r.extra.offer.accepted < 26
          ? 'vacant'
          : 'baba'
        : 'seed'
  let layer = benchLayers.get(center)
  if (!layer) {
    layer = document.createElement('canvas')
    layer.width = 448
    layer.height = 72
    const base = brush(layer.getContext('2d')!)
    base.c.translate(0, -47)
    seats(base, center)
    benchLayers.set(center, layer)
  }
  b.c.drawImage(layer, 0, 47)
  if (leaving) {
    const progress = (r.elapsed - 330) / 30
    b.draw(
      'ch',
      'seed_walk_' + (Math.floor(r.elapsed / 8) % 4),
      seat.x - 16 + progress * 24,
      67 + progress * 22
    )
  }
}
function seats(b: Brush, middle: string) {
  const { rect } = b
  for (const [x, person] of [
    [35, 'guard'],
    [60, 'nastya'],
    [190, 'ctrlF'],
    [seat.x, middle],
    [240, 'colleague'],
    [387, 'smoker'],
    [412, 'promo']
  ] as const) {
    const center = x === seat.x
    const empty = center && middle === 'empty'
    rect(x - 12, 73, 25, 32, ink)
    rect(x - 11, 74, 23, 17, empty ? '#169476' : '#555893')
    rect(x - 10, 74, 21, 2, empty ? mint : '#aba7df')
    rect(x - 10, 78, 2, 11, '#ffffff27')
    rect(x - 10, 91, 21, 2, '#33344f')
    rect(x - 11, 93, 23, 6, empty ? '#37c59d' : '#7e7ec3')
    rect(x - 11, 93, 23, 2, empty ? mint : '#c8c0eb')
    rect(x - 10, 100, 21, 3, '#45405c')
    rect(x - 11, 105, 24, 4, '#201e355e')
    if (!empty && person !== 'vacant') rider(b, x, person)
  }
  for (const x of [22, 73, 177, 253, 374, 425]) {
    rect(x - 1, 86, 3, 18, ink)
    rect(x, 87, 1, 13, '#e1c4aa')
  }
  rect(pole.x + 9, 47, 4, 71, ink)
  rect(pole.x + 10, 47, 2, 69, '#ffb937')
  rect(pole.x + 10, 48, 1, 68, '#ffe595')
  rect(pole.x + 7, 116, 8, 2, ink)
}

export function grip({ rect }: Brush, x: number, y: number, hero: Run['hero']) {
  y += hero === 'tima' ? 6 : hero === 'kostya' || hero === 'baba' ? 3 : 1
  rect(x + 5, y - 24, 9, 6, ink)
  rect(x + 6, y - 23, 7, 3, '#f9b388')
  rect(
    x + 5,
    y - 23,
    4,
    4,
    {
      serega: '#714590',
      baba: '#c9517c',
      gena: '#d93038',
      tima: '#4986bd',
      kostya: '#58637d',
      rustam: '#bf3764',
      lena: '#eee3d7',
      varya: '#f0b635'
    }[hero]
  )
  rect(x + 10, y - 25, 5, 4, ink)
  rect(x + 11, y - 24, 3, 3, '#ffe0a2')
}
export function seatedFeet({ rect }: Brush, x: number, y: number, hero: Run['hero']) {
  const tint =
    hero === 'lena' ? '#9a4240' : hero === 'gena' ? '#39458a' : hero === 'baba' ? '#593654' : '#353559'
  const knee = hero === 'tima' ? y - 7 : y - 10
  for (const u of [x - 4, x + 3]) {
    rect(u, knee, 6, 9, ink)
    rect(u + 1, knee + 1, 4, 5, tint)
    rect(u + 1, knee + 1, 4, 1, '#bfc4db66')
    rect(u, knee + 7, 7, 3, ink)
    rect(u + 1, knee + 9, 6, 1, hero === 'lena' ? '#ea6b48' : '#e2d6c6')
  }
}
