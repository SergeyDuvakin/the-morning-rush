import type { Brush } from './art'
import { frost, seasons, type Season } from './season'
const iron = '#282842',
  cream = '#ffdd98'
export type Hall = 'bridge' | 'arcade' | 'market'
function span({ rect }: Brush, s: Season) {
  const air = seasons[s]
  rect(0, 0, 448, 98, air.sky)
  rect(0, 40, 448, 58, air.horizon)
  for (let i = 0; i < 26; i++) {
    const x = i * 18,
      y = 47 + ((i * 29) % 25)
    rect(x, y, 18, 96 - y, air.far)
    rect(x + 1, y + 6, 3, 13, air.sky)
    rect(x + 5, y - 3, 9, 3, air.far)
    if (i % 3 === 0) rect(x + 8, y - 11, 1, 11, air.far)
    if (s === 'Зима') rect(x, y, 18, 2, frost)
  }
  for (let x = -12; x < 448; x += 52) {
    rect(x, 69, 38, 27, '#605571')
    rect(x + 2, 65, 21, 6, '#605571')
    for (let j = 0; j < 4; j++) rect(x + 6 + 7 * j, 72, 4, 8, j % 2 ? '#faad80' : '#403852')
    if (s === 'Зима') rect(x, 68, 38, 2, frost)
  }
  rect(0, 0, 448, 90, '#438fb42d')
  for (let x = -12; x < 448; x += 62) {
    rect(x, 0, 7, 100, iron)
    rect(x + 5, 0, 2, 100, '#687896')
    for (let i = 0; i < 13; i++) {
      const u = x + 8 + i * 4
      rect(u, 31 + 4 * i, 5, 8, '#334964')
      rect(u, 31 + 4 * i, 5, 2, '#848da4')
      rect(u, 74 - 3 * i, 4, 4, '#e6fcff66')
    }
  }
  rect(0, 83, 448, 16, iron)
  rect(0, 84, 448, 3, '#aba1ae')
  rect(0, 94, 448, 2, '#f8bf75')
}
function bazaar({ rect }: Brush) {
  rect(0, 0, 448, 97, '#4e3245')
  for (let x = 0; x < 448; x += 75) {
    rect(x + 1, 36, 72, 56, '#ac654e')
    rect(x + 3, 42, 66, 34, '#533141')
    rect(x + 7, 49, 58, 22, '#cd7749')
    for (let j = 0; j < 12; j++) {
      const u = x + 7 + j * 5
      rect(u, 65 - (j % 3), 4, 7, j < 4 ? '#b8c55d' : j < 8 ? '#fbaf43' : '#d74836')
      rect(u, 64 - (j % 3), 2, 2, '#ffdea4')
    }
    rect(x + 2, 72, 68, 24, '#613344')
    rect(x + 3, 73, 67, 3, cream)
    rect(x + 4, 79, 64, 10, '#b65542')
    for (let i = 0; i < 10; i++) {
      const u = x + i * 7
      const c = i % 2 ? '#f8d59a' : x % 2 ? '#bb485d' : '#37958c'
      rect(u, 32, 7, 17, c)
      rect(u + 1, 49, 5, 2, c)
      rect(u, 44, 7, 2, '#43194844')
    }
    rect(x + 71, 32, 5, 66, iron)
  }
}
function arches({ rect }: Brush) {
  rect(0, 0, 448, 98, '#bb8b6a')
  for (let x = -1; x < 448; x += 90) {
    for (let i = 0; i < 44; i++) {
      const u = x + i * 2,
        y = 77 - Math.round(Math.sqrt(42 ** 2 - Math.min(42, Math.abs(i * 2 - 44)) ** 2))
      rect(u, y - 7, 2, 7, i % 5 ? '#ebbd88' : '#915445')
      rect(u, y, 2, 98 - y, '#482841')
      rect(u, y + 4, 2, 94 - y, '#76455a')
      rect(u, y + 7, 2, 1, cream)
    }
    rect(x + 36, 54, 18, 40, '#55334b')
    rect(x + 43, 36, 2, 22, iron)
    rect(x + 39, 57, 10, 14, iron)
    rect(x + 41, 58, 6, 9, cream)
    rect(x + 19, 83, 51, 2, '#c18669')
    rect(x - 7, 70, 14, 27, '#ac7154')
    rect(x - 4, 73, 5, 21, '#efc68f')
    rect(x - 9, 70, 18, 3, cream)
  }
}
export function gallery(b: Brush, hall: Hall, s: Season) {
  if (hall === 'bridge') span(b, s)
  else if (hall === 'market') bazaar(b)
  else arches(b)
  b.rect(0, 96, 448, 6, iron)
  b.rect(0, 96, 448, 1, '#c19e94')
  b.rect(0, 0, 448, 29, iron)
  b.rect(0, 28, 448, 3, '#494058')
}
