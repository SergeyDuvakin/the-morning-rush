import type { Run } from './model'
import { hasFlow, inspectionBonus, inspectionTicks } from './rules'

export const trainDoor = { x: 340, y: 117 }
const reader = {
  point: { x: 172, y: 127 },
  staffed: false,
  required: false,
  action: 'Приложить',
  duration: 0,
  reach: 23
}
const legacyDesk = { ...reader, point: { x: 125, y: 162 }, staffed: true }
const control = {
  ...legacyDesk,
  point: { x: 157, y: 154 },
  required: true,
  action: 'Показать билет',
  reach: 11,
  duration: inspectionTicks
}
export const controlPreview = 'МЦД · контроль билета ' + control.duration / 60 + ' с'

// Устройство станции одно для навигации, пассажиров, ввода и отрисовки.
// Старый выбор уже сохранённой поездки нужен только при чтении её плана.
export function railEntry(r: Run) {
  if (r.zone !== 'mcd') return reader
  if (hasFlow(r.planVersion)) return control
  return r.route === 'R07' && r.extra.fork === 2 ? legacyDesk : reader
}
export function railTarget(r: Run) {
  return r.extra.validated ? trainDoor : railEntry(r).point
}
export function platformStart(r: Run) {
  if (r.zone === 'mcd') {
    const entry = railEntry(r)
    if (entry.staffed) r.player.y = entry.point.y
  }
  if (r.zone !== 'car' || !r.extra.validated) return
  if (hasFlow(r.planVersion)) {
    if (r.plan[r.index - 1] === 'mcd') r.player.x = 221
  } else if (r.planVersion >= 6 && r.route === 'R07' && r.extra.fork === 2) {
    r.player.x = 221
    r.tally.score += inspectionBonus
  }
}
export function validateTicket(r: Run, action: string, note: (text: string) => void) {
  const entry = railEntry(r),
    e = r.extra
  if (e.validated) return true
  if (!e.inspection && action === entry.action) {
    if (!entry.duration) {
      e.validated = true
      note('Билет подтверждён ✓')
      return true
    }
    e.inspection = entry.duration
  }
  if (!entry.required) return true
  r.buffer = 0
  if (e.inspection) {
    r.player.vx = r.player.vy = 0
    if (!--e.inspection) {
      delete e.inspection
      r.focus = null
      e.validated = true
      note('Билет проверен · к поезду →')
    }
  }
  return false
}
// Граница коридора перед стойкой. Плавные края, чтобы встречные не перескакивали между рядами.
export function passingLane(x: number) {
  return 111 + Math.max(0, Math.abs(x - control.point.x + 13) - 46) * 0.82
}
