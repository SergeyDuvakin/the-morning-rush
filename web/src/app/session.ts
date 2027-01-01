import { closeWeekend } from '../domain/week'
import { rememberWeek } from '../sim/encounters'
import { migrate } from '../storage/migrate'
import { Store, parseProfile } from '../storage/store'
import { fresh, bonus, type Profile } from '../domain/profile'
import { type Run, type Mode } from '../sim/model'
import { createRun, arrive, restart } from '../sim/plan'
import { settle, outcome } from '../domain/result'
import { quickReward } from '../domain/profile'
export const today = () => new Date(Date.now() + 10800000).toISOString().slice(0, 10)
export const seedFor = (p: Profile) => ((p.days + 1) * 1597334677 + 8076) >>> 0
export class Session {
  p = fresh()
  store = new Store()
  current: Run | null = null
  pending: Profile | null = null
  reward = 0
  failure = ''
  readonly scope = import.meta.env.DEV
    ? new URLSearchParams(location.search).has('e2e')
      ? 'test'
      : 'dev'
    : location.pathname.replace(/index\.html$/, '') === '/the-morning-rush/'
      ? 'prod'
      : 'preview.' + location.pathname.replace(/index\.html$/, '')
  async open() {
    this.p = await this.store.open(this.scope, this.scope === 'prod')
    bonus(this.p, today())
    if (this.p.run?.status === 'late' || this.p.run?.status === 'depot') this.current = this.p.run
    else if (this.p.receipt && this.p.last) this.current = this.p.last
  }
  begin(mode: Mode, run?: Run, chapter = 0) {
    const p = this.p
    if (!run && mode === 'ranked' && p.migration) throw Error('Нужно завершить перенос')
    const next =
      run ??
      createRun(
        mode,
        seedFor(p),
        p.days + 1,
        p.serial + 1,
        mode === 'tutorial' ? 'serega' : p.hero,
        p.wallet,
        p.daily,
        mode === 'ranked' ? p.route : 'R01',
        chapter
      )
    if (mode !== 'quick') p.serial = Math.max(p.serial, next.attempt)
    if (mode === 'ranked') {
      if (!run) rememberWeek(next, p.last)
      p.run = next
      p.receipt = null
    }
    if (mode === 'tutorial') p.lesson = next
    if (mode === 'weekend') p.week.run = next
    this.current = next
  }
  repeat(practice = false) {
    const r = this.current!
    const next = restart(r, Math.max(this.p.serial + 1, r.attempt + 1), practice)
    this.begin(next.mode, next)
  }
  restore() {
    const m = this.p.migration!
    const r = createRun(
      'ranked',
      m.seed,
      this.p.days + 1,
      this.p.serial + 1,
      this.p.hero,
      this.p.wallet,
      this.p.daily,
      m.route && this.p.open.includes(m.route) ? m.route : 'R01'
    )
    r.imperfect = true
    if (m.issue === 'incomplete' && r.plan.includes(m.zone)) {
      arrive(r, r.plan.indexOf(m.zone))
      r.left = Math.max(1, Math.min(r.total, Math.round(m.seconds * 60)))
      r.paid = ['street2', 'office', 'mck'].includes(m.zone)
    }
    this.p.migration = null
    this.p.route = r.route
    this.begin('ranked', r)
  }
  finish() {
    const r = this.current!,
      p = this.p
    if ((r.mode === 'ranked' && r.status === 'office') || r.mode === 'practice') settle(p, r)
    if (r.mode === 'quick') this.reward = quickReward(p, r)
    p.serial = Math.max(p.serial, r.attempt)
    if (r.mode === 'tutorial') {
      p.prefs.tutorial = true
      p.lesson = null
      if (!p.week.lessons.includes(r.extra.chapter)) p.week.lessons.push(r.extra.chapter)
    }
    if (r.mode === 'weekend') closeWeekend(p, r.extra.chapter)
  }
  result() {
    return this.current ? outcome(this.current) : null
  }
  async readImport(file: File) {
    if (file.size > 2097152) throw Error('Файл больше 2 МиБ')
    const raw = await file.text()

    const data: unknown = JSON.parse(raw)
    const next =
      data && typeof data === 'object' && 'v' in data && !('schema' in data) ? migrate(raw) : parseProfile(data)

    this.pending = next
  }
}
