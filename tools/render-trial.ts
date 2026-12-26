import { createRun } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { populate } from '../web/src/sim/crowd'
import { loadArt } from '../web/src/render/art'
import { renderer } from '../web/src/render/world'
import type PhaserLib from 'phaser'
declare const Phaser: typeof PhaserLib
export async function run(adapter: 'canvas' | 'phaser') {
  const t0 = performance.now()
  await loadArt()
  const canvas = document.createElement('canvas')
  canvas.width = 448
  canvas.height = 207
  let submit = () => {}
  if (adapter === 'canvas') document.body.append(canvas)
  else
    await new Promise<void>((ok) => {
      new Phaser.Game({
        type: Phaser.CANVAS,
        width: 448,
        height: 207,
        pixelArt: true,
        audio: { noAudio: true },
        banner: false,
        scene: {
          create(this: PhaserLib.Scene) {
            this.textures.addCanvas('frame', canvas)
            this.add.image(0, 0, 'frame').setOrigin(0)
            const game = this.game
            game.loop.sleep()
            submit = () => game.step(performance.now(), 1000 / 60)
            ok()
          }
        }
      })
    })
  const paint = renderer(canvas)
  const ready = performance.now() - t0
  return [24, 48].map((n) => {
    const costs: number[] = []
    let checksum = 0
    const train = () => {
      const r = createRun('quick', 8076, 1, 1)
      populate(r, n)
      return r
    }
    let r = train()
    for (let tick = 0; tick < 5400; tick++) {
      if (r.status !== 'active') r = train()
      step(r, { x: tick % 600 < 300 ? 1 : -1, y: tick % 150 > 74 ? 0.14 : -0.14, push: tick % 40 === 0 })
      checksum = (Math.imul(checksum, 31) + Math.round(1024 * r.player.x) + r.tick) >>> 0
      const start = performance.now()
      paint(r, false)
      submit()
      if (tick >= 180) costs.push(performance.now() - start)
    }
    costs.sort((a, b) => a - b)
    return {
      adapter,
      n,
      ready,
      checksum,
      cpu95: costs[Math.floor(costs.length * 0.95)],
      cpu99: costs[Math.floor(costs.length * 0.99)]
    }
  })
}
