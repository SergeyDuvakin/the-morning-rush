import { type Run, seat, pole } from '../sim/model'
import { spriteName, type HeroId } from '../content/catalog'
import { stride, phase, styles } from './gait'
import { baggage } from './baggage'
import { fit } from './wardrobe'
import { ready } from '../sim/goals'
import { type Brush, type Frame, frame, brush } from './art'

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
    stride(b, 'seed', seat.x + progress * 24, 111 + progress * 22, false, phase(progress * 32, true))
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

// Положение сустава в исходнике, высота хвата от строки глаз, ширина руки,
// начало коленей и подвижная часть предмета на коленях (x, y, w, h).
type Support = {
  shoulder: number
  reach: number
  width: number
  cut: number
  lap?: readonly [number, number, number, number]
}
const support: Record<HeroId, Support> = {
  serega: { shoulder: 4, reach: 3, width: 3, cut: 37 },
  baba: { shoulder: 4, reach: 6, width: 3, cut: 39, lap: [13, 39, 7, 7] },
  varya: { shoulder: 4, reach: 4, width: 3, cut: 37 },
  rustam: { shoulder: 5, reach: 3, width: 3, cut: 37 },
  lena: { shoulder: 4, reach: 5, width: 3, cut: 38, lap: [14, 38, 5, 3] },
  gena: { shoulder: 6, reach: 2, width: 5, cut: 37, lap: [14, 37, 5, 2] },
  kostya: { shoulder: 5, reach: 4, width: 3, cut: 37, lap: [11, 37, 10, 4] },
  tima: { shoulder: 3, reach: 5, width: 2, cut: 40 }
}
// Корпус с открытым ноутбуком занимает место кисти на поручне.
// У Кости используем фронтальный хват из той же позы, что на коленях.
export function grip({ rect, c, drawFrame }: Brush, x: number, y: number, hero: HeroId, source: Frame) {
  if (hero === 'kostya') {
    const f = frame('heroes', spriteName(hero) + '_sit_0')
    c.drawImage(f.img, f.x, f.y + 6, 32, 35, x - 16, y - 44, 32, 35)
    c.drawImage(source.img, source.x, source.y + 35, 32, 9, x - 16, y - 9, 32, 9)
  } else drawFrame(source, x - 16, y - 44)
  const actor = fit[hero],
    pose = support[hero]
  const shoulder = y - 44 + actor.eyes + 8
  const palm = shoulder - 8 + pose.reach
  const elbow = x + 8,
    h = pose.width,
    start = x + pose.shoulder
  // Плечо опускается к локтю. Кисть огибает трубу в x + 10 независимо от роста.
  rect(start - 1, shoulder - 2, elbow - start + 4, h + 2, ink)
  rect(elbow - 1, palm, h + 2, shoulder - palm + h + 1, ink)
  rect(start, shoulder - 1, elbow - start + 2, h, actor.sleeve)
  rect(elbow, palm + 1, h, shoulder - palm + h - 1, actor.sleeve)
  rect(elbow, shoulder + h - 2, h, 1, '#291e394d')
  rect(x + 8, palm - 2, 6, 6, ink)
  rect(x + 9, palm - 1, 4, 4, actor.skin)
  rect(x + 11, palm + 1, 2, 1, '#955f48')
  rect(x + 9, palm - 1, 1, 2, '#fff0c8')
}
export function seated({ rect, c }: Brush, x: number, y: number, hero: HeroId) {
  const name = spriteName(hero),
    f = frame('heroes', name + '_sit_0')
  const { cut, lap } = support[hero]
  const top = y - 51
  c.drawImage(f.img, f.x, f.y, 32, cut, x - 16, top, 32, cut)
  const [, shadow, light, sole] = styles[name]!
  const knee = top + cut - 1
  const soleY = y - (hero === 'tima' ? 4 : hero === 'baba' ? 5 : 3)
  for (let foot = 0; foot < 2; foot++) {
    const u = x - 6 + foot * 7
    rect(u, knee, 7, soleY - knee, ink)
    rect(u + 1, knee + 1, 5, soleY - knee - 3, shadow)
    rect(u + 1, knee + 1, 5, 2, light)
    rect(u + 1, knee + 1, 4, 1, '#ffffff33')
    rect(u, soleY - 3, 8, 3, ink)
    rect(u + 1, soleY - 2, 6, 1, shadow)
    rect(u + 1, soleY - 1, 6, 1, sole)
  }
  if (hero === 'tima') {
    baggage(c, hero, x, knee + 1)
  } else if (lap) {
    const [u, v, w, h] = lap
    c.drawImage(f.img, f.x + u, f.y + v, w, h, x - 16 + u, top + v, w, h)
  }
}
