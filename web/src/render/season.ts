import type { Brush } from './art'
import { season } from '../sim/timetable'

export type Season = ReturnType<typeof season>
export const frost = '#e1f3fc'
// Один набор материалов на сезон на всей открытой местности.
export const seasons = {
  Весна: {
    shadow: '#854668',
    leaves: '#e68494',
    tips: '#ffd7c7',
    grass: '#95bd73',
    sky: '#abd9dc',
    horizon: '#d9ecd4',
    far: '#88b699'
  },
  Лето: {
    shadow: '#235753',
    leaves: '#499264',
    tips: '#9ed666',
    grass: '#77ab5f',
    sky: '#97d1d2',
    horizon: '#bbe7cc',
    far: '#75a993'
  },
  Осень: {
    shadow: '#883d37',
    leaves: '#db6830',
    tips: '#ffb43f',
    grass: '#b49455',
    sky: '#a8bed2',
    horizon: '#fed5a3',
    far: '#bb7462'
  },
  Зима: {
    shadow: '#394c65',
    leaves: '#7c9aaf',
    tips: frost,
    grass: '#c5ddec',
    sky: '#7897be',
    horizon: '#f0d7ca',
    far: '#92aec6'
  }
} as const

export function rooftop(rect: Brush['rect'], s: Season, x: number, top: number, w: number) {
  if (s !== 'Зима') return
  rect(x, top - 2, w, 4, '#a9c5de')
  rect(x + 1, top - 3, w - 2, 3, frost)
  for (let i = 3; i < w - 3; i += 19) {
    const h = (i * 17 + w) % 4
    rect(x + i, top - 3 - h, Math.min(w - 1 - i, 12), h, frost)
    rect(x + i + 1, top + 1, 2, h, '#cee5ee')
  }
}

// Покрытие — часть мостовой. По нему затем прокладывается дорога с реальными границами.
export function pavement(rect: Brush['rect'], s: Season) {
  if (s === 'Зима') {
    rect(0, 100, 448, 61, '#d7eaff80')
    rect(0, 100, 448, 4, '#b3cde5')
    rect(0, 153, 448, 8, '#bdd4e0')
    rect(0, 153, 448, 3, frost)
    for (let i = 0; i < 32; i++) {
      const x = 14 * i,
        h = 1 + ((i * 71) % 4)
      rect(x, 153 - h, 14, h + 2, frost)
      rect(x + 2, 152 - h, 8, 2, '#effaff')
      rect(x + 5, 156, 6, 1, '#93b4ce')
      rect(x, 103, 7 + h, h, '#d3e6ee')
      rect((i * 73) % 448, 108 + ((i * 31) % 39), 2 + (i % 4), 1, '#e1f3fc96')
    }
    return
  }
  if (s === 'Лето') return
  const p = seasons[s]
  for (let i = 0; i < 34; i++) {
    const x = (i * 101) % 448,
      y = i % 3 ? 105 + ((i * 19) % 43) : 149 + (i % 5)
    rect(x, y + 1, 4, 1, '#632e3840')
    rect(x, y, 3, 1, p.tips)
    rect(x + 2, y - 1, 2, 1, p.leaves)
  }
}
