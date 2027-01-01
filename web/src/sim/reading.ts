import { highlight, needsDesk } from './goals'
import { hasFlow, readingTicks } from './rules'
import type { Run } from './model'

// Два последовательных действия возможны у кассы, на наземной станции и в БЦ.
// Номер слота монотонный. Повторный подход к той же цели запас не обновляет.
function slot(r: Run, action: string) {
  switch (r.zone) {
    case 'gate':
      return needsDesk(r) ? 1 : 2
    case 'office':
      return r.extra.pass ? 2 : 1
    case 'mcd':
    case 'mck':
      return r.extra.validated ? 2 : 1
    case 'bus':
      return action === 'В автобус' ? 1 : 0
    case 'platform':
      return action === 'Войти' ? 1 : 0
    case 'car':
      return action === 'Выйти' ? 1 : 0
    case 'street2':
      return action === 'В офис' || action === 'Войти в БЦ' ? 1 : 0
    default:
      return 0
  }
}
export function readCommand(r: Run, action: string) {
  if (!hasFlow(r.planVersion) || action === 'Пропустите') return false
  const key = slot(r, action)
  const a = r.extra.reading
  if (
    !key ||
    (a && (a.slot > key || (a.slot === key && a.used >= readingTicks))) ||
    highlight(r, action) !== 'ready'
  )
    return false
  if (a && a.slot === key) a.used++
  else r.extra.reading = { slot: key, used: 1 }
  r.extra.readTicks = (r.extra.readTicks ?? 0) + 1
  return true
}
