import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { idle, doors, desk, seat, pole } from '../web/src/sim/model'
import { loadArt, brush } from '../web/src/render/art'
import { paint } from '../web/src/render/world'
import { type Zone } from '../web/src/content/catalog'
export async function inspect() {
  await loadArt()
  const canvas = document.createElement('canvas')
  canvas.width = 448
  canvas.height = 207
  const b = brush(canvas.getContext('2d')!)
  const frames: Record<string, string> = {}
  const render = (zone: Zone, t: number, key: string) => {
    const outing = ['shop', 'garden', 'park'].indexOf(zone)
    const r = createRun(
      outing < 0 ? 'ranked' : 'weekend',
      25,
      key === 'rain' ? 9 : 8,
      1,
      'serega',
      undefined,
      '',
      zone === 'mcd' ? 'R07' : key === 'belt' ? 'R01' : 'R08',
      Math.max(0, outing)
    )
    arrive(r, r.plan.indexOf(zone))
    const near = key === 'board' || key === 'waiting'
    const until = near ? doors(r) + (key === 'board' ? 45 : -20) : t
    for (let i = 0; i < until; i++) step(r, idle)
    if (['green', 'cars', 'turn', 'rain', 'scooter', 'van'].includes(key)) r.player.x = 155
    if (key === 'passage') r.player.x = -5
    if (key === 'neighbour') r.player.x = -272
    if (key === 'work') r.player.x = -166
    if (key === 'ride') {
      Object.assign(r.player, { x: 306, y: 117 })
      step(r, { ...idle, action: 'В автобус' })
      for (let j = 0; j < 68; j++) step(r, { x: 1, y: 0 })
      step(r, { ...idle, action: 'Держаться' })
    }
    if (near) Object.assign(r.player, { x: 307, y: 121 })
    if (key === 'desk') Object.assign(r.player, desk)
    if (key === 'grip' || key === 'sit' || key === 'gave') {
      Object.assign(r.player, key === 'grip' ? pole : seat)
      step(r, { ...idle, action: key === 'grip' ? 'Держаться' : 'Сесть' })
      for (let i = 0; i < 32; i++) step(r, idle)
      if (key === 'gave') step(r, { ...idle, action: 'Уступить' })
    }
    if (key === 'bag') {
      Object.assign(r.player, { x: 210, y: 160 })
      step(r, { ...idle, action: 'В корзину' })
      for (let i = 0; i < 80; i++) step(r, { x: 1, y: 0 })
    }
    paint(b, r, false)
    frames[key] = canvas.toDataURL()
  }
  for (const zone of [
    'street1',
    'street2',
    'gate',
    'platform',
    'car',
    'office',
    'bus',
    'mcd',
    'mck',
    'escalator',
    'shop',
    'garden',
    'park',
    'transfer',
    'exit'
  ] as const)
    render(zone, 42, zone)
  render('street1', 335, 'green')
  render('street1', 99, 'cars')
  render('street2', 96, 'scooter')
  render('car', 647, 'intermediate')
  render('bus', 237, 'openbus')
  render('mcd', 340, 'openmcd')
  render('mck', 325, 'openmck')
  render('gate', 90, 'desk')
  render('platform', 0, 'waiting')
  render('platform', 0, 'board')
  render('car', 370, 'free')
  render('car', 200, 'grip')
  render('car', 380, 'sit')
  render('car', 380, 'gave')
  render('shop', 0, 'bag')
  render('bus', 237, 'ride')
  render('street1', 98, 'turn')
  render('street1', 105, 'rain')
  render('street2', 85, 'work')
  render('street2', 184, 'van')
  render('escalator', 96, 'belt')
  render('car', 308, 'passage')
  render('car', 253, 'neighbour')
  render('car', 611, 'leaving')
  render('car', 684, 'entering')
  return frames
}
