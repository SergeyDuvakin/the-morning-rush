import { heroIds, spriteName, type HeroId } from '../web/src/content/catalog'
import { protagonist } from '../web/src/render/actors'
import { brush } from '../web/src/render/art'
import { tunnel } from '../web/src/render/tunnel'
import { createRun, arrive } from '../web/src/sim/plan'
import { fit } from '../web/src/render/wardrobe'

// Контрольные цвета реквизита из исходного атласа. Не брать их из проверяемой проекции.
const details: Record<HeroId, readonly number[]> = {
  serega: [0x6aa8e8],
  baba: [0xe87aa8, 0xefe4c8],
  varya: [0x3ff0ff, 0xffd23f, 0x7a4fbf],
  rustam: [0xff4fa3, 0xff72b5],
  lena: [0x8a5a32, 0x4a4752],
  gena: [0xb6ff3f, 0xff4a4a],
  kostya: [0x65f3ff, 0x7e8494],
  tima: [0xff4a4a, 0x6aa8e8, 0x2c3a6e]
}
function surface(width: number, height: number) {
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  return brush(c.getContext('2d', { willReadFrequently: true })!)
}
export function checkHeroViews(failures: string[]) {
  const b = surface(448, 207),
    reference = surface(32, 46),
    sprite = surface(48, 50)
  const r = createRun('ranked', 25, 8, 1, 'serega', undefined, '', 'R02')
  for (const up of [false, true]) {
    arrive(r, r.plan.indexOf(up ? 'exit' : 'escalator'))
    r.people = []
    r.tick = r.elapsed = 420
    Object.assign(r.player, { x: 192, y: 132, vx: 0, vy: 0, dir: 1 })
    for (const id of heroIds) {
      r.hero = id
      for (let i = 0; i < 13; i++) {
        r.tick = i === 11 ? 448 : i === 12 ? 476 : 420
        r.extra.walking = i < 8 ? 6 : 0
        r.extra.stride = i * 2.5
        r.cool = i === 9 ? 25 : i === 10 ? 19 : 0
        const title = id + (up ? ' up ' : ' down ') + i
        const state = JSON.stringify(r)
        reference.c.clearRect(0, 0, 32, 46)
        // У поднятой кружки есть пар выше головы. Сзади сравниваем причёску
        // с портретом, отдельно от направления движения руки.
        const lean = i === 9 ? 1 : i === 10 ? 2 : 0
        const rise = i < 8 && i & 2 ? -1 : i === 11 ? 1 : 0
        if (up) reference.draw('heroes', spriteName(id) + '_idle_0', lean, rise)
        else protagonist(reference, r, 16, 44, 1, r.tick, false, [])
        const atlas = reference.c.getImageData(0, 0, 32, 46).data
        tunnel(b, r, r.tick)
        const image = b.c.getImageData(174, up ? 107 : 60, 32, 46).data
        const colors = new Set<number>()
        const height = up ? fit[id].eyes - 2 + rise : id === 'tima' || id === 'baba' || id === 'lena' ? 35 : 31
        sprite.c.clearRect(0, 0, 48, 50)
        protagonist(sprite, r, 24, 46, 1, r.tick, false, [], up ? 'up' : 'down')
        if (sprite.c.getImageData(0, 46, 48, 4).data.some((v) => v)) failures.push(title + ' below feet')
        if (!sprite.c.getImageData(0, 45, 48, 1).data.some((v) => v)) failures.push(title + ' no support')
        let mismatch = 0
        for (let k = 0; k < image.length; k += 4) {
          colors.add(image[k]! * 65536 + image[k + 1]! * 256 + image[k + 2]!)
          if (k >= height * 128 || atlas[k + 3] !== 255) continue
          if (atlas[k] !== image[k] || atlas[k + 1] !== image[k + 1] || atlas[k + 2] !== image[k + 2])
            mismatch++
        }
        if (mismatch) failures.push(title + ' changed ' + mismatch + ' source pixels')
        for (const color of details[id])
          if (!colors.has(color)) failures.push(title + ' missing #' + color.toString(16))
        if (state !== JSON.stringify(r)) throw Error(title + ' mutated state')
      }
    }
  }
}
