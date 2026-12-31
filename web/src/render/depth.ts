import type { Brush } from './art'

import { frost, seasons, type Season } from './season'
export function tracks({ rect }: Brush, day: Season | null) {
  if (day) rect(0, 0, 448, 39, seasons[day].sky)
  rect(0, 39, 448, 64, day ? seasons[day].horizon : '#202439')
  for (let i = 0; i < 24; i++) {
    const x = i * 20,
      h = (i * 17) % 22
    if (day) {
      rect(x, 44 + h, 21, 45, day === 'Зима' ? '#7089a8' : '#ad7381')
      if (day === 'Зима') rect(x, 42 + h, 21, 3, frost)
      rect(x + 1, 45 + h, 4, 36, '#83607c')
      for (let k = 0; k < 4; k++) rect(x + 7, 49 + h + k * 6, 10, 3, '#fecb8f')
    }
    rect(x, 72 + h / 2, 24, 24, day ? '#585575' : '#322b47')
    rect(x + 5, 73 + h / 2, 3, 14, day ? '#765e79' : '#41374d')
  }
  for (let x = 0; x < 448; x += 80) {
    rect(x, 39, 4, 57, '#26233c')
    rect(x + 1, 39, 1, 57, '#83778d')
    for (let i = 0; i < 12; i++) rect(x + i, 59 - i, 3, 2, '#26233c')
    rect(x + 8, 45, 34, 2, '#fff0c9')
    if (!day) for (let j = 0; j < 12; j++) rect(x + 8 - j, 47 + j * 4, 34 + j * 2, 4, '#ffe9970d')
  }
  rect(0, 86, 448, 16, '#181c34')
  for (let x = 0; x < 448; x += 12) rect(x, 87, 5, 12, '#473f56')
  for (const y of [88, 95]) rect(0, y, 448, 2, '#898099')
}

export function park({ rect }: Brush, garden: boolean, s: Season) {
  const palette = seasons[s]
  const winter = s === 'Зима'
  rect(0, 0, 448, 207, palette.sky)
  rect(0, 45, 448, 52, palette.horizon)
  for (let x = 0; x < 448; x += 17) {
    const y = 43 + ((x * 7) % 21)
    rect(x, y, 20, 45, palette.far)
    rect(x + 3, y - 3, 13, 6, palette.far)
  }
  rect(0, 85, 448, 130, palette.grass)
  for (let j = 0; j < 9; j++) {
    const x = j * 57 - 7,
      y = 26 + ((j * 11) % 21)
    rect(x + 16, 94, 58, 4, palette.far)
    rect(x + 18, y + 28, 7, 69 - y, '#573d42')
    rect(x + 18, y + 31, 2, 63 - y, '#ad6f4a')
    for (let i = 0; i < 10; i++) rect(x + 16 - i, y + 48 - i, 4, 3, '#6d4535')
    for (const [u, v, w, h] of [
      [0, 14, 24, 19],
      [15, 18, 28, 21],
      [9, 4, 26, 26],
      [4, 25, 24, 16],
      [20, 10, 19, 17]
    ] as const) {
      rect(x + u, y + v + 5, w, h - 6, palette.shadow)
      rect(x + u + 2, y + v + 2, w - 5, h - 2, palette.leaves)
      rect(x + u + 4, y + v, w - 9, h - 7, palette.tips)
      rect(x + u + 4, y + v + 1, 6, 5, winter ? '#ffffff' : '#fff1b478')
    }
    for (let i = 0; i < 9; i++)
      rect(
        x + 4 + ((i * 17) % 38),
        y + 12 + ((i * 7) % 25),
        3,
        2,
        i % 3 ? palette.leaves : garden && !winter ? '#eb7855' : palette.tips
      )
  }
  for (let y = 0; y < 63; y++) {
    rect(
      0,
      110 + y,
      448,
      1,
      winter ? (y < 3 || y > 58 ? frost : '#9eb6cd') : y < 3 || y > 58 ? '#e4c283' : '#cdac77'
    )
    rect((y * 121) % 448, 110 + y, 3 + (y % 6), 1, winter ? '#cedce8' : '#b8956a')
  }
  for (let i = 0; i < 80; i++) {
    const x = (i * 29) % 448,
      y = i % 2 ? 175 + ((i * 3) % 32) : 99 + ((i * 7) % 11)
    if (winter || s === 'Осень') {
      rect(x, y, 4, 2, palette.tips)
      rect(x + 2, y + 2, 3, 1, palette.far)
      continue
    }
    rect(x, y, 2, 5, '#457f42')
    rect(x - 2, y + 2, 2, 2, '#98c74d')
    if (i % 3 === 0) rect(x - 1, y, 4, 2, i % 4 ? '#ffe190' : '#fac0b0')
  }
  for (const x of [37, 320]) {
    rect(x, 87, 51, 10, '#774440')
    rect(x + 1, 88, 49, 2, '#e99c57')
    rect(x + 1, 92, 49, 2, '#c37845')
    rect(x - 1, 98, 53, 4, '#784242')
    for (const k of [3, 45]) rect(x + k, 102, 3, 6, '#36323b')
    rect(x + 2, 108, 57, 3, '#215b4559')
    if (winter) {
      rect(x, 85, 51, 3, frost)
      rect(x, 96, 51, 3, frost)
    }
  }
}
