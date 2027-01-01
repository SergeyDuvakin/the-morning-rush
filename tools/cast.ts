import { checkHeroViews } from './hero-views'
import { protagonist, rider } from '../web/src/render/actors'
import { loadArt, brush } from '../web/src/render/art'
import { paint } from '../web/src/render/world'
import { createRun, arrive } from '../web/src/sim/plan'
import { fit, luggage } from '../web/src/render/wardrobe'
import { otherScene } from '../web/src/render/city'
import { heroIds, spriteName, type Zone } from '../web/src/content/catalog'
import { pole, seat } from '../web/src/sim/model'
import { streetBase, streetY } from '../web/src/render/street'

// Берём срезы настоящей сцены. Разные шаги сравниваются в системе координат ступней.
export async function inspect() {
  await loadArt()
  function surface(w: number, h: number) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c.getContext('2d')!
  }
  const b = brush(surface(448, 207))
  const result: Record<string, string> = {}
  const failures: string[] = []
  checkHeroViews(failures)
  const kits = [
    [1, 2, 5, 8, 9],
    [3, 7, 5, 8, 0],
    [4, 2, 5, 8, 6]
  ]
  const r = createRun('ranked', 25, 16, 1, 'serega', undefined, '', 'R02')
  const original = r.people[0]!
  for (const day of [1, 6, 11, 16]) {
    const backgrounds = new Set<string>()
    for (const zone of ['mck', 'mcd'] as const) {
      const state = createRun('ranked', 25, day, 1, 'gena', undefined, '', zone === 'mck' ? 'R06' : 'R07')
      arrive(state, state.plan.indexOf(zone))
      b.c.clearRect(0, 0, 448, 207)
      otherScene(b, state, 0)
      backgrounds.add(b.c.getImageData(6, 23, 126, 37).data.join())
      state.elapsed = 340
      otherScene(b, state, 340)
      const section = new Set<string>()
      for (let y = 59; y < 96; y++) section.add(b.c.getImageData(340, y, 1, 1).data.join())
      if (section.size < 5) failures.push('Flat entrance ' + zone)
      if (b.c.getImageData(340, 97, 1, 1).data[1] !== 255) failures.push('Missing boarding sill ' + zone)
    }
    if (backgrounds.size !== 2) failures.push('Rail stations share silhouette ' + day)
  }
  for (const d of [-1, 1])
    for (let phase = 0; phase < 8; phase++) {
      const shapes = new Set<string>()
      for (const kind of [2, 5, 6, 7]) {
        const bag = brush(surface(56, 58))
        luggage(bag, { ...original, kind, id: 3 }, 28, 46, d, phase)
        const data = bag.c.getImageData(0, 0, 56, 58).data
        shapes.add(data.filter((_, i) => i % 4 === 3).join())
      }
      if (shapes.size !== 4) failures.push('Duplicate bags ' + phase + '/' + d)
    }
  function setup(zone: Zone) {
    arrive(r, Math.max(0, r.plan.indexOf(zone)))
    r.zone = zone
    r.tick = r.elapsed = 385
    r.extra.view = 0
    r.people = []
    r.cool = r.comfort = 0
    r.extra.taken = false
    Object.assign(r.player, { x: 220, y: 155, vx: 0, vy: 0, dir: 1 })
  }
  function capture(id: string, zone: Zone, kit: number, d: number, speed: number, action = '') {
    setup(zone)
    const sheet = surface(8 * 48, heroIds.length * 54)
    if (action === 'sit') {
      r.comfort = 3
      Object.assign(r.player, seat)
    }
    if (action === 'grip') {
      r.comfort = 1
      Object.assign(r.player, pole)
    }
    if (zone === 'shop' || zone === 'garden') r.extra.taken = true
    const stairs = zone === 'escalator' || zone === 'exit'
    if (stairs) Object.assign(r.player, { x: 192, y: 132 })
    r.player.vx = speed * d
    r.player.dir = d
    r.extra.walking = speed ? 6 : 0
    const x = stairs ? 190 : r.player.x
    const y = stairs ? (zone === 'exit' ? 151 : 104) : zone === 'street1' ? streetY(r.player.y) : r.player.y
    for (const [j, h] of heroIds.entries()) {
      r.hero = h
      const seen = new Set<string>()
      for (let i = 0; i < 8; i++) {
        r.extra.stride = i * 2.5
        r.cool = action === 'push' ? [0, 25, 23, 21, 19, 17, 15, 0][i]! : 0
        r.tick = action === 'idle' ? i * 14 : 385
        paint(b, r, false, kit < 0 ? [] : kits[kit])
        sheet.drawImage(b.c.canvas, x - 24, y - 47, 48, 54, i * 48, j * 54, 48, 54)
        const pixels = b.c.getImageData(x - 15, y - 9, 30, 9).data
        seen.add(Array.from(pixels).join())
      }
      if ((id === 'walk' || id === 'run' || stairs) && seen.size < 8)
        failures.push(id + ' ' + h + ' ' + seen.size + ' foot poses')
    }
    result[id] = sheet.canvas.toDataURL()
  }
  capture('walk', 'gate', 0, 1, 39)
  capture('run', 'gate', 1, -1, 76)
  capture('street', 'street1', -1, 1, 44)
  capture('push', 'gate', 2, 1, 0, 'push')
  capture('idle', 'gate', 0, 1, 0, 'idle')
  capture('sit', 'car', 1, 1, 0, 'sit')
  capture('grip', 'car', 2, 1, 0, 'grip')
  // Сравниваем с лицом из карточки героя, а не с другими кадрами того же эскалатора.
  const portrait = brush(surface(32, 46))
  for (const h of heroIds) {
    setup('escalator')
    r.hero = h
    r.extra.walking = 0
    r.tick = 420 // неподвижный кадр idle_0, как в карточке
    r.player.x = 192
    portrait.c.clearRect(0, 0, 32, 46)
    portrait.draw('heroes', spriteName(h) + '_idle_0', 0, 0)
    paint(b, r, false)
    const top = fit[h].eyes - 4
    const reference = portrait.c.getImageData(10, top, 12, 8).data
    const actual = b.c.getImageData(184, 60 + top, 12, 8).data
    if (reference.some((v, i) => reference[i | 3] === 255 && v !== actual[i]))
      failures.push('Wrong face on descent ' + h)
    for (const z of ['escalator', 'exit'] as const) {
      setup(z)
      r.player.x = 192
      r.tick = 420
      paint(b, r, false)
      const shoulder = b.c.getImageData(174, z === 'exit' ? 127 : 80, 32, 10).data
      if (
        h === 'gena' &&
        shoulder.filter((v, i) => i % 4 === 0 && v > 230 && shoulder[i + 1]! < 130).length < 60
      )
        failures.push('Gena lost his red shoulders ' + z)
    }
  }
  for (const z of ['street1', 'street2', 'bus'] as const) {
    setup(z)
    // Сравниваем саму мостовую. Крыша движущегося автомобиля может заслонять бордюр.
    for (const day of [16, 6, 11, 1, 19, 17]) {
      r.dayId = day
      for (const view of z === 'bus' ? [0] : [0, -180]) {
        r.extra.view = view
        b.c.save()
        b.c.translate(-view, 0)
        streetBase(b, r)
        b.c.restore()
        if (view < 0) {
          const sky = b.c.getImageData(-view - 1, 1, 2, 1).data
          if (sky.slice(0, 3).some((v, i) => v !== sky[i + 4])) failures.push('Sky seam ' + z + ' ' + day)
        }
        const edge = b.c.getImageData(0, 154, 448, 1).data
        for (let x = 0; x < 448; x++) {
          // У съезда своя окантовка. Внутри нужен асфальт, снаружи сплошной тротуар.
          const distance = Math.abs(x + view - 218)
          if (z === 'street1' && distance >= 38 && distance <= 42) continue
          const road = z === 'street1' && distance < 38
          const snowy = edge[4 * x + 2]! > 205
          if (snowy !== (day >= 16 && !road)) {
            failures.push('Season gap ' + z + ' day ' + day + ' at ' + (x + view))
            break
          }
        }
      }
    }
  }
  r.dayId = 16
  capture('shop', 'shop', 0, -1, 45)
  capture('garden', 'garden', 1, 1, 45)
  for (const z of ['escalator', 'exit'] as const) {
    capture(z, z, 0, 1, 42)
    capture(z + 'Bare', z, -1, 1, 42)
    if (result[z] === result[z + 'Bare']) failures.push(z + ' dropped outfit')
  }
  setup('gate')
  r.player.x = 70
  const rows = surface(8 * 48, 12 * 54)
  for (let k = 0; k < 12; k++) {
    const actor = { ...original, kind: k, id: 3, x: 210, y: 154, gait: 5, facing: 1 as const, stride: 0 }
    r.people = [actor]
    const seen = new Set<string>()
    for (let i = 0; i < 8; i++) {
      actor.stride = i * 2
      paint(b, r, false)
      rows.drawImage(b.c.canvas, 186, 107, 48, 54, i * 48, k * 54, 48, 54)
      seen.add(Array.from(b.c.getImageData(196, 145, 28, 9).data).join())
    }
    if (seen.size < 8) failures.push('npc ' + k + ' ' + seen.size + ' foot poses')
  }
  result.people = rows.canvas.toDataURL()
  // Без окружения нельзя прятать лишние фрагменты одежды в пикселях вагона.
  const body = brush(surface(56, 58))
  const outfits: number[][] = []
  for (const hand of [-1, 0, 6, 9])
    for (const head of [-1, 1, 3, 4])
      for (const pin of [-1, 2, 7])
        for (const face of [-1, 5])
          for (const neck of [-1, 8]) outfits.push([hand, head, pin, face, neck].filter((x) => x >= 0))
  function readPixels() {
    return body.c.getImageData(0, 0, 56, 58).data
  }
  function actor(direction: number, kit: number[], calm = false) {
    body.c.clearRect(0, 0, 56, 58)
    protagonist(body, r, 28, 50, direction, calm ? 0 : r.tick, false, kit)
    return readPixels()
  }
  setup('gate')
  const seen = new Set<string>()
  for (const id of heroIds) {
    r.hero = id
    r.comfort = 3
    const lap = actor(1, [])
    if (lap.slice(0, 56 * 4 * 9).some((x) => x)) failures.push(id + ' object above seated head')
    r.comfort = 0
    r.extra.walking = 6
    r.extra.stride = 7.5
    r.player.vx = 75
    seen.clear()
    for (const list of outfits) {
      const f = actor(1, list),
        g = actor(-1, [...list].reverse())
      let h = 0
      for (let y = 0; y < 58; y++)
        for (let x = 0; x < 56; x++) {
          const i = (y * 56 + x) * 4,
            j = (y * 56 + 55 - x) * 4
          if (f[i] !== g[j] || f[i + 1] !== g[j + 1] || f[i + 2] !== g[j + 2] || f[i + 3] !== g[j + 3])
            throw Error('Mirror / slots ' + id + ' ' + list + ' ' + x + ',' + y)
          if (f[i + 3]) h = (Math.imul(h, 31) + f[i]! + 256 * f[i + 1]! + 65536 * f[i + 2]!) | 0
        }
      seen.add(String(h))
    }
    if (seen.size !== 192) failures.push(id + ' distinct kits ' + seen.size)
    for (const view of ['down', 'up'] as const) {
      seen.clear()
      for (const list of outfits) {
        const pose = (items: number[]) => {
          body.c.clearRect(0, 0, 56, 58)
          protagonist(body, r, 28, 50, 1, r.tick, false, items, view)
          return readPixels()
        }
        const image = pose(list)
        const reversed = pose([...list].reverse())
        let code = 0
        for (let j = 0; j < image.length; j++) {
          if (image[j] !== reversed[j]) throw Error('Order ' + view + ' ' + id + ' ' + list)
          code = (Math.imul(code, 31) + image[j]!) | 0
        }
        seen.add(String(code))
      }
      if (seen.size !== 192) failures.push(view + ' ' + id + ' distinct kits ' + seen.size)
    }
  }
  // Никакой плавающей кисти или оторванного портфеля между людьми.
  // Шарф движется вместе с шеей. Двойного сезонного воротника быть не должно.
  for (const id of heroIds) {
    r.hero = id
    r.comfort = 0
    r.extra.walking = 6
    r.player.vx = 72
    for (const dir of [-1, 1])
      for (let i = 0; i < 8; i++) {
        r.extra.stride = i * 2.5
        for (const quiet of [true, false]) {
          const image = actor(dir, [5, 8, 2, 9, 1], quiet)
          const neck = 50 - 44 + (id === 'baba' ? 24 : id === 'tima' ? 27 : 21) - ((i >> 1) & 1)
          const x = 28 + dir
          const stripe = (neck + 1) * 56 * 4 + x * 4
          if (image[stripe] !== 237 || image[stripe + 1] !== 74 || image[stripe + 2] !== 75)
            throw Error('Collar shift ' + id + ' / ' + i)
          if (!image.slice(49 * 56 * 4, 50 * 56 * 4).some((v) => v) || image.slice(50 * 56 * 4).some((v) => v))
            throw Error('Foot ' + id + ' / ' + i)
        }
      }
    for (const mode of ['idle', 'walk', 'run', 'grip', 'sit', 'push', 'squeeze', 'sleep'] as const) {
      r.comfort = mode === 'sit' ? 3 : mode === 'grip' ? 1 : 0
      r.cool = mode === 'push' ? 21 : 0
      r.crush = mode === 'squeeze' ? 32 : 0
      r.asleep = mode === 'sleep'
      r.extra.walking = mode === 'walk' || mode === 'run' ? 6 : 0
      r.player.vx = mode === 'run' ? 74 : 35
      const noKit = actor(1, [])
      for (let id = 0; id < 10; id++) {
        if (actor(1, [id]).every((v, k) => v === noKit[k]))
          throw Error('Missing accessory ' + id + ' / ' + r.hero + ' ' + mode)
      }
    }
    r.asleep = false
  }
  setup('car')
  r.hero = 'serega'
  r.people = [{ ...original, kind: 5, id: 6, x: 331, y: 115, gait: 4, facing: 1 }]
  r.elapsed = 587
  paint(b, r, false)
  const withBag = b.c.getImageData(314, 100, 16, 16).data
  r.people[0]!.id = 1
  paint(b, r, false)
  const without = b.c.getImageData(314, 100, 16, 16).data
  if (withBag.every((v, k) => v === without[k])) throw Error('Luggage vanished on the threshold')
  setup('gate')
  r.people = [{ ...original, kind: 10, id: 1, x: 215, y: 156, gait: 0 }]
  Object.assign(r.player, { x: 125, y: 128 })
  paint(b, r, true)
  const face = b.c.getImageData(211, 126, 8, 6).data
  r.player.x = 215
  paint(b, r, true)
  const overlap = b.c.getImageData(211, 126, 8, 6).data
  if (face.some((v, i) => v !== overlap[i])) failures.push('Player over a nearer face')
  function outline() {
    const data = b.c.getImageData(198, 133, 35, 23).data
    let rows = 0
    for (let i = 0; i < 23; i++) {
      for (let j = 0; j < 35; j++) {
        const k = (i * 35 + j) * 4
        if (data[k] === 255 && data[k + 1] === 229 && data[k + 2] === 132) {
          rows++
          break
        }
      }
    }
    return rows
  }
  r.player.y = 147
  paint(b, r, true)
  if (outline() < 11) failures.push('Missing body contour behind the front row')
  r.people = []
  paint(b, r, true)
  if (outline()) failures.push('Stale crowd outline')
  // Стрелка остаётся видна и с высокими ушами в спокойном режиме.
  setup('escalator')
  Object.assign(r.player, { x: 224, y: 132 })
  paint(b, r, true, [4])
  const arrow = b.c.getImageData(272, 78, 13, 16).data
  let gold = 0
  for (let i = 0; i < arrow.length; i += 4)
    if (arrow[i] === 255 && arrow[i + 1] === 208 && arrow[i + 2] === 82) gold++
  if (gold < 32) failures.push('Arrow covered on descent')
  // В системе камеры неподвижная лестница меняет положение при поездке справа, лента под ногами остаётся на месте.
  for (const z of ['escalator', 'exit'] as const) {
    setup(z)
    const up = z === 'exit'
    const y = up ? 151 : 104
    Object.assign(r.player, { x: 256, y: up ? 172 : 101 })
    r.elapsed = 0
    paint(b, r, false)
    const region = (x: number, top: number, w: number, h: number) => b.c.getImageData(x, top, w, h).data.join()
    const stair = region(177, 60, 8, 90)
    const belt = region(230, 60, 8, 90)
    const a = region(252, y - 30, 8, 4)
    // Жёлтая стрелка расширяется у острия, с обратной стороны остаётся тонкий стержень.
    const tip = (offset: number) => b.c.getImageData(286, y - 19 + offset, 1, 1).data[0] === 255
    if (tip(up ? 3 : -3) || !tip(up ? -1 : 1)) failures.push('Wrong direction ' + z)
    r.elapsed = 16
    r.player.y += ((up ? -1 : 1) * 16 * 75) / 1024
    paint(b, r, false)
    if (region(177, 60, 8, 90) === stair || region(230, 60, 8, 90) !== belt)
      failures.push('Steps moving with belt ' + z)
    setup(up ? 'escalator' : 'exit')
    Object.assign(r.player, { x: 256, y: 132 })
    paint(b, r, false)
    if (a === region(252, (up ? 104 : 151) - 30, 8, 4)) failures.push('Same face on ascent and descent')
  }
  setup('escalator')
  Object.assign(r.player, { x: 256, y: 120 })
  r.people = [{ ...original, x: 256, y: 128, id: 4 }]
  paint(b, r, false)
  const head = b.c.getImageData(246, 72, 41, 23).data
  r.extra.speaker = { id: 4, line: 5, until: 500 }
  paint(b, r, false)
  const answer = b.c.getImageData(246, 72, 41, 23).data
  if (answer.some((v, i) => v !== head[i])) failures.push('Reply over the descending player')
  // Штатная авоська и термос не должны занимать одну и ту же руку.
  setup('escalator')
  r.hero = 'baba'
  Object.assign(r.player, { x: 192, y: 132 })
  paint(b, r, false)
  const bag = b.c.getImageData(187, 94, 7, 9).data
  paint(b, r, false, [9])
  const withFlask = b.c.getImageData(187, 94, 7, 9).data
  if (bag.some((v, i) => v !== withFlask[i])) failures.push('Zina lost her bag')
  const saved = JSON.stringify(r)
  const faces = surface(336, 6 * 46)
  let neutral = 0,
    leaks = 0
  for (const d of [-1, 1])
    for (let k = 0; k < 12; k++)
      for (let i = 0; i < 8; i++) {
        const npc = { ...original, kind: k, id: 3, gait: 5, stride: i * 2 }
        body.c.clearRect(0, 0, 56, 58)
        rider(body, r, npc, 28, 50, d, 385, true)
        const image = readPixels()
        const protest = { ...r, extra: { ...r.extra, speaker: { id: npc.id, line: 0, until: r.tick + 50 } } }
        body.c.clearRect(0, 0, 56, 58)
        rider(body, protest, npc, 28, 50, d, 385, true)
        const reacted = readPixels()
        body.c.clearRect(0, 0, 56, 58)
        rider(body, r, { ...npc, told: 12 }, 28, 50, d, 385, true)
        const asked = readPixels()
        let diff = 0,
          polite = 0
        for (let j = 0; j < image.length; j++) {
          if (image[j] !== reacted[j]) diff++
          if (reacted[j] !== asked[j]) polite++
          if (image[j] === reacted[j] && image[j] === asked[j]) continue
          const x = (j >> 2) % 56,
            y = Math.floor(j / 224)
          if (y < 18 || y > 28 || x < 22 || x > 33) leaks++
        }
        if (!diff || !polite) neutral++
        if (i === 2 && d === 1) {
          const x = (k % 2) * 168,
            y = Math.floor(k / 2) * 46
          for (const [j, pixels] of [image, asked, reacted].entries())
            faces.putImageData(new ImageData(pixels, 56, 58), x + j * 56, y - 6, 0, 6, 56, 46)
        }
        if (!image.slice(49 * 56 * 4, 50 * 56 * 4).some((v) => v)) throw Error('No support ' + k + ' / ' + i)
        if (image.slice(50 * 56 * 4).some((v) => v)) throw Error('Floor crossed ' + k + ' / ' + i)
      }
  if (neutral || leaks)
    failures.push('passenger faces unchanged ' + neutral + ' of 192, contacts changed ' + leaks)
  result.faces = faces.canvas.toDataURL()
  if (JSON.stringify(r) !== saved) throw Error('render mutated run')
  return { result, failures }
}
