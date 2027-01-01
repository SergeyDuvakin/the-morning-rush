import type { Run, Passenger } from '../sim/model'
import { camera, onBus } from '../sim/space'
import type { Event } from '../sim/step'

// Позиции хранятся отдельно от сущностей. Предыдущий такт нужен и для второго кадра на 120 Гц.
class Track<T extends { x: number; y: number }> {
  private previous?: T
  private fromX = 0
  private fromY = 0
  current!: T
  x = 0
  y = 0
  capture(point: T) {
    this.previous = point
    this.fromX = point.x
    this.fromY = point.y
  }
  project(point: T, fraction: number) {
    this.current = point
    const dx = point.x - this.fromX,
      dy = point.y - this.fromY
    if (this.previous !== point || fraction >= 1 || dx * dx + dy * dy > 64) {
      this.x = point.x
      this.y = point.y
    } else {
      this.x = this.fromX + dx * fraction
      this.y = this.fromY + dy * fraction
    }
  }
}
export type Spot = Track<Passenger>
export class Motion {
  readonly hero = new Track<Run['player']>()
  readonly people = Array.from({ length: 48 }, () => new Track<Passenger>())
  view = 0
  fraction = 1
  private source: Run | null = null
  private zone: Run['zone'] | undefined
  private index = 0
  private tick = 0
  private comfort = 0
  private bus = false
  private count = 0
  private fromView = 0
  private impact = -Infinity
  private age = Infinity
  direction = 1
  observe(e: Event, r: Run) {
    if (e.cue !== 'push') return
    this.impact = e.tick
    this.direction = r.player.dir < 0 ? -1 : 1
  }
  contact() {
    return this.age >= 0 && this.age < 6
  }
  offset(calm: boolean) {
    return !calm && this.contact() ? Math.round(2 * (1 - this.age / 6)) : 0
  }
  reset() {
    this.impact = -Infinity
    this.age = Infinity
    this.source = null
    this.fraction = 1
  }
  capture(r: Run) {
    this.source = r
    this.tick = r.tick
    this.zone = r.zone
    this.index = r.index
    this.comfort = r.comfort
    this.bus = onBus(r)
    this.fromView = camera(r)
    this.hero.capture(r.player)
    this.count = r.people.length
    for (let i = 0; i < this.count; i++) this.people[i]!.capture(r.people[i]!)
  }
  sample(r: Run, alpha: number) {
    const continuous =
      this.source === r &&
      r.tick === this.tick + 1 &&
      this.zone === r.zone &&
      r.index === this.index &&
      this.bus === onBus(r) &&
      r.comfort === this.comfort
    const f = (this.fraction = continuous ? Math.max(0, Math.min(1, alpha)) : 1)
    if (!continuous) this.impact = -Infinity
    this.age = r.tick - 1 + f - this.impact
    const view = camera(r)
    // При выходе за край следующая секция уже не рисуется.
    this.view =
      view === 0 || view === -448 || Math.abs(view - this.fromView) > 8 || f === 1
        ? view
        : Math.round(this.fromView + (view - this.fromView) * f)
    this.hero.project(r.player, f)
    for (let i = 0; i < r.people.length; i++) this.people[i]!.project(r.people[i]!, i < this.count ? f : 1)
    return this
  }
}
