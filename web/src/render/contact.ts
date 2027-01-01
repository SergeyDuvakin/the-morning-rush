import type { Brush } from './art'
import { signalColor } from './theme'

// Дуга ориентирована по усилию. Одинаково читается при отключённых звуке и движении.
export function arc({ rect }: Brush, x: number, y: number, dx: number, dy: number) {
  for (let i = -3; i <= 3; i++) {
    const reach = 4 - Math.round((i * i) / 2)
    const u = x + dx * reach - dy * i * 2,
      v = y + dy * reach + dx * i * 2
    rect(u - 1, v - 1, 4, 4, '#381e32')
  }
  for (let i = -3; i <= 3; i++) {
    const reach = 4 - Math.round((i * i) / 2)
    rect(
      x + dx * reach - dy * i * 2,
      y + dy * reach + dx * i * 2,
      2,
      2,
      i === 0 ? '#fff6db' : signalColor.contact
    )
  }
}

// Продолжить край текущего кадра, чтобы при смещении не оставалась полоса от предыдущего.
export function coverEdge(c: CanvasRenderingContext2D, dx: number, dy: number) {
  const { width: w, height: h } = c.canvas
  if (dx) c.drawImage(c.canvas, dx > 0 ? dx : w + dx - 1, 0, 1, h, dx > 0 ? 0 : w + dx, 0, Math.abs(dx), h)
  if (dy) c.drawImage(c.canvas, 0, dy > 0 ? dy : h + dy - 1, w, 1, 0, dy > 0 ? 0 : h + dy, w, Math.abs(dy))
}
