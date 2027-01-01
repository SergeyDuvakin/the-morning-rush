import { brush, type Brush } from './art'
const ink = '#1b1b32'
// Общая рама, карман створок и свет от платформы у обеих дверей.
const doorLayers = new Map<string, HTMLCanvasElement>()
export function panels(b: Brush, x: number, progress: number, signal: string, paint = '#a5afbf') {
  if (progress !== 0 && progress !== 1) return doorFrame(b, x, progress, signal, paint)
  const key = progress + signal + paint
  let layer = doorLayers.get(key)
  if (!layer) {
    layer = document.createElement('canvas')
    layer.width = 44
    layer.height = 68
    const base = brush(layer.getContext('2d')!)
    base.c.translate(0, -46)
    doorFrame(base, 22, progress, signal, paint)
    doorLayers.set(key, layer)
  }
  b.c.drawImage(layer, x - 22, 46)
}
function doorFrame(b: Brush, x: number, progress: number, signal: string, paint: string) {
  const { rect } = b
  rect(x - 19, 46, 38, 54, ink)
  rect(x - 18, 47, 36, 51, '#545872')
  rect(x - 16, 49, 32, 49, ink)
  rect(x - 18, 46, 36, 2, signal)
  rect(x - 16, 98, 32, 2, signal)
  if (progress > 0) {
    rect(x - 14, 51, 28, 46, '#ffc980')
    rect(x - 13, 55, 26, 17, '#ffe8a6')
    rect(x - 14, 73, 28, 3, '#a04a47')
    rect(x - 14, 82, 28, 15, '#c69577')
    for (let i = 0; i < 3; i++) rect(x - 14, 87 + 4 * i, 28, 1, '#875969')
    for (let i = 0; i < 13; i++)
      rect(x - 14 * progress - i * 0.4, 100 + i, 28 * progress + i * 0.8, 1, '#ffe49040')
  }
  const gap = Math.round(progress * 14)
  for (const d of [-1, 1]) {
    const left = d === -1 ? x - 15 : x + gap
    const width = 15 - gap
    b.c.save()
    b.c.beginPath()
    b.c.rect(left, 49, width, 48)
    b.c.clip()
    const u = d === -1 ? left - gap : left
    rect(u, 50, 15, 47, paint)
    rect(u + 1, 51, 13, 1, '#e1e3e3')
    rect(u + 2, 54, 11, 14, ink)
    rect(u + 3, 55, 9, 12, '#293048')
    for (let j = 0; j < 5; j++) rect(u + 4 + j, 60 - j, 2, 1, '#bfc9d3')
    rect(u + 2, 70, 11, 22, '#20233a25')
    rect(u + (d < 0 ? 14 : 0), 49, 1, 48, ink)
    rect(u, 94, 15, 3, '#535369')
    b.c.restore()
  }
}
