import { spriteName, type HeroId } from '../content/catalog'
import { frame, type Frame } from './art'

// Маски штатных вещей в исходных кадрах 32 × 46. Каждая строка задаёт левый
// и правый край, поэтому в переносимый предмет не попадают брюки и рукава.
// Точка хвата (x, y) переходит вместе с кистью, в том числе при смене ракурса.
type Grip = { x: number; y: number; top: number; spans: readonly (readonly [number, number])[] }
const grip: Partial<Record<HeroId, Grip>> = {
  baba: {
    x: 16,
    y: 34,
    top: 34,
    spans: [
      [15, 16],
      [14, 16],
      [13, 18],
      [14, 17],
      [13, 19],
      [13, 19],
      [13, 19],
      [14, 18],
      [15, 17]
    ]
  },
  tima: {
    x: 16,
    y: 37,
    top: 37,
    spans: [
      [14, 18],
      [14, 18],
      [15, 18],
      [14, 18],
      [14, 18],
      [14, 18],
      [14, 18],
      [15, 17]
    ]
  },
  gena: {
    x: 16,
    y: 31,
    top: 25,
    spans: [
      [15, 17],
      [14, 18],
      [14, 18],
      [14, 18],
      [14, 18],
      [14, 18],
      [15, 17]
    ]
  },
  lena: {
    x: 16,
    y: 31,
    top: 28,
    spans: [
      [15, 17],
      [14, 18],
      [14, 18],
      [14, 18],
      [14, 18],
      [14, 18],
      [15, 17]
    ]
  },
  kostya: {
    x: 18,
    y: 27,
    top: 20,
    spans: [
      [21, 27],
      [20, 28],
      [20, 28],
      [19, 27],
      [19, 27],
      [18, 26],
      [17, 27],
      [16, 26],
      [16, 26],
      [17, 25]
    ]
  }
}
// Один пиксель просвета под сумкой. При дыхании запястье сгибается, подол
// и ступни остаются на месте. Не обрезаем нижнюю часть исходной вещи.
const standing = new WeakMap<Frame, Frame>()
export function standingFrame(f: Frame, id: HeroId, lift: number) {
  const prop = grip[id]
  if (!prop || prop.top + prop.spans.length + lift <= 44) return f
  const cached = standing.get(f)
  if (cached) return cached
  const img = document.createElement('canvas')
  img.width = f.w
  img.height = f.h
  const c = img.getContext('2d')!
  const start = prop.top + lift
  c.drawImage(f.img, f.x, f.y, f.w, start, 0, 0, f.w, start)
  for (let i = 0; i < prop.spans.length; i++) {
    const [left, right] = prop.spans[i]!
    const y = start + i
    c.drawImage(f.img, f.x, f.y + y, left, 1, 0, y, left, 1)
    const w = f.w - right - 1
    c.drawImage(f.img, f.x + right + 1, f.y + y, w, 1, right + 1, y, w, 1)
  }
  baggage(c, id, prop.x, prop.y + 43 - prop.top - prop.spans.length)
  const result = { img, x: 0, y: 0, w: f.w, h: f.h }
  standing.set(f, result)
  return result
}
export function baggage(c: CanvasRenderingContext2D, id: HeroId, x: number, y: number) {
  const prop = grip[id]
  if (!prop) return
  const f = frame('heroes', spriteName(id) + '_idle_0')
  for (let i = 0; i < prop.spans.length; i++) {
    const [left, right] = prop.spans[i]!
    const w = right - left + 1
    c.drawImage(f.img, f.x + left, f.y + prop.top + i, w, 1, x + left - prop.x, y + prop.top + i - prop.y, w, 1)
  }
}
