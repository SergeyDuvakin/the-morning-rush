import { z } from 'zod'
import { heroIds, routeIds, zones } from '../content/catalog'
import { currentBuild } from '../domain/profile'
import { statuses, type Run } from '../sim/model'

// В отчёт проходят только известные категории и численные параметры.
// Проверка применяется и к старому содержимому localStorage.
const n = z.number().finite().min(0).max(1e12)
const zone = z.enum(zones)
const metrics = z.object({
  fps_p50: n,
  frame_ms_p95: n,
  frame_ms_p99: n,
  long_frames: n,
  auto_pause: n,
  frames: n
})
const fields = {
  app_boot: z.object({
    boot_ms: n,
    pwa: z.boolean(),
    vw: n,
    vh: n,
    dpr: n,
    os_family: z.enum(['Android', 'iOS', 'desktop'])
  }),
  trip_start: z.object({
    route_id: z.enum(routeIds),
    hero_id: z.enum(heroIds),
    day_num: n,
    plan_ver: n,
    mode: z.enum(['ranked', 'practice', 'weekend', 'tutorial', 'quick']),
    resumed: z.boolean()
  }),
  zone_enter: z.object({ zone, t_left_s: n }),
  zone_exit: z.object({ zone, duration_s: n, t_left_s: n, scandal: n, perf: metrics.optional() }),
  tutorial_step: z.object({ step_id: n, elapsed_s: n, skipped: z.boolean() }),
  trip_end: z.object({
    outcome: z.enum(statuses).or(z.enum(['skip', 'replaced'])),
    stars: n,
    route_id: z.enum(routeIds),
    last_zone: zone,
    elapsed_s: n
  }),
  session_end: z.object({ total_s: n, trips_count: n, days_since_first: n }),
  client_error: z.object({
    category: z.enum(['error', 'rejection', 'art']),
    src_line: n,
    zone: zone.nullable()
  }),
  storage_event: z.object({ kind: z.enum(['migrate', 'rollback', 'quota', 'temporary', 'read', 'write']) }),
  perf_sample: metrics.extend({ route_id: z.enum(routeIds).optional() })
}
type Kind = keyof typeof fields
type Entry = { event: Kind; ver: string; sid: number; at_s: number; origin_day: number; data: object }
const header = z.object({
  event: z.string(),
  ver: z.string().regex(/^\d+\.\d+\.\d+(-alpha\.\d+)?$/),
  sid: n,
  at_s: n,
  origin_day: n,
  data: z.unknown()
})
function validated(value: unknown) {
  const out: Entry[] = []
  if (!Array.isArray(value)) return out
  for (const raw of value.slice(-50)) {
    const h = header.safeParse(raw)
    if (!h.success || !Object.hasOwn(fields, h.data.event)) continue
    const event = h.data.event as Kind
    const d = fields[event].safeParse(h.data.data)
    if (d.success) out.push({ ...h.data, event, data: d.data })
  }
  return out
}

