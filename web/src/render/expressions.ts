import type { Run, Passenger } from '../sim/model'
import { frame, type Frame, type Brush } from './art'

type Mood = 'angry' | 'surprised'
export function reaction(r: Run, a: Passenger): Mood | undefined {
  const voice = r.extra.speaker
  if (voice?.id === a.id && voice.until > r.tick) {
    if (voice.line < 5) return 'angry'
    if (voice.line === 5) return 'surprised'
  }
  return a.told ? 'surprised' : undefined
}
// Локальные границы глаз, бровей и рта на листе ch. Центр отражается вместе с корпусом.
const masks = new Map<string, Frame>()
export function expression(b: Brush, name: string, mood: Mood, x: number, y: number, left: boolean) {
  const key = name + '_' + mood
  let mask = masks.get(key)
  const top = name === 'baba' ? 16 : name === 'promo' ? 15 : name === 'colleague' ? 14 : 13
  const offset = name === 'colleague' ? 14 : name === 'promo' ? 16 : 15
  if (!mask) {
    const source = frame('ch', key)
    mask = {
      ...source,
      x: source.x + offset,
      y: source.y + top,
      w: name === 'promo' ? 5 : name === 'colleague' || name === 'baba' ? 6 : 5,
      h: name === 'promo' ? 6 : 7
    }
    masks.set(key, mask)
  }
  b.drawFrame(mask, x + (left ? 16 - offset - mask.w : offset - 16), y - 44 + top, left)
}
export function frontExpression(b: Brush, mood: Mood, x: number, y: number) {
  const ink = '#170f22'
  if (mood === 'angry') {
    b.rect(x - 4, y - 2, 2, 1, ink)
    b.rect(x + 2, y - 2, 2, 1, ink)
    b.rect(x - 2, y - 1, 1, 1, ink)
    b.rect(x + 1, y - 1, 1, 1, ink)
    b.rect(x - 2, y + 3, 4, 1, ink)
  } else {
    b.rect(x - 4, y - 2, 3, 1, ink)
    b.rect(x + 1, y - 2, 3, 1, ink)
    b.rect(x - 1, y + 2, 2, 2, ink)
  }
}
