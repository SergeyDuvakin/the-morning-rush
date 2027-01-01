import { timetableSchema, planDay, stopInterval, stopOpens } from './timetable'
import {
  scheduledPlans,
  hasConnections,
  passageLead,
  replyLead,
  hasFlow,
  inspectionTicks,
  readingTicks
} from './rules'
import { z } from 'zod'
import { heroIds, journeys, lessons, outings, routeIds, zones, tasks } from '../content/catalog'
export const nat = z.int().min(0).max(1e12)
const seconds = nat.lte(600 * 60)
export const extras = () => ({
  validated: false,
  risk: false,
  checked: false,
  charged: false,
  coffee: false,
  taxi: false,
  taken: false,
  counter: true,
  issuing: 0,
  issued: false,
  secret: false,
  pass: false,
  lift: false,
  stairs: false,
  ride: false,
  coffeeTime: 0,
  waiting: 0,
  floor: 0,
  battery: 0,
  chapter: 0,
  daze: 0,
  hint: 0,
  crossingHold: 0,
  floorsEnergy: 100,
  briskSteps: true,
  stride: 0,
  walking: 0,
  helped: false,
  escort: false,
  speaker: null,
  offer: null,
  view: null,
  found: 0,
  bird: 0,
  flock: 0,
  busStart: 0,
  fork: 0,
  shortExit: false,
  boss: 0
})
const extraSchema = z.object({
  fork: nat.lte(2).default(0),
  shortExit: z.boolean().default(false),
  validated: z.boolean(),
  inspection: nat.lte(inspectionTicks).optional(),
  reading: z.object({ slot: nat.min(1).max(2), used: nat.min(1).max(readingTicks) }).optional(),
  readTicks: nat.optional(),
  risk: z.boolean(),
  checked: z.boolean(),
  charged: z.boolean(),
  coffee: z.boolean(),
  taxi: z.boolean(),
  taken: z.boolean(),
  counter: z.boolean().default(false),
  issuing: nat.default(0),
  issued: z.boolean().default(false),
  secret: z.boolean(),
  pass: z.boolean(),
  lift: z.boolean(),
  stairs: z.boolean(),
  ride: z.boolean(),
  coffeeTime: nat,
  waiting: nat,
  floor: nat.lte(14),
  battery: nat,
  chapter: nat.lte(3),
  daze: nat,
  hint: nat,
  crossingHold: nat.default(0),
  floorsEnergy: nat.lte(100).default(100),
  briskSteps: z.boolean().default(false),
  stride: z.number().min(0).max(20).default(0),
  walking: nat.lte(6).default(0),
  helped: z.boolean().default(false),
  passage: z
    .object({ stop: nat.lte(12), door: z.literal([331, -117]), moved: z.boolean(), paid: z.boolean() })
    .optional(),
  contact: z.object({ scene: nat.lte(20), kind: nat.lte(11), story: nat.lte(3), replyAt: seconds }).optional(),
  weekStories: z
    .array(
      z.object({
        day: nat.positive(),
        scene: nat.lte(20),
        kind: nat.lte(11),
        story: nat.lte(3),
        helped: z.boolean()
      })
    )
    .max(15)
    .optional(),
  escort: z.boolean().default(false),
  speaker: z
    .object({ id: nat, until: nat, line: nat.lte(18) })
    .nullable()
    .default(null),
  offer: z
    .object({ origin: z.union([z.literal(-448), z.literal(0)]), since: nat, accepted: nat.nullable() })
    .nullable()
    .default(null),
  view: z.number().min(-448).max(0).nullable().default(null),
  found: nat.lte(2).default(0),
  bird: nat.default(0),
  flock: nat.default(0),
  busStart: nat.default(0),
  boss: nat.lte(2)
})
const point = z.object({ x: z.number().min(-490).max(480), y: z.number().min(0).max(207) })
export type Point = z.infer<typeof point>
const velocity = z.number().min(-256).max(256)
const passenger = point.extend({
  id: nat,
  home: point,
  lane: z.int().min(-1).max(1),
  kind: nat.lte(11),
  mass: z.number().min(0.5).max(3),
  yielding: nat,
  told: nat,
  impulse: velocity.optional(),
  stride: z.number().min(0).max(16).optional(),
  gait: nat.lte(12).optional(),
  facing: z.union([z.literal(-1), z.literal(1)]).optional(),
  turn: nat.lte(8).optional(),
  offset: velocity
})
export type Passenger = z.infer<typeof passenger>
export const walletSchema = z.object({
  coins: nat,
  tokens: nat,
  rides: nat,
  unlim: z.string().max(10),
  debt: nat
})
export type Wallet = z.infer<typeof walletSchema>
export const statuses = ['active', 'office', 'late', 'depot', 'escaped', 'missed', 'learned'] as const
const checkpoint = z.object({
  extra: extraSchema.default(extras),
  planVersion: z.literal([1, ...scheduledPlans] as const),
  schedule: timetableSchema.optional(),
  route: z.enum(routeIds),
  hero: z.enum(heroIds),
  mode: z.enum(['ranked', 'quick', 'practice', 'tutorial', 'weekend']),
  dayId: nat,
  attempt: nat,
  seed: nat,
  random: nat,
  task: nat.lte(tasks.length - 1),
  plan: z.array(z.enum(zones)).min(1).max(30),
  index: nat,
  zone: z.enum(zones),
  tick: nat,
  elapsed: nat,
  left: seconds,
  total: seconds.gte(1),
  penalties: nat,
  lastPush: nat,
  status: z.enum(statuses),
  focus: point
    .extend({ dx: velocity, dy: velocity, bypass: z.boolean(), holding: z.boolean() })
    .nullable()
    .default(null),
  player: point.extend({ vx: velocity, vy: velocity, dir: z.int().min(-1).max(1) }),
  people: z.array(passenger).max(48),
  spent: walletSchema,
  paid: z.boolean(),
  passDate: z.string().max(10),
  initial: walletSchema,
  tally: z.object({
    score: nat,
    pushHits: nat,
    scandals: nat,
    courtesy: nat,
    bestComfort: nat.lte(3),
    asked: nat,
    gripped: z.boolean(),
    assisted: z.boolean()
  }),
  nerves: z.number().min(0).max(115),
  anger: z.number().min(0).max(100),
  crush: nat,
  tired: z.boolean(),
  cool: nat,
  askCool: nat,
  immune: nat,
  comfort: nat.lte(3),
  hold: nat,
  seatGiven: z.boolean(),
  asleep: z.boolean(),
  missed: z.boolean(),
  nearDoor: z.boolean(),
  selectedDoor: z.boolean().default(false),
  buffer: nat,
  stall: nat,
  nearest: z.number().nonnegative(),
  rest: nat,
  crossed: z.boolean(),
  asked: z.boolean(),
  granted: nat,
  notice: z.string().max(100),
  noticeUntil: nat,
  zoneStart: nat,
  started: z.boolean(),
  imperfect: z.boolean()
})
// Только при чтении сохранения. Проход может относиться к уже пройденной остановке.
export const workWeek = (day: number) => Math.floor((day - 1) / 5)
function validEvents(r: z.infer<typeof checkpoint>) {
  const history = r.extra.weekStories
  if (history) {
    if (!hasFlow(r.planVersion)) return false
    let order = -1,
      previousDay = 0,
      count = 0
    for (const entry of history) {
      const key = entry.day * 32 + entry.scene
      count = entry.day === previousDay ? count + 1 : 1
      if (key <= order || count > 3 || entry.day > r.dayId || workWeek(entry.day) !== workWeek(r.dayId))
        return false
      if (entry.day === r.dayId && (entry.scene > r.index || r.plan[entry.scene] !== 'car')) return false
      order = key
      previousDay = entry.day
    }
  }
  const { contact, passage, helped } = r.extra
  if (!contact && !passage) return true
  const service = r.schedule?.service[r.index]
  if (!hasConnections(r.planVersion) || r.zone !== 'car' || !service) return false
  const intermediate = service.stops.length - 1
  if (passage) {
    const opens = passage.stop * stopInterval + stopOpens
    if (
      passage.stop >= intermediate ||
      r.elapsed < opens - passageLead ||
      (passage.paid && (!passage.moved || r.elapsed < opens))
    )
      return false
  }
  if (!contact) return true
  if (!helped || contact.scene !== r.index || !r.people.some((p) => p.id === 1 && p.kind === contact.kind))
    return false
  const at = contact.replyAt
  return (
    at === 0 ||
    at === service.doorAt - replyLead ||
    (at % stopInterval === stopOpens && at < intermediate * stopInterval)
  )
}
export const runSchema = checkpoint.refine(
  (r) =>
    validEvents(r) &&
    r.plan[r.index] === r.zone &&
    r.left <= r.total &&
    ((r.extra.readTicks === undefined && !r.extra.reading) ||
      (hasFlow(r.planVersion) &&
        r.extra.readTicks !== undefined &&
        r.extra.readTicks >= (r.extra.reading?.used ?? 0) &&
        r.extra.readTicks <= Math.min(r.tick, (r.index + 1) * 2 * readingTicks))) &&
    (r.extra.inspection === undefined ||
      (hasFlow(r.planVersion) &&
        r.route === 'R07' &&
        r.extra.fork === 2 &&
        r.zone === 'mcd' &&
        !r.extra.validated &&
        r.extra.inspection > 0)) &&
    (r.player.x >= 0 || (r.planVersion >= 4 && ['street1', 'street2', 'car'].includes(r.zone))) &&
    (!r.extra.busStart ||
      (r.planVersion >= 4 &&
        r.zone === 'bus' &&
        r.extra.busStart <= r.elapsed &&
        r.elapsed - r.extra.busStart <= 480)) &&
    (r.planVersion < 3 || r.extra.counter) &&
    (!r.extra.issuing ||
      (r.zone === 'gate' &&
        !r.extra.issued &&
        !r.paid &&
        r.extra.issuing > r.elapsed &&
        r.extra.issuing <= r.elapsed + 108)) &&
    (!r.extra.issued || r.initial.tokens > 0 || r.spent.coins >= 5) &&
    (r.planVersion === 1
      ? !r.schedule
      : (r.mode === 'ranked' || r.mode === 'practice') &&
        !!r.schedule &&
        r.total === r.schedule.seconds * 60 &&
        JSON.stringify(r.schedule) ===
          JSON.stringify(timetableSchema.parse(planDay(r.route, r.dayId, r.seed, r.planVersion)))) &&
    r.plan.join('/') ===
      (r.mode === 'quick'
        ? 'car'
        : r.mode === 'tutorial'
          ? lessons[r.extra.chapter]?.join('/')
          : r.mode === 'weekend'
            ? outings[r.extra.chapter]
            : journeys[r.route].join('/')) &&
    new Set(r.people.map((p) => p.id)).size === r.people.length,
  'Invalid checkpoint'
)
export type Run = z.infer<typeof runSchema>
export type Mode = Run['mode']
export type Input = { x: number; y: number; action?: string; push?: boolean }
export const idle: Input = { x: 0, y: 0 }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const clamp = (n: number, l: number, h: number) => Math.max(l, Math.min(n, h))
export const round = (n: number) => Math.round(n * 1024) / 1024
export function random(r: { random: number }) {
  r.random = (Math.imul(1664525, r.random) + 1013904223) >>> 0
  return r.random / 4294967296
}
export const doors = (r: Run) =>
  r.mode === 'quick'
    ? 360
    : r.mode === 'tutorial'
      ? 180
      : r.schedule?.service[r.index]?.doorAt || (r.zone === 'platform' ? 360 : 1080)