export class FrameTimes {
  private bins = new Uint32Array(10001)
  private count = 0
  private slow = 0
  private pauses = 0
  add(dt: number, pause: boolean) {
    if (dt <= 0 || !Number.isFinite(dt)) return
    const i = Math.max(1, Math.min(10000, Math.round(dt * 10)))
    this.bins[i] = this.bins[i]! + 1
    this.count++
    if (dt > 50) this.slow++
    if (pause) this.pauses++
  }
  private percentile(p: number) {
    let remaining = Math.ceil(this.count * p)
    for (let i = 0; i < this.bins.length; i++) if ((remaining -= this.bins[i]!) <= 0) return i / 10
    return 0
  }
  snapshot() {
    const median = this.percentile(0.5)
    return {
      frames: this.count,
      fps_p50: median ? Math.round(1000 / median) : 0,
      frame_ms_p95: this.percentile(0.95),
      frame_ms_p99: this.percentile(0.99),
      long_frames: this.slow,
      auto_pause: this.pauses
    }
  }
  reset() {
    this.bins.fill(0)
    this.count = this.slow = this.pauses = 0
  }
}
export const reportKey = (scope: string) => 'the-morning-rush.diagnostics.' + scope
export function removeReport(scope: string) {
  try {
    localStorage.removeItem(reportKey(scope))
    return true
  } catch {
    return false
  }
}
const sessionId = () => crypto.getRandomValues(new Uint32Array(1))[0]!
export class Diagnostics {
  private entries: Entry[] = []
  private errors = new Set<string>()
  private sid = sessionId()
  private since = performance.now()
  private startDay = Math.floor(Date.now() / 86400000)
  private trips = 0
  private ended = false
  private zoneTick = 0
  private active: Run | null = null
  readonly frames = new FrameTimes()
  private readonly section = new FrameTimes()
  frame(dt: number, pause: boolean) {
    this.frames.add(dt, pause)
    this.section.add(dt, pause)
  }
  memoryOnly = false
  constructor(private scope: string) {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(reportKey(scope))
    } catch {
      this.memoryOnly = true
    }
    if (raw && raw.length <= 64000) {
      try {
        const obj: unknown = JSON.parse(raw)
        this.entries = validated(obj)
        const first = this.entries[0]
        if (first) this.startDay = first.origin_day
      } catch {
        this.entries = []
      }
    }
  }
  record<K extends Kind>(event: K, data: z.input<(typeof fields)[K]>) {
    const valid = fields[event].safeParse(data)
    if (!valid.success) return
    if (this.entries.length >= 50) this.entries.shift()
    this.entries.push({
      ver: currentBuild,
      sid: this.sid,
      at_s: this.seconds(),
      origin_day: this.startDay,
      event,
      data: valid.data
    })
    if (this.memoryOnly) return
    try {
      localStorage.setItem(reportKey(this.scope), this.text())
    } catch {
      this.memoryOnly = true
    }
  }
  private seconds() {
    return Math.max(0, Math.floor((performance.now() - this.since) / 1000))
  }
  text() {
    return JSON.stringify(this.entries)
  }
  clear() {
    this.entries.length = 0
    this.startDay = Math.floor(Date.now() / 86400000)
    this.errors.clear()
    return removeReport(this.scope)
  }
  boot() {
    const ua = navigator.userAgent
    this.record('app_boot', {
      boot_ms: Math.round(performance.now()),
      pwa: matchMedia('(display-mode: standalone)').matches,
      vw: innerWidth,
      vh: innerHeight,
      dpr: devicePixelRatio || 1,
      os_family: /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : 'desktop'
    })
  }
  error(category: 'error' | 'rejection' | 'art', src_line = 0) {
    const zone = this.active?.zone ?? null
    const id = category + '-' + src_line + '-' + zone
    if (this.errors.size >= 5 || this.errors.has(id)) return
    this.errors.add(id)
    this.record('client_error', { category, src_line, zone })
  }
  begin(r: Run) {
    if (r === this.active) return
    if (this.active) this.finish(0, 'replaced')
    this.trips++
    this.active = r
    this.frames.reset()
    this.record('trip_start', {
      mode: r.mode,
      route_id: r.route,
      hero_id: r.hero,
      day_num: r.dayId,
      plan_ver: r.planVersion,
      resumed: r.tick > 0
    })
    this.enter(r)
  }
  private enter(r: Run) {
    this.section.reset()
    this.zoneTick = r.tick
    this.record('zone_enter', { zone: r.zone, t_left_s: Math.ceil(r.left / 60) })
  }
  change(prev: Run['zone'], r: Run) {
    this.exit(prev, r)
    this.enter(r)
  }
  private exit(prev: Run['zone'], r: Run) {
    this.record('zone_exit', {
      zone: prev,
      duration_s: Math.max(0, (r.tick - this.zoneTick) / 60),
      t_left_s: Math.ceil(r.left / 60),
      scandal: r.tally.scandals,
      perf: this.section.snapshot()
    })
  }
  finish(stars: number, reason?: 'skip' | 'replaced') {
    const r = this.active
    if (!r) return
    this.exit(r.zone, r)
    if (r.mode === 'tutorial')
      this.record('tutorial_step', {
        step_id: r.extra.chapter,
        elapsed_s: r.tick / 60,
        skipped: reason === 'skip'
      })
    this.record('trip_end', {
      outcome: reason ?? r.status,
      stars,
      route_id: r.route,
      last_zone: r.zone,
      elapsed_s: r.tick / 60
    })
    this.record('perf_sample', { ...this.frames.snapshot(), route_id: r.route })
    this.active = null
  }
  hide() {
    if (this.ended) return
    this.ended = true
    if (this.active) this.record('perf_sample', { ...this.frames.snapshot(), route_id: this.active.route })
    this.record('session_end', {
      total_s: this.seconds(),
      trips_count: this.trips,
      days_since_first: Math.max(0, Math.floor(Date.now() / 86400000) - this.startDay)
    })
  }
  restore() {
    if (!this.ended) return
    this.ended = false
    this.sid = sessionId()
    this.since = performance.now()
    this.trips = 0
    this.errors.clear()
    this.frames.reset()
    this.active = null
    this.boot()
  }
  install() {
    window.addEventListener('error', (e) => this.error('error', e.lineno))
    window.addEventListener('unhandledrejection', () => this.error('rejection'))
    window.addEventListener('pagehide', () => this.hide())
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) this.restore()
    })
  }
  async copy(root: HTMLElement) {
    const status = root.querySelector<HTMLElement>('[role=status]')!
    const area = root.querySelector('textarea')!
    const text = this.text()
    try {
      await navigator.clipboard.writeText(text)
      status.textContent = 'Скопировано. Проверь отчёт перед отправкой.'
    } catch {
      status.textContent = 'Скопируй выделенный текст.'
      area.hidden = false
      area.value = text
      area.focus()
      area.select()
    }
    status.scrollIntoView({ block: 'nearest' })
  }
}
