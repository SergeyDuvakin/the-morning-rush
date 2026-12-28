import { lettering } from './letters'
type Sheet = {
  mirror?: HTMLCanvasElement
  url: string
  map: Record<string, [number, number, number, number]>
  img: HTMLImageElement
}
const sheets: Record<string, Sheet> = {}
export async function loadArt() {
  const response = await fetch('./art/frames.json')
  if (!response.ok) throw Error('Нет описания кадров')
  const data: Record<string, Sheet> = await response.json()
  await Promise.all(
    Object.entries(data).map(async ([name, s]) => {
      const img = new Image()
      img.src = './' + s.url
      await img.decode()
      sheets[name] = { ...s, img }
    })
  )
}
export function frame(sheet: string, key: string) {
  const s = sheets[sheet],
    b = s?.map[key]
  if (!s || !b) throw Error('Неизвестный кадр ' + key)
  return { img: s.img, x: b[0], y: b[1], w: b[2], h: b[3] }
}
export function portrait(hero: string, pose = 'idle_0') {
  const f = frame('heroes', hero + '_' + pose)
  return '<span class="portrait" style="background-position:-' + f.x + 'px -' + f.y + 'px"></span>'
}
export function brush(c: CanvasRenderingContext2D) {
  c.imageSmoothingEnabled = false
  function rect(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function draw(sheet: string, key: string, x: number, y: number, flip = false, scale = 1) {
    const f = frame(sheet, key)
    x = Math.round(x)
    y = Math.round(y)
    if (flip && sheet === 'ch' && scale === 1) {
      const src = sheets[sheet]!
      if (!src.mirror) {
        const surface = (src.mirror = document.createElement('canvas'))
        surface.width = f.img.width
        surface.height = f.img.height
        const ctx = surface.getContext('2d')!
        ctx.translate(surface.width, 0)
        ctx.scale(-1, 1)
        ctx.drawImage(f.img, 0, 0)
      }
      c.drawImage(src.mirror, src.mirror.width - f.x - f.w, f.y, f.w, f.h, x, y, f.w, f.h)
      return
    }
    if (flip) {
      c.save()
      c.translate(x + f.w * scale, y)
      c.scale(-1, 1)
      x = y = 0
    }
    c.drawImage(f.img, f.x, f.y, f.w, f.h, x, y, f.w * scale, f.h * scale)
    if (flip) c.restore()
  }
  function sign(text: string, x: number, y: number, w: number, color = '#17243a', fg = '#fff6db') {
    rect(x - 1, y - 1, w + 2, 15, '#101522')
    rect(x, y, w, 12, color)
    lettering(c, text, x + 2, y + 2, w - 4, fg)
  }
  return { c, draw, sign, rect }
}
export type Brush = ReturnType<typeof brush>
