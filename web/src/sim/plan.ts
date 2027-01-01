import { entrance } from './forks'
import { platformStart } from './rail-entry'
import { currentPlan } from './rules'
import { meetAgain, rememberWeek } from './encounters'
import { extension, incline } from './space'
import { planDay } from './timetable'
import { journeys, taskFor, lessons, type RouteId, type Zone, type HeroId } from '../content/catalog'
import { type Run, type Mode, type Wallet, startWallet, extras } from './model'
import { populate } from './crowd'
export function arrive(r: Run, index: number) {
  const next = r.plan[index]
  if (!next) throw Error('Неизвестная зона')
  r.index = index
  r.zone = next
  r.extra.speaker = r.extra.offer = null
  r.extra.stride = r.extra.walking = 0
  r.extra.helped = r.extra.escort = false
  delete r.extra.passage
  delete r.extra.reading
  r.extra.view = null
  r.focus = null
  r.elapsed = 0
  r.zoneStart = r.tick
  r.missed = false
  r.asleep = false
  r.seatGiven = false
  r.extra.waiting = 0
  r.extra.ride = false
  r.extra.busStart = 0
  r.extra.flock = r.extra.bird = 0
  r.extra.taxi = false
  r.extra.hint = 0
  r.extra.daze = 0
  r.player = {
    x: next === 'car' && r.mode !== 'quick' ? 141 : 82,
    y: next === 'car' ? 122 : 135,
    vx: 0,
    vy: 0,
    dir: 1
  }
  const inclineDir = incline(r)
  if (inclineDir) Object.assign(r.player, { x: 256, y: inclineDir > 0 ? 101 : 172 })
  if (next === 'street1' || next === 'street2') r.player.x -= extension(r)
  Object.assign(r, {
    notice: '',
    noticeUntil: 0,
    asked: false,
    stall: 0,
    nearest: 999,
    crossed: false,
    comfort: 0,
    hold: 0,
    crush: 0,
    rest: 0,
    buffer: 0,
    granted: 0,
    selectedDoor: false,
    nearDoor: false
  })
  entrance(r)
  platformStart(r)
  populate(r)
  meetAgain(r)
}
export const duration = (route: RouteId, seed: number, day = 1) => planDay(route, day, seed).seconds
export function createRun(
  mode: Mode,
  seed: number,
  dayId: number,
  attempt: number,
  hero: HeroId = 'serega',
  initial: Wallet = startWallet(),
  passDate = '',
  route: RouteId = 'R01',
  chapter = 0
): Run {
  const plan: Zone[] =
    mode === 'quick'
      ? ['car']
      : mode === 'tutorial'
        ? [...lessons[chapter]!]
        : mode === 'weekend'
          ? [(['shop', 'garden', 'park'] as const)[chapter]!]
          : [...journeys[route]]
  const schedule = mode === 'ranked' || mode === 'practice' ? planDay(route, dayId, seed) : undefined
  const total =
    (mode === 'quick' ? 14 : mode === 'tutorial' ? 60 : mode === 'weekend' ? 45 : schedule!.seconds) * 60
  const r: Run = {
    mode,
    seed,
    attempt,
    dayId,
    hero,
    route,
    plan,
    planVersion: schedule ? currentPlan : 1,
    schedule,
    total,
    left: total,
    extra: { ...extras(), chapter },
    task: taskFor(route, dayId, initial.coins),
    random: (seed ^ 0x45d9f3b) >>> 0,
    index: 0,
    zone: plan[0]!,
    tick: 0,
    elapsed: 0,
    status: 'active',
    focus: null,
    player: { x: 82, y: 135, vx: 0, vy: 0, dir: 1 },
    people: [],
    initial: { ...initial },
    spent: { coins: 0, tokens: 0, rides: 0, unlim: '', debt: 0 },
    passDate,
    paid: false,
    tally: {
      score: 0,
      pushHits: 0,
      scandals: 0,
      courtesy: 0,
      bestComfort: 0,
      asked: 0,
      gripped: false,
      assisted: false
    },
    penalties: 0,
    nerves: hero === 'lena' ? 115 : 100,
    anger: 0,
    crush: 0,
    tired: false,
    cool: 0,
    askCool: 0,
    immune: 0,
    lastPush: 0,
    comfort: 0,
    hold: 0,
    seatGiven: false,
    asleep: false,
    missed: false,
    selectedDoor: false,
    nearDoor: false,
    buffer: 0,
    stall: 0,
    nearest: 999,
    rest: 0,
    crossed: false,
    asked: false,
    granted: 0,
    notice: '',
    noticeUntil: 0,
    zoneStart: 0,
    started: false,
    imperfect: false
  }
  arrive(r, 0)
  return r
}
export function restart(run: Run, attempt: number, practice = false) {
  const r = createRun(
    practice ? 'practice' : run.mode,
    run.seed,
    run.dayId,
    attempt,
    run.hero,
    run.initial,
    run.passDate,
    run.route,
    run.extra.chapter
  )
  r.schedule = run.schedule ? structuredClone(run.schedule) : undefined
  r.total = r.left = run.total
  r.planVersion = run.planVersion
  rememberWeek(r, run)
  r.extra.briskSteps = run.extra.briskSteps
  r.extra.counter = run.extra.counter
  r.random = (r.seed ^ 0x45d9f3b) >>> 0
  arrive(r, 0)
  r.task = run.task
  r.imperfect = run.imperfect
  return r
}
