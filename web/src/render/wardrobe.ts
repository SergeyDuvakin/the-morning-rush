import type { Brush } from './art'
import type { Passenger, Run } from '../sim/model'
import { season } from '../sim/timetable'
import type { HeroId } from '../content/catalog'

const ink = '#201a32'
const colors = ['#ee6257', '#4bcabd', '#ffbe54', '#7eb8ed'] as const
const wave = [0, -1, -1, 0, 1, 1, 0, 0]
const swing = [-1, -1, 0, 1, 1, 1, 0, -1]
type Fit = { eyes: number; hat: number; offset: number; sleeve: string; skin: string }
// Строка глаз и точка посадки головного убора в исходном кадре. Варе оставляем наушники.
export const fit: Record<HeroId, Fit> = {
  serega: { eyes: 15, hat: 9, offset: 0, sleeve: '#7a4fbf', skin: '#f2b48a' },
  baba: { eyes: 18, hat: 11, offset: 0, sleeve: '#e87aa8', skin: '#ffd0a8' },
  varya: { eyes: 15, hat: 9, offset: 1, sleeve: '#ffd23f', skin: '#ffd0a8' },
  rustam: { eyes: 15, hat: 9, offset: 1, sleeve: '#ff4fa3', skin: '#a8714a' },
  lena: { eyes: 15, hat: 9, offset: 0, sleeve: '#fffaf0', skin: '#ffd0a8' },
  gena: { eyes: 15, hat: 10, offset: 0, sleeve: '#ff4a4a', skin: '#f2b48a' },
  kostya: { eyes: 15, hat: 9, offset: 0, sleeve: '#7e8494', skin: '#ffd0a8' },
  tima: { eyes: 21, hat: 14, offset: 0, sleeve: '#6aa8e8', skin: '#f2b48a' }
}
export function bob(phase: number) {
  return phase < 0 ? 0 : -((phase >> 1) & 1)
}
export function scarf(
  { rect }: Brush,
  x: number,
  y: number,
  d: number,
  tone: string,
  phase: number,
  fast: boolean,
  light = false
) {
  // y — линия воротника. Свободный конец идёт за плечом, у сидящего свисает вдоль куртки.
  const trail = phase < 0 ? 0 : fast ? 8 : 4
  const flutter = phase < 0 ? 0 : wave[phase]!
  if (!light) {
    const knot = x - 4 * d
    for (let i = 3; i >= 0; i--) {
      const u = knot - d * Math.round((trail * i) / 3)
      const v = y + 1 + i * (fast ? 1 : 2) + (i >= 2 ? flutter : 0) + (i === 3 && fast ? 1 : 0)
      rect(u - 2, v, 5, 4, ink)
      rect(u - 1, v, 3, 3, tone)
      if (i === 3) rect(u - 1, v + 2, 3, 1, '#ffe0ae')
    }
  }
  rect(x - 6, y, 12, light ? 3 : 4, ink)
  rect(x - 5, y, 10, light ? 2 : 3, tone)
  rect(x - 4, y, 7, 1, '#fff6db88')
  if (!light) {
    rect(x - 4 * d - 1, y + 1, 3, 3, tone)
    rect(x - 4 * d - 1, y + 3, 3, 1, '#42224666')
  }
}
export function seasonal(
  b: Brush,
  r: Run,
  x: number,
  y: number,
  d: number,
  id: number,
  phase: number,
  fast = false
) {
  const time = season(r.dayId)
  if (time === 'Лето') return
  const tone = colors[id % 4]!
  scarf(b, x, y, d, tone, phase, fast, time === 'Весна')
  if (time === 'Зима') {
    b.rect(x - 4, y + 5, 1, 2, '#efe0b3')
    b.rect(x - 4, y + 8, 1, 1, '#efe0b3')
  }
}
const sleeve = ['', '', '#ee8537', '', '', '#4a4752', '#c09232', '#5f7a3f']
const shade = ['', '', '#ffd0a8', '', '', '#d49368', '#ffd0a8', '#e5ad87']
export function luggage({ rect }: Brush, a: Passenger, x: number, y: number, d: number, phase: number) {
  const coat = sleeve[a.kind]
  if (!coat || a.id % 3 !== 0) return
  const owner = x - 4 * d
  const u = owner - d * (4 + (phase < 0 ? 0 : swing[phase]!))
  const v = y - 15 + (phase < 0 ? 0 : wave[phase]!)
  // Кисть и дужка следуют за локтем. Центр тяжести слегка отстаёт при шаге.
  const handle = u + (phase < 0 ? 0 : d * wave[phase]!)
  rect(u - 2, v, 5, 5, ink)
  rect(u - 1, v + 1, 3, 3, '#caa682')
  if (a.kind === 2) {
    // Небольшая касса контролёра с латунными уголками.
    rect(handle - 4, v + 3, 9, 8, ink)
    rect(handle - 3, v + 4, 7, 6, '#35538b')
    rect(handle - 3, v + 5, 7, 1, '#ffb34e')
    rect(handle - 1, v + 5, 3, 2, '#ffdf97')
  } else if (a.kind === 5) {
    rect(handle - 6, v + 3, 13, 9, ink)
    rect(handle - 5, v + 4, 11, 7, '#37405c')
    rect(handle - 5, v + 5, 11, 1, '#717a95')
    for (let i = -3; i <= 3; i += 6) rect(handle + i - 1, v + 5, 2, 2, '#c3cdd6')
  } else if (a.kind === 7) {
    // Холщовая сумка с боковой складкой.
    rect(handle - 4, v + 3, 9, 11, ink)
    rect(handle - 3, v + 4, 7, 9, '#bc885c')
    rect(handle - 2 * d - 1, v + 4, 2, 9, '#91604a')
    rect(handle - 1, v + 6, 3, 3, '#ffedb9')
  } else {
    rect(handle - 5, v + 3, 11, 10, ink)
    rect(handle - 4, v + 4, 9, 8, '#965136')
    rect(handle - 4, v + 5, 9, 2, '#d7ad86')
    rect(handle - 1, v + 6, 2, 3, '#ffda88')
  }
  rect(owner - 2, v - 5, 4, 5, ink)
  rect(owner - 1, v - 5, 2, 4, coat)
  const left = Math.min(owner, u)
  rect(left - 1, v - 2, Math.abs(owner - u) + 3, 4, ink)
  rect(left, v - 1, Math.abs(owner - u) + 1, 2, coat)
  rect(u - 1, v - 1, 3, 3, shade[a.kind]!)
}
