import type { Diagnostics } from '../debug/diagnostics'
import type { Run } from '../sim/model'
import type { Recorder } from '../debug/replay'
import { step } from '../sim/step'
import type { Sound } from '../fx/audio'
import type { Controller } from '../input/controller'
import { mount } from '../ui/hud'
import { Motion } from '../render/motion'
export class Game {
  private readonly motion = new Motion()
  private last = 0
  private debt = 0
  private prepare = 0
  private show: ReturnType<typeof mount> | undefined
  recorder?: Recorder
  diagnostics?: Diagnostics
  active = false
  constructor(
    private root: HTMLElement,
    private input: Controller,
    private sound: Sound,
    private paused: () => void,
    private done: () => void,
    private save: (boundary: boolean) => void,
    private calm: () => boolean,
    private gear: () => number[],
    private writing: () => boolean
  ) {}
  private r: Run | null = null
  start(run: Run) {
    this.motion.reset()
    this.diagnostics?.begin(run)
    this.recorder?.reset(run)
    this.r = run
    this.active = true
    this.last = performance.now()
    this.debt = 0
    this.prepare = run.mode === 'quick' && !run.started ? 120 : 0
    this.show = mount(this.root, run, this.gear())
    this.show(run, this.calm())
  }
  stop() {
    this.motion.reset()
    this.active = false
    this.input.clear()
    if (this.r) this.r.buffer = 0
  }
  frame(now: number) {
    const r = this.r
    if (!r || !this.active) return
    const dt = Math.max(0, now - this.last)
    this.last = now
    this.diagnostics?.frame(dt, dt > 250 && r.started && !this.writing())
    if (this.writing()) return
    if (dt > 250 && r.started) {
      this.paused()
      return
    }
    this.debt = Math.min(this.debt + dt, 5000 / 60)
    let boundary = false,
      checkpoint = false
    while (this.debt >= 1000 / 60) {
      this.debt -= 1000 / 60
      const raw = this.input.read()
      const i = this.recorder?.next(r, raw) ?? raw
      if (this.prepare > 0 && !i.x && !i.y && !i.push && !i.action) {
        this.prepare--
        continue
      }
      this.prepare = 0
      const prev = r.zone
      this.motion.capture(r)
      const events = step(r, i)
      for (const e of events) {
        this.motion.observe(e, r)
        this.sound.cue(e.cue)
        if (['hold', 'ticket', 'farewell', 'go'].includes(e.cue)) checkpoint = true
      }
      if (r.status !== 'active') {
        this.stop()
        this.done()
        return
      }
      if (prev !== r.zone) {
        this.diagnostics?.change(prev, r)
        this.input.clearActions(r.zone === 'car')
        boundary = true
        break
      }
      if (r.tick > 0 && r.tick % 300 === 0) checkpoint = true
    }
    if (boundary) this.motion.reset()
    this.show?.(r, this.calm(), this.motion.sample(r, (this.debt * 60) / 1000))
    if ((boundary || checkpoint) && ['ranked', 'tutorial', 'weekend'].includes(r.mode)) {
      this.save(boundary)
      return
    }
    this.sound.music(r.zone.startsWith('street'))
  }
}
