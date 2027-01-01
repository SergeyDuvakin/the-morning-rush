import { type Input, round } from '../sim/model'
const keys = ['KeyA', 'KeyS', 'KeyD', 'KeyW', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
type Axis = 'x' | 'y' | 0
// Между двумя порогами сохраняется направление текущего жеста.
export function axisLock(last: Axis, x: number, y: number): Axis {
  const u = Math.abs(x),
    v = Math.abs(y)
  if (u * u + v * v < 0.14 * 0.14) return 0
  if (v < (last === 'x' ? 0.28 : 0.18) * u) return 'x'
  if (u < (last === 'y' ? 0.28 : 0.18) * v) return 'y'
  return 0
}
export class Controller {
  private axis: Axis = 0
  private held = new Set<string>()
  private stick = -1
  private pad?: HTMLElement
  private originX = 0
  private originY = 0
  private travel = 0
  private x = 0
  private y = 0
  private buttons = new Map<number, { target: HTMLElement; action: string }>()
  private repeatUntil = 0
  private command = ''
  private push = false
  constructor(
    private root: HTMLElement,
    private active: () => boolean,
    private action: () => string,
    private back: () => void
  ) {
    // WebKit может распознать быстрые касания кнопки как жест масштабирования.
    const preventZoom = (e: Event) => {
      if (this.active() && e.cancelable && e.target instanceof Element && e.target.closest('.play'))
        e.preventDefault()
    }
    root.addEventListener('dblclick', preventZoom)
    root.addEventListener('gesturestart', preventZoom, { passive: false })
    root.addEventListener(
      'touchend',
      (e) => {
        if (e.target instanceof Element && e.target.closest('[data-control],canvas')) preventZoom(e)
      },
      { passive: false }
    )
    root.addEventListener('pointerdown', (e) => {
      if (!this.active() || !(e.target instanceof Element)) return
      let target = e.target.closest<HTMLElement>('[data-control]')
      // Поле старта жеста независимо от размера видимого диска и системной ориентации.
      if (!target && !e.target.closest('button,a,input,select,[role=button]')) {
        const play = e.target.closest('.play')
        const stick = play?.querySelector<HTMLElement>('[data-control=stick]')
        if (!play || !stick) return
        const rect = play.getBoundingClientRect()
        const rotated = this.root.classList.contains('rotated')
        const x = rotated ? (e.clientY - rect.top) / rect.height : (e.clientX - rect.left) / rect.width
        const y = rotated ? (rect.right - e.clientX) / rect.width : (e.clientY - rect.top) / rect.height
        if (y < 0.44 || (stick.closest('.left') ? 1 - x : x) > 0.4) return
        target = stick
      }
      if (!target || e.button !== 0) return
      e.preventDefault()
      const id = target.dataset.control
      if (id === 'use' && performance.now() < this.repeatUntil) {
        this.repeatUntil = performance.now() + 245
        return
      }
      if (id === 'stick' && this.stick < 0) {
        this.stick = e.pointerId
        this.pad = target
        // Фиксируем геометрию до отпускания. Случайный сдвиг панели браузера не меняет направление.
        const r = target.getBoundingClientRect()
        this.originX = r.left + r.width / 2
        this.originY = r.top + r.height / 2
        this.travel = Math.max(16, Math.min(r.width, r.height) * 0.34)
        target.setPointerCapture(e.pointerId)
        this.move(e, target)
      } else if (id && id !== 'stick') {
        this.buttons.set(e.pointerId, { target, action: id === 'use' ? this.action() : id })
        target.setPointerCapture(e.pointerId)
      }
    })
    root.addEventListener('pointermove', (e) => {
      if (this.active() && e.pointerId === this.stick && this.pad) this.move(e, this.pad)
    })
    const release = (e: PointerEvent) => {
      const entry = this.buttons.get(e.pointerId)
      if (entry) {
        this.buttons.delete(e.pointerId)
        const r = entry.target.getBoundingClientRect()
        if (
          e.type === 'pointerup' &&
          e.clientX >= r.left - 4 &&
          e.clientX < r.right + 4 &&
          e.clientY >= r.top - 4 &&
          e.clientY < r.bottom + 4
        ) {
          if (entry.action === 'push') this.push = true
          else if (entry.action === 'forkA' || entry.action === 'forkB' || entry.action === this.action())
            this.command = entry.action
        }
      }
      if (e.pointerId === this.stick) this.center()
    }
    root.addEventListener('pointerup', release)
    root.addEventListener('lostpointercapture', release)
    root.addEventListener('pointercancel', release)
    root.addEventListener('contextmenu', (e) => {
      if (this.active()) e.preventDefault()
    })
    window.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.code === 'Escape') {
        e.preventDefault()
        this.back()
        return
      }
      if (!this.active()) return
      if (keys.includes(e.code)) {
        this.held.add(e.code)
        e.preventDefault()
        return
      }
      if (e.target instanceof HTMLButtonElement && ['Space', 'Enter'].includes(e.code)) return
      if (e.code === 'Digit1' || e.code === 'Digit2') this.command = e.code === 'Digit1' ? 'forkA' : 'forkB'
      if (['KeyK', 'Enter'].includes(e.code)) {
        this.command = this.action()
        e.preventDefault()
      }
      if (['KeyJ', 'Space'].includes(e.code)) {
        this.push = true
        e.preventDefault()
      }
    })
    window.addEventListener('keyup', (e) => this.held.delete(e.code))
    root.addEventListener('click', (e) => {
      if (!this.active() || e.detail !== 0 || !(e.target instanceof HTMLElement)) return
      const id = e.target.dataset.control
      if (id === 'forkA' || id === 'forkB') this.command = id
      if (id === 'use') this.command = this.action()
      if (id === 'push') this.push = true
    })
  }
  private move(e: PointerEvent, target: HTMLElement) {
    const dx = e.clientX - this.originX,
      dy = e.clientY - this.originY
    const rotated = this.root.classList.contains('rotated')
    const travel = this.travel
    const len = Math.max(travel, Math.hypot(dx, dy))
    this.x = round((rotated ? dy : dx) / len)
    this.y = round((rotated ? -dx : dy) / len)
    // Небольшой уход пальца поперёк прямого хода не срывает движение по полосе.
    this.axis = axisLock(this.axis, this.x, this.y)
    if (this.axis === 'x') this.y = 0
    if (this.axis === 'y') this.x = 0
    const knob = target.querySelector<HTMLElement>('i')!
    knob.style.transform = 'translate(' + this.x * travel + 'px,' + this.y * travel + 'px)'
  }
  private center() {
    this.axis = 0
    const base = this.root.querySelector<HTMLElement>('[data-control=stick]')
    if (base && this.stick >= 0 && base.hasPointerCapture(this.stick)) base.releasePointerCapture(this.stick)
    this.x = this.y = 0
    this.stick = -1
    const knob = base?.querySelector('i')
    if (knob) knob.style.transform = ''
  }
  clear() {
    this.center()
    this.held.clear()
    this.clearActions()
  }
  // Непрерывное движение проходит границу улица → станция. Действие всегда принадлежит своему экрану.
  clearActions(boarding = false) {
    // Серия быстрых касаний «Войти» не должна превратиться в «Держаться» в следующем вагоне.
    this.repeatUntil = boarding ? performance.now() + 330 : 0
    this.buttons.clear()
    this.command = ''
    this.push = false
  }
  read(): Input {
    const on = (key: string, letter: string) => Number(this.held.has(key) || this.held.has(letter))
    const i: Input = {
      x: this.x || on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'),
      y: this.y || on('ArrowDown', 'KeyS') - on('ArrowUp', 'KeyW')
    }
    if (this.command) i.action = this.command
    if (this.push) i.push = true
    this.command = ''
    this.push = false
    return i
  }
}
