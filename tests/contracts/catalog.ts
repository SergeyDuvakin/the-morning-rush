import { z } from 'zod'
import { heroIds, heroes, journeys, routeIds, routes, souvenirs, zones } from '../../web/src/content/catalog'
import { fit } from '../../web/src/render/wardrobe'
import { choices } from '../../web/src/sim/forks'
import { nat } from '../../web/src/sim/model'

// Контракт поставки. Рендер и правила встречаются только в проверке, без импорта графики в симуляцию.
export const catalog = { routes, heroes, journeys, fit, choices, souvenirs }
const text = z.string().trim().min(1)
const color = z.string().regex(/^#[0-9a-f]{6}$/i)
const hero = z.enum(heroIds),
  route = z.enum(routeIds),
  zone = z.enum(zones)
const routeSchema = z
  .strictObject({
    idx: nat.positive(),
    name: text,
    points: nat,
    days: nat,
    min: nat.positive(),
    max: nat.lte(600),
    nodes: z.array(text).min(2),
    description: text
  })
  .refine((r) => r.min <= r.max, 'Неверный диапазон времени')
const pair = z.tuple([text, text]).refine(([a, b]) => a !== b)
export const catalogSchema = z
  .strictObject({
    routes: z.record(route, routeSchema),
    heroes: z.record(
      hero,
      z.strictObject({
        name: text,
        speed: nat.positive(),
        threshold: z.int().min(-1),
        price: nat,
        trait: text
      })
    ),
    journeys: z.record(route, z.array(zone).min(3).max(30)),
    choices: z.record(
      route.exclude(['R07']),
      z.strictObject({ zone, preview: text, options: pair, result: pair })
    ),
    fit: z.record(
      hero,
      z
        .strictObject({
          eyes: nat.lt(46),
          hat: nat.lt(46),
          offset: z.int().min(-16).max(16),
          sleeve: color,
          skin: color
        })
        .refine((h) => h.hat < h.eyes)
    ),
    souvenirs: z
      .array(text)
      .length(10)
      .refine((a) => new Set(a).size === a.length)
  })
  .superRefine((data, ctx) => {
    const indices = new Set<number>()
    for (const id of routeIds) {
      const path = data.journeys[id],
        idx = data.routes[id].idx
      const report = (message: string) => ctx.addIssue({ code: 'custom', path: [id], message })
      if (indices.has(idx)) report('Повтор индекса старого маршрута')
      indices.add(idx)
      if (path[0] !== 'street1' || !path.includes('car') || !['street2', 'office'].includes(path.at(-1)!))
        report('Проверь начало, поезд и финиш')
      if (path.includes('mcd') !== (id === 'R07')) report('Проверь контроль МЦД')
      if (id !== 'R07' && !path.includes(data.choices[id].zone)) report('Развилка недостижима')
      for (const [i, s] of path.entries())
        if (s === 'car' && !['mcd', 'mck', 'platform'].includes(path[i - 1]!))
          report('Нет посадки перед вагоном')
    }
  })
