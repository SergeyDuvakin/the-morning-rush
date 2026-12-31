import { z } from 'zod'
import {
  heroIds,
  routeIds,
  heroes,
  routes,
  numberText,
  formatDays,
  type HeroId,
  type RouteId
} from '../content/catalog'
import { nat, runSchema, startWallet, walletSchema, type Run } from '../sim/model'
const volume = nat.lte(100)
const date = z.string().regex(/^(?:\d{4}-\d{2}-\d{2})?$/)
export const receiptSchema = z.object({
  dayId: nat,
  route: z.enum(routeIds),
  attempt: nat,
  stars: nat.lte(3),
  coins: nat,
  points: nat,
  task: z.boolean(),
  won: z.boolean(),
  time: nat,
  city: z.string().max(8),
  margin: nat,
  personal: z.boolean()
})
export type Receipt = z.infer<typeof receiptSchema>
export const newWeek = () => ({
  completed: 0,
  run: null,
  coffee: 0,
  hare: 0,
  owned: [] as number[],
  equipped: [] as number[],
  lessons: [] as number[]
})
const weekSchema = z.object({
  completed: nat,
  run: runSchema.nullable(),
  coffee: nat,
  hare: nat,
  owned: z.array(nat.lte(9)).max(10),
  equipped: z.array(nat.lte(9)).max(5).default([]),
  lessons: z.array(nat.lte(3)).max(4)
})
export const profileSchema = z
  .object({
    week: weekSchema.default(newWeek),
    schema: z.literal(4),
    contentVersion: z.literal(1),
    revision: nat,
    createdAt: z.int().nonnegative(),
    updatedAt: z.int().nonnegative(),
    build: z.string().max(32),
    source: nat.lte(3),
    career: nat,
    days: nat,
    streak: nat,
    bestStreak: nat,
    lastDay: nat,
    serial: nat,
    route: z.enum(routeIds),
    open: z.array(z.enum(routeIds)).max(8),
    seen: z.array(z.enum(routeIds)).max(8),
    best: z.partialRecord(z.enum(routeIds), nat),
    stars: z.partialRecord(z.enum(routeIds), nat.lte(3)),
    hero: z.enum(heroIds),
    owned: z.array(z.enum(heroIds)).max(8),
    wallet: walletSchema,
    daily: date,
    quickWins: nat.lte(5),
    quickBest: z.number().nonnegative(),
    weekendDone: z.boolean(),
    prefs: z.object({
      music: volume,
      sfx: volume,
      voice: volume,
      mute: z.boolean(),
      calm: z.boolean(),
      haptic: z.boolean(),
      left: z.boolean(),
      large: z.boolean(),
      rotated: z.boolean(),
      tutorial: z.boolean()
    }),
    run: runSchema.nullable(),
    last: runSchema.nullable(),
    lesson: runSchema.nullable(),
    receipt: receiptSchema.nullable(),
    migration: z
      .object({
        issue: z.enum(['ambiguous', 'incomplete', 'unavailable']),
        route: z.enum(routeIds).nullable(),
        zone: z.enum(['street1', 'gate', 'street2', 'mcd', 'mck', 'office']),
        seconds: z.number().min(0).max(600),
        seed: nat
      })
      .nullable(),
    legacy: z.string().max(2 ** 19)
  })
  .refine(
    (p) =>
      p.open.includes(p.route) &&
      p.open.includes('R01') &&
      p.owned.includes(p.hero) &&
      p.owned.includes('serega') &&
      p.streak <= p.bestStreak &&
      (!p.run ||
        (p.run.mode === 'ranked' &&
          p.run.route === p.route &&
          p.run.dayId === p.days + 1 &&
          p.owned.includes(p.run.hero))) &&
      (!p.run ||
        (p.run.spent.coins <= p.wallet.coins &&
          p.run.spent.rides <= p.wallet.rides &&
          p.run.spent.tokens <= p.wallet.tokens &&
          ['active', 'late', 'depot'].includes(p.run.status))) &&
      (!p.lesson || (p.lesson.mode === 'tutorial' && p.lesson.status === 'active')) &&
      (!p.last || p.last.mode === 'ranked') &&
      (!p.week.run || (p.week.run.mode === 'weekend' && p.week.run.status === 'active')) &&
      new Set(p.open).size === p.open.length &&
      new Set(p.owned).size === p.owned.length,
    'Inconsistent profile'
  )
export type Profile = z.infer<typeof profileSchema>
export const currentBuild = '5.0.0-alpha.11'
export function fresh(): Profile {
  return {
    week: newWeek(),
    schema: 4,
    contentVersion: 1,
    revision: 0,
    createdAt: 0,
    updatedAt: 0,
    build: currentBuild,
    source: 0,
    career: 0,
    days: 0,
    streak: 0,
    bestStreak: 0,
    lastDay: 0,
    serial: 0,
    route: 'R01',
    open: ['R01'],
    seen: ['R01'],
    best: {},
    stars: {},
    hero: 'serega',
    owned: ['serega'],
    wallet: startWallet(),
    daily: '',
    quickWins: 0,
    quickBest: 0,
    weekendDone: false,
    prefs: {
      music: 60,
      sfx: 80,
      voice: 80,
      mute: false,
      calm: false,
      haptic: true,
      left: false,
      large: false,
      rotated: false,
      tutorial: false
    },
    run: null,
    last: null,
    lesson: null,
    receipt: null,
    migration: null,
    legacy: ''
  }
}
export function unlock(p: Profile) {
  p.open = routeIds.filter(
    (id) => p.open.includes(id) || p.days >= routes[id].days || p.career >= routes[id].points
  )
  p.owned = heroIds.filter(
    (id) => p.owned.includes(id) || (id === 'tima' ? p.weekendDone : p.career >= heroes[id].threshold)
  )
}
export function remaining(p: Profile, id: RouteId) {
  const route = routes[id]
  return p.open.includes(id)
    ? 'Доступен'
    : 'Ещё ' + numberText(route.points - p.career) + ' очк. или ' + formatDays(route.days - p.days)
}
export function selectRoute(p: Profile, id: RouteId, confirm = false) {
  if (!p.open.includes(id) || p.migration) return false
  if (p.route !== id && p.run) {
    if (!confirm) return false
    p.run = null
  }
  p.route = id
  if (!p.seen.includes(id)) p.seen.push(id)
  return true
}
export function buyHero(p: Profile, id: HeroId) {
  if (p.run) return false
  unlock(p)
  if (!p.owned.includes(id)) {
    const { price } = heroes[id]
    if (!price || p.wallet.coins < price) return false
    p.wallet.coins -= price
    p.owned.push(id)
  }
  p.hero = id
  return true
}
export function bonus(p: Profile, day: string) {
  if (day <= p.daily) return false
  p.quickWins = 0
  p.wallet.coins += 10
  p.wallet.tokens++
  p.daily = day
  return true
}
export function quickReward(p: Profile, r: Run) {
  if (r.mode !== 'quick' || r.status !== 'escaped' || r.attempt <= p.serial) return 0
  p.serial = r.attempt
  const t = Math.round(r.tick / 6) / 10
  if (!p.quickBest || t < p.quickBest) p.quickBest = t
  if (p.quickWins === 5) return 0
  p.quickWins++
  p.wallet.coins += 2
  return 2
}
