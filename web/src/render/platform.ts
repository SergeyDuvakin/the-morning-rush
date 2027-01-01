import { brush, type Brush } from './art'
import { gallery, type Hall } from './gallery'
import { tracks } from './depth'
import { frost, rooftop, type Season } from './season'

// Кэш одной неподвижной декорации. Поезд, пассажиры и снегопад идут отдельными слоями.
const steel = '#272944'
function ring({ rect }: Brush, s: Season) {
  for (let x = -32; x < 448; x += 128) {
    rect(x + 1, 31, 9, 55, steel)
    rect(x + 2, 33, 3, 52, '#608495')
    rect(x + 7, 35, 2, 49, '#40516f')
    for (let j = 0; j < 32; j++) {
      const u = x + 4 * j
      const v = Math.floor(11 * ((j - 16) / 16) ** 2)
      rect(u, 26 + v, 4, 11, steel)
      rect(u, 27 + v, 4, 4, '#498696')
      rect(u, 27 + v, 4, 1, s === 'Зима' ? frost : '#94d3cf')
      rect(u, 31 + v, 4, 4, j % 4 === 0 ? '#364664' : '#72abad')
      if (j % 8 === 1) rect(u, 32 + v, 3, 3, '#b3e4d7')
      if (j < 5 || j > 26) rect(u, 36 + v, 4, Math.abs(16 - j) - 10, '#374969')
    }
    rect(x + 42, 37, 43, 3, '#37354e')
    rect(x + 43, 38, 41, 1, '#fff5b4')
  }
}
function suburban({ rect }: Brush, s: Season) {
  for (let x = -12; x < 448; x += 96) {
    rect(x, 48, 70, 37, '#783e51')
    rect(x + 2, 52, 66, 33, '#b16355')
    rect(x, 46, 71, 5, steel)
    rect(x + 1, 47, 69, 2, '#de9577')
    rooftop(rect, s, x, 46, 71)
    for (let i = 0; i < 3; i++) {
      const u = x + 6 + 21 * i
      rect(u, 57, 15, 22, steel)
      rect(u + 2, 54, 11, 5, steel)
      rect(u + 2, 60, 11, 17, '#ffca85')
      rect(u + 3, 56, 9, 3, '#ffe7a7')
      rect(u + 7, 58, 1, 20, '#73384b')
      rect(u - 1, 77, 17, 2, '#e5ad84')
    }
    rect(x + 76, 25, 5, 62, steel)
    rect(x + 77, 28, 2, 56, '#ac8c7c')
    rect(x + 56, 27, 40, 3, steel)
    for (let i = 0; i < 12; i++) {
      rect(x + 65 + i, 29 + i, 2, 2, steel)
      rect(x + 76 + i * 8, 31 + Math.round(4 * Math.sin((i * Math.PI) / 12)), 8, 1, '#38384b')
    }
    rect(x + 58, 30, 7, 5, steel)
    rect(x + 59, 31, 5, 3, '#ffdf9a')
    rect(x + 53, 35, 18, 4, '#ffcf6828')
  }
}
let cached: { zone: string; s: Season; rain: boolean; image: HTMLCanvasElement } | undefined
export function stationBackdrop(b: Brush, s: Season, zone: 'mcd' | 'mck' | Hall, rain: boolean) {
  if (!cached || cached.zone !== zone || cached.s !== s || cached.rain !== rain) {
    const image = cached?.image ?? document.createElement('canvas')
    image.width = 448
    image.height = 102
    const target = brush(image.getContext('2d')!)
    if (zone === 'mck' || zone === 'mcd') {
      tracks(target, s)
      if (zone === 'mck') ring(target, s)
      else suburban(target, s)
    } else gallery(target, zone, s)
    if (rain) target.rect(0, 0, 448, 86, '#36456e4d')
    cached = { zone, s, rain, image }
  }
  b.c.drawImage(cached.image, 0, 0)
}
