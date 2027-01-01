import type { Profile } from '../domain/profile'
import type { Cue } from '../sim/step'
const notes = {
  step: [85],
  go: [330, 495],
  alarm: [280, 220],
  door: [784, 784],
  ticket: [620, 932],
  farewell: [523, 660, 784],
  please: [295, 370, 310],
  push: [120, 73],
  hold: [523, 660],
  win: [523, 660, 784, 1046],
  lose: [392, 330, 294],
  click: [450]
}
type Bus = 'voice' | 'music' | 'sfx'
export function pitch(cue: keyof typeof notes, random = Math.random) {
  return cue === 'step' || cue === 'push' ? 1 + (random() - 0.5) * 0.1 : 1
}
export class Sound {
  private ctx?: AudioContext
  private last = new Map<string, number>()
  private active = new Map<OscillatorNode, GainNode>()
  private voices = 0
  private duck = 0
  private beat = 0
  private next = 0
  constructor(private prefs: () => Profile['prefs']) {}
  unlock() {
    if (this.prefs().mute || !window.AudioContext) return
    const c = (this.ctx ??= new AudioContext())
    if (c.state === 'suspended') void c.resume()
  }
  suspend() {
    // Время AudioContext на паузе не идёт. Убираем также отложенные ноты.
    for (const [source, gain] of this.active) {
      source.onended = null
      source.stop()
      source.disconnect()
      gain.disconnect()
    }
    this.active.clear()
    this.voices = 0
    this.last.clear()
    this.duck = this.next = 0
    if (this.ctx?.state === 'running') void this.ctx.suspend()
  }
  private tone(freq: number, duration: number, bus: Bus, start: number, level = 1, urgent = false) {
    const c = this.ctx,
      v = this.prefs()
    // У сигнала двери и тревоги по две ноты. Шаги и реплики не занимают их места.
    const limit = urgent ? 10 : 10 - notes.door.length - notes.alarm.length
    if (!c || v.mute || !v[bus] || this.active.size >= limit || (bus === 'voice' && this.voices >= 2)) return
    const o = c.createOscillator(),
      g = c.createGain()
    o.type = bus === 'music' ? 'sine' : 'triangle'
    o.frequency.value = freq
    const gain = v[bus] * level * 0.00076 * (bus === 'music' ? (start < this.duck ? 0.21 : 0.42) : 1)
    g.gain.setValueAtTime(0.0001, start)
    g.gain.linearRampToValueAtTime(gain, start + 0.009)
    g.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    o.connect(g).connect(c.destination)
    this.active.set(o, g)
    if (bus === 'voice') this.voices++
    o.onended = () => {
      o.disconnect()
      g.disconnect()
      this.active.delete(o)
      if (bus === 'voice') this.voices--
    }
    o.start(start)
    o.stop(start + duration + 0.01)
  }
  cue(id: Cue | 'click') {
    const c = this.ctx
    if (!c || c.state !== 'running') return
    const now = c.currentTime
    if (now - (this.last.get(id) ?? -1) < 0.09) return
    this.last.set(id, now)
    const voice = ['please', 'farewell'].includes(id)
    const urgent = id === 'door' || id === 'alarm'
    if (voice || urgent) this.duck = now + 0.65
    const ratio = pitch(id)
    notes[id].forEach((n, i) =>
      this.tone(
        n * ratio,
        id === 'step' ? 0.046 : id === 'click' ? 0.064 : 0.18,
        voice ? 'voice' : 'sfx',
        now + i * 0.09,
        id === 'step' ? 0.38 : id === 'click' ? 0.66 : urgent ? 1.16 : 1,
        urgent
      )
    )
    if (this.prefs().haptic && !this.prefs().calm && ['ticket', 'push', 'win'].includes(id))
      navigator.vibrate?.(16)
  }
  music(street: boolean) {
    const c = this.ctx
    if (!c || c.state !== 'running' || c.currentTime < this.next) return
    this.next = c.currentTime + 30 / (street ? 96 : 110)
    const n = [196, 294, 370, 330, 247, 294, 440, 370, 165, 247, 294, 330, 185, 277, 370, 277][
      this.beat++ % 16
    ]!
    this.tone(n, 0.27, 'music', c.currentTime)
  }
}