export const opening = (r: Run) =>
  r.zone === 'platform' ? doors(r) + Math.max(0, Math.floor((r.elapsed - doors(r)) / 720)) * 720 : doors(r)
export const atDoor = (p: Point) => Math.abs(p.x - 331) <= 14 && p.y >= 100 && p.y <= 116
export const carOrigin = (r: Run) => (r.zone === 'car' && r.player.x < 0 ? -448 : 0)
export const localPoint = (r: Run, target: Point) =>
  carOrigin(r) ? { x: target.x - 448, y: target.y } : target
export const byDoor = (r: Run) =>
  atDoor({ x: r.player.x - carOrigin(r), y: r.player.y }) ||
  (r.selectedDoor && Math.abs(r.player.x - carOrigin(r) - 331) <= 17 && r.player.y >= 100 && r.player.y <= 119)
// Сначала выходят пассажиры. На загруженных платформах остаётся от 5 до 8 с.
export function boardingTicks(r: Run) {
  if (r.zone !== 'platform' || r.planVersion < 3 || r.route === 'R01') return 480
  return 480 - 60 * Math.min(3, Math.floor(Number(r.route.slice(-1)) / 2))
}
export const doorOpen = (r: Run) => r.elapsed >= opening(r) && r.elapsed < opening(r) + boardingTicks(r)
export const door = { x: 331, y: 106 }
export const pole = { x: 158, y: 117 },
  seat = { x: 215, y: 113 },
  corner = { x: 92, y: 107 }
export const desk = { x: 141, y: 117 }
export const gate = { x: 241, y: 133 }
export const startWallet = (): Wallet => ({ coins: 20, tokens: 2, rides: 0, unlim: '', debt: 0 })
