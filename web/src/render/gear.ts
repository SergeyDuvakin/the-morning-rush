import type { Brush } from './art'
export function gear({ draw, rect }: Brush, list: number[], x: number, y: number, face: number) {
  const ink = '#241930'
  for (const id of list) {
    switch (id) {
      case 0:
        draw('pr', 'bag_0', x + face * 10 - 3, y - 17)
        break
      case 1:
        rect(x - 9, y - 38, 18, 3, ink)
        rect(x - 8, y - 38, 16, 2, '#efcb77')
        rect(x - 5, y - 42, 10, 5, '#fff0ae')
        break
      case 2:
        rect(x + 1, y - 22, 5, 3, '#f52659')
        rect(x + 3, y - 19, 1, 1, '#e62149')
        break
      case 3:
        rect(x - 7, y - 42, 12, 6, '#474eac')
        rect(x - 8, y - 38, 16, 2, '#dcd5ff')
        rect(x - 10, y - 42, 4, 3, '#fff6db')
        break
      case 4:
        for (const dx of [-5, 3]) {
          rect(x + dx, y - 45, 3, 9, '#fff2dc')
          rect(x + dx + 1, y - 43, 1, 6, '#ffb3bd')
        }
        break
      case 5:
        rect(x - 6, y - 32, 13, 2, ink)
        rect(x - 5, y - 30, 4, 2, ink)
        rect(x + 2, y - 30, 4, 2, ink)
        break
      case 6:
        rect(x + face * 9, y - 19, 3, 7, '#ff8b31')
        rect(x + face * 9, y - 21, 3, 3, '#79d176')
        break
      case 7:
        rect(x + 2, y - 22, 3, 4, '#ffe9b8')
        rect(x + 1, y - 23, 5, 1, ink)
        break
      case 8:
        rect(x - 6, y - 26, 12, 3, '#e94846')
        rect(x - 6 * face, y - 24, 3, 7, '#cd353e')
        break
      case 9:
        rect(x + 8 * face, y - 19, 4, 9, '#74e3d3')
        rect(x + 8 * face, y - 20, 4, 2, ink)
    }
  }
}
