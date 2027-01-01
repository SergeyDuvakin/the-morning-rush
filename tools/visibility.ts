import { protagonist, rider } from '../web/src/render/actors'
import { brush } from '../web/src/render/art'
import { fit } from '../web/src/render/wardrobe'
import { renderer } from '../web/src/render/world'
export { loadArt } from '../web/src/render/art'
import type { Run } from '../web/src/sim/model'
export function inspect(r: Run) {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  const b = brush(c)
  const count = () => {
    const data = c.getImageData(0, 0, 64, 64).data
    let body = 0,
      face = 0
    for (let j = 3; j < data.length; j += 4) {
      if (data[j] === 0) continue
      body++
      if (Math.abs(Math.floor(j / 256) - (10 + fit[r.hero].eyes)) <= 5 && Math.abs(((j >> 2) % 64) - 32) <= 7)
        face++
    }
    return { body, face }
  }
  protagonist(b, r, 32, 54, r.player.dir < 0 ? -1 : 1, r.tick, false, [])
  const init = count()
  c.globalCompositeOperation = 'destination-out'
  for (const a of r.people) {
    const dx = Math.round(a.x) - Math.round(r.player.x),
      dy = Math.round(a.y) - Math.round(r.player.y)
    if (dy <= 0 || dy > 44 || Math.abs(dx) > 32) continue
    const dir = a.facing ?? (a.lane < 0 || (!a.lane && a.id % 2 === 0) ? -1 : 1)
    rider(b, r, a, 32 + dx, 54 + dy, dir, r.tick, false)
  }
  const end = count()
  return {
    route: r.route,
    line: r.plan[r.index - 1],
    hero: r.hero,
    tick: r.tick,
    seed: r.seed,
    face: +(end.face / init.face).toFixed(3),
    body: +(end.body / init.body).toFixed(3)
  }
}
export function shot(r: Run) {
  const canvas = document.createElement('canvas')
  canvas.width = 448
  canvas.height = 207
  renderer(canvas)(r, false, [])
  return canvas.toDataURL()
}
