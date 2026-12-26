import type { Input, Run } from '../sim/model'
import { step } from '../sim/step'
import { command } from '../sim/bot'
type Frame = { tick: number; input: Input }
export class Recorder {
  private initial: Run | null = null
  private commands: Frame[] = []
  private cursor = 0
  private stream = new URLSearchParams(location.search).get('bot') === '1'
  constructor() {
    Object.assign(window, {
      __GAME__: {
        snapshot: () => structuredClone(this.last),
        replay: () => this.export(),
        bot: (on: boolean) => (this.stream = on)
      }
    })
  }
  private last: Run | null = null
  reset(r: Run) {
    this.initial = structuredClone(r)
    this.last = r
    this.commands = []
    this.cursor = 0
  }
  next(r: Run, raw: Input) {
    const i = this.stream ? command(r) : raw
    if (!this.initial) this.reset(r)
    const frame = { input: i, tick: r.tick }
    if (this.commands.length < 900) this.commands.push(frame)
    else {
      const previous = this.commands[this.cursor]!
      step(this.initial!, previous.input)
      this.commands[this.cursor] = frame
      this.cursor = (this.cursor + 1) % 900
    }
    return i
  }
  export() {
    return structuredClone({
      version: 1,
      initial: this.initial,
      commands: [...this.commands.slice(this.cursor), ...this.commands.slice(0, this.cursor)],
      final: this.last
    })
  }
}
