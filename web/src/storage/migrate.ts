import { fromIndex, fromNumber, heroIds, routeIds, routes } from '../content/catalog'
import { fresh, unlock, profileSchema, type Profile } from '../domain/profile'
import { equip } from '../domain/week'
import { clamp } from '../sim/model'
function obj(o: unknown): Record<string, unknown> {
  return o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : {}
}
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const num = (n: unknown, fallback = 0) =>
  typeof n === 'number' && Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) ? v : '')
function step1(s: Record<string, unknown>) {
  return { ...s, sv: 2, heroes: obj(s.heroes), wallet: obj(s.wallet) }
}
function step2(s: Record<string, unknown>) {
  return { ...s, sv: 3, learnOne: obj(s.learnOne) }
}
export function migrate(raw: string, rotation = false): Profile {
  const source = obj(JSON.parse(raw))
  if (source.v !== 1 || ![undefined, 1, 2, 3].includes(source.sv as number))
    throw Error('Неизвестный формат старого профиля')
  const v = num(source.sv, 1)
  const s: Record<string, unknown> = v === 3 ? source : step2(v === 1 ? step1(source) : source)
  const p = fresh(),
    r = obj(s.routes),
    w = obj(s.wallet),
    st = obj(s.streak),
    vol = obj(s.vol),
    tb = obj(s.tbest)
  p.source = v
  p.legacy = raw
  p.career = Math.max(
    num(s.career),
    Object.values(tb).reduce<number>((sum, n) => sum + num(n), 0)
  )
  p.days = num(r.days, num(s.dayN))
  p.lastDay = p.days
  p.streak = num(st.n)
  p.bestStreak = Math.max(num(st.best), p.streak)
  const floor = ['', 'street1', 'street2', '', 'bcgate', 'mck', 'mcd'].reduce(
    (m, k, i) => (k && arr(s.unlocks4).includes(k) ? i + 1 : m),
    1
  )
  for (const [i, id] of routeIds.entries()) {
    if ((i > 0 && i < floor) || arr(r.open).some((n) => Number(n) === i + 1 && i > 0)) p.open.push(id)
    const idx = routes[id].idx
    p.best[id] = Math.max(num(obj(r.best)[i + 1]), num(tb[idx]))
    p.stars[id] = Math.min(3, Math.max(num(obj(r.stars)[i + 1]), num(obj(s.stars)[idx])))
  }
  p.seen = routeIds.filter((_, i) => arr(r.seen ?? r.open).includes(i + 1))
  p.owned = heroIds.filter(
    (id) => id === 'serega' || arr(obj(s.heroes).owned).includes(id) || (id === 'baba' && !!s.unlockedBaba)
  )
  p.weekendDone = !!s.weekendDone
  p.week.completed = Math.floor(p.days / 5)
  p.week.coffee = num(s.coffees)
  p.week.hare = num(s.hareOk)
  for (const [i, n] of [1, 5, 10].entries()) if (p.week.coffee >= n) p.week.owned.push(i + 7)
  for (const [i, n] of [5, 10, 20].entries()) if (p.week.hare >= n) p.week.owned.push(i + 4)
  const cosmetics = obj(s.cosmetics)
  for (const [id, key] of [
    'bag',
    'panama',
    'heart',
    'nightcap',
    'ears',
    'shades',
    'carrot',
    'cuppin',
    'scarf',
    'thermos'
  ].entries()) {
    if (arr(cosmetics.owned).includes(key) && !p.week.owned.includes(id)) p.week.owned.push(id)
    if (obj(cosmetics.on)[key]) equip(p, id)
  }
  for (const [i, tag] of ['learned', 'learned2', 'learned3', 'learned4'].entries())
    if (s[tag]) p.week.lessons.push(i)
  unlock(p)
  p.hero = p.owned.find((id) => id === s.hero) ?? 'serega'
  p.route = p.open.find((id) => id === fromNumber(r.cur)) ?? p.open.at(-1) ?? 'R01'
  p.wallet = {
    coins: num(w.coins, num(s.coins, 20)),
    tokens: num(w.tokens, 2),
    rides: num(w.rides),
    unlim: date(w.unlim),
    debt: num(w.debt)
  }
  p.daily = date(s.daily)
  p.quickBest = typeof s.escBest === 'number' && s.escBest > 0 ? s.escBest : 0
  for (const name of ['music', 'sfx', 'voice'] as const)
    p.prefs[name] = clamp(num(vol[name], p.prefs[name]), 0, 100)
  Object.assign(p.prefs, {
    mute: !!s.mute,
    calm: !!(s.calm || s.calmIntro),
    haptic: !s.noHaptic,
    rotated: rotation,
    tutorial: true
  })
  const ss = obj(s.segSave),
    day = obj(s.day)
  if (s.segSave && !day.done) {
    const byNumber = fromNumber(ss.route),
      byIndex = fromIndex(ss.idx)
    const conflict = ss.route != null && (!byNumber || byNumber !== byIndex)
    const route = conflict ? undefined : byIndex
    const valid =
      !!route &&
      p.open.includes(route) &&
      typeof ss.seed === 'number' &&
      ss.seed === day.seed &&
      typeof ss.tLeft === 'number' &&
      ss.tLeft > 0 &&
      ss.tLeft <= 600 &&
      ['street1', 'metro', 'street2', 'mck', 'mcd', 'bc'].includes(String(ss.seg))
    if (valid) p.route = route
    p.migration = {
      issue: !valid ? 'ambiguous' : 'incomplete',
      route: route ?? null,
      zone:
        ss.seg === 'mcd'
          ? 'mcd'
          : ss.seg === 'mck'
            ? 'mck'
            : ss.seg === 'bc'
              ? 'office'
              : ss.seg === 'street2'
                ? 'street2'
                : ss.seg === 'metro'
                  ? 'gate'
                  : 'street1',
      seconds: typeof ss.tLeft === 'number' ? clamp(ss.tLeft, 0, 600) : 0,
      seed: num(ss.seed)
    }
  }
  return profileSchema.parse(p)
}
