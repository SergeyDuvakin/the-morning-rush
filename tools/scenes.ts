import { tunnel } from '../web/src/render/tunnel'
import { camera } from '../web/src/sim/space'
import { createRun, arrive } from '../web/src/sim/plan'
import { step } from '../web/src/sim/step'
import { idle, doors, desk, seat, pole } from '../web/src/sim/model'
import { loadArt, brush } from '../web/src/render/art'
import { paint } from '../web/src/render/world'
import { heroIds, spriteName, type Zone } from '../web/src/content/catalog'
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
      key === 'rain'
        ? 9
        : key === 'spring'
          ? 1
          : key === 'snow'
            ? 16
            : key === 'autumn'
              ? 12
              : key === 'fog'
                ? 11
                : key === 'ice'
                  ? 19
                  : 8,
      1,
      'serega',
      undefined,
      '',
      zone === 'mcd'
        ? 'R07'
        : key === 'belt'
          ? 'R01'
          : key === 'spring'
            ? 'R06'
            : key === 'fog'
              ? 'R07'
              : key === 'snow'
                ? 'R02'
                : key === 'autumn'
                  ? 'R03'
                  : key === 'ice'
                    ? 'R05'
                    : 'R08',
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
    if (key === 'protest') {
      r.people = r.people.slice(0, 1)
      const npc = r.people[0]!
      Object.assign(npc, { x: r.player.x + 19, y: r.player.y, home: { x: r.player.x + 19, y: r.player.y } })
      step(r, { ...idle, push: true })
      for (let j = 0; j < 12; j++) step(r, idle)
    }
    if (key === 'stepsAsk') step(r, { ...idle, action: 'Пропустите' })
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
      if (key === 'gave') {
        step(r, { ...idle, action: 'Уступить' })
        for (let n = 0; n < 40; n++) step(r, idle)
      }
    }
    if (key === 'bag') {
      Object.assign(r.player, { x: 210, y: 160 })
      step(r, { ...idle, action: 'В корзину' })
      for (let i = 0; i < 80; i++) step(r, { x: 1, y: 0 })
    }
    r.extra.view = null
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
  for (const name of ['spring', 'snow', 'autumn', 'fog', 'ice']) render('street1', 70, name)
  render('transfer', 70, 'protest')
  render('escalator', 32, 'stepsAsk')
  render('car', 204, 'passenger')
  // Один масштаб, одна точка опоры и реальные места из рендера. Все восемь строк проходят в двух движках.
  const sheet = document.createElement('canvas')
  sheet.width = 14 * 42
  sheet.height = heroIds.length * 58
  const ctx = sheet.getContext('2d')!
  ctx.fillStyle = '#594d68'
  ctx.fillRect(0, 0, sheet.width, sheet.height)
  const draw = brush(ctx)
  for (const [j, id] of heroIds.entries()) {
    const origin = j * 58
    const frames = [
      'idle_0',
      'walk_0',
      'walk_1',
      'walk_2',
      'walk_3',
      'run_0',
      'run_1',
      'run_2',
      'run_3',
      'push_0',
      'push_1',
      'squeeze_0'
    ]
    for (const [i, name] of frames.entries()) {
      draw.rect(i * 42, origin + 48, 41, 2, '#23273c')
      draw.draw('heroes', spriteName(id) + '_' + name, i * 42 + 5, origin + 4)
    }
    for (const [k, spot] of [pole, seat].entries()) {
      const a = createRun('ranked', 25, 8, 1, id, undefined, '', 'R02')
      arrive(a, a.plan.indexOf('car'))
      a.people = []
      a.elapsed = a.tick = 382
      Object.assign(a.player, spot)
      step(a, { ...idle, action: k ? 'Сесть' : 'Держаться' })
      if (a.comfort !== (k ? 3 : 1)) throw Error(id + ' pose')
      paint(b, a, false)
      ctx.drawImage(canvas, spot.x - camera(a) - 21, spot.y - 48, 42, 58, (k + 12) * 42, origin, 42, 58)
    }
    const signatures = (first: number) =>
      Array.from({ length: 4 }, (_, i) => ctx.getImageData((i + first) * 42, origin + 21, 42, 27).data.join(''))
    for (const i of [1, 5]) if (new Set(signatures(i)).size < 3) throw Error(id + ' immobile gait')
  }
  const pixel = document.createElement('canvas')
  pixel.width = sheet.width * 2
  pixel.height = sheet.height * 2
  const pix = pixel.getContext('2d')!
  pix.imageSmoothingEnabled = false
  pix.drawImage(sheet, 0, 0, pixel.width, pixel.height)
  frames.heroes = pixel.toDataURL()
  for (const [index, route] of (['R01', 'R07', 'R06'] as const).entries()) {
    const train = createRun('ranked', 25, 20, 1, 'serega', undefined, '', route)
    arrive(train, route === 'R06' ? train.plan.lastIndexOf('car') : train.plan.indexOf('car'))
    // На максимуме качки в спокойном режиме камера зафиксирована. Состояние игры общее.
    const elapsed = train.elapsed
    train.elapsed = 585
    const saved = b.c.translate
    const offsets: number[] = []
    try {
      for (const calm of [false, true]) {
        let first = true
        b.c.translate = (x, y) => {
          if (first) offsets.push(x + camera(train))
          first = false
          saved.call(b.c, x, y)
        }
        paint(b, train, calm)
      }
    } finally {
      b.c.translate = saved
      train.elapsed = elapsed
    }
    if (offsets[0] !== -2 || offsets[1] !== 0) throw Error('Качка и спокойный режим ' + route)
    train.people = []
    train.player.y = 166
    // Держим камеру у стыка. Смена секции не должна сдвигать, стирать или отражать линию порога.
    for (const view of [-376, -200, -60]) {
      train.extra.view = view
      let previous = ''
      for (const x of [-2, 1, -1, 2, -1]) {
        train.player.x = x
        paint(b, train, true)
        const row = b.c.getImageData(0, 109, 448, 1).data
        const stripe = Array.from(row).join()
        if (previous && previous !== stripe) throw Error('Смещена метка у двери ' + route)
        previous = stripe
        const center = (view < -117 ? -117 : 331) - view
        for (let i = center - 9; i <= center + 9; i++) {
          if (row[4 * i] !== 255 || row[4 * i + 1] !== 211 || row[4 * i + 2] !== 86)
            throw Error('Нет метки у двери ' + route)
        }
      }
    }
    if (index > 0) {
      train.extra.view = -230
      train.player.x = -12
      paint(b, train, true)
      frames['join' + index] = canvas.toDataURL()
    }
  }
  for (const z of ['escalator', 'exit'] as const) {
    const r = createRun('ranked', 25, 10, 1, 'serega', undefined, '', 'R02')
    arrive(r, r.plan.indexOf(z))
    for (let i = 0; i < 60; i++) step(r, idle)
    tunnel(b, r, r.tick, true)
    frames['side' + z] = canvas.toDataURL()
  }
  for (const path of [1, 2]) {
    const r = createRun('ranked', 25, 14, 1, 'varya', undefined, '', 'R03')
    r.extra.fork = path
    arrive(r, r.plan.indexOf('transfer'))
    paint(b, r, false)
    frames['choiceR03' + path] = canvas.toDataURL()
  }
  for (const route of ['R05', 'R07', 'R08'] as const) {
    const r = createRun('ranked', 25, 14, 1, 'varya', undefined, '', route)
    if (route !== 'R07') r.extra.fork = 2
    arrive(r, r.plan.indexOf(route === 'R05' ? 'office' : route === 'R07' ? 'mcd' : 'transfer'))
    paint(b, r, false)
    frames['choice' + route] = canvas.toDataURL()
  }
  return frames
}
