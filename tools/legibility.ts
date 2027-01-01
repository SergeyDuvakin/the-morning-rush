import { mount } from '../web/src/ui/hud'
import { loadArt } from '../web/src/render/art'
import { createRun, arrive } from '../web/src/sim/plan'
import { layout } from '../web/src/app/layout'
import { details } from '../web/src/ui/dialogs'
import { outcome } from '../web/src/domain/result'
import { fresh } from '../web/src/domain/profile'
import { railTarget } from '../web/src/sim/rail-entry'
import { step } from '../web/src/sim/step'
export { loadArt }
export function shot(name, left, large) {
  const root = document.querySelector('#app'),
    v = document.querySelector('#view')
  root.classList.toggle('left', left)
  root.classList.toggle('large', large)
  layout(root, false)
  const [id, z, choice] = name.split('-')
  const r = createRun('ranked', 25, 20, 1, 'gena', undefined, '', id)
  if (id !== 'R07') r.extra.fork = Number(choice) || 0
  arrive(r, r.plan.indexOf(z))
  r.started = true
  if (z === 'car') r.elapsed = 285
  if (z === 'bus') r.player.x = 242
  if (z === 'mcd' && choice) {
    Object.assign(r.player, railTarget(r))
    if (choice === 'check') for (let t = 0; t < 60; t++) step(r, { x: 0, y: 0, action: 'Показать билет' })
  }
  if (z === 'street2' && choice === 'details') {
    r.left = 0
    r.status = 'late'
    r.tick = r.total - 360 + 78
    r.penalties = 360
    r.extra.readTicks = 78
    v.innerHTML = details(r, fresh(), outcome(r))
  } else {
    const render = mount(v, r, [])
    const snapshot = JSON.stringify(r)
    render(r, false)
    render(r, true)
    if (JSON.stringify(r) !== snapshot) throw Error('Кадр изменил поездку')
  }
  const bad = []
  if (id === 'R07' && v.querySelector('.fork:not([hidden])')) bad.push('Unexpected route choice on MCD')
  const ctrl = [...v.querySelectorAll('button,.stick')].filter((e) => e.getBoundingClientRect().width)
  const bounds = (e) => e.getBoundingClientRect()
  for (const a of ctrl) {
    const b = bounds(a)
    if (
      b.width < 44 ||
      b.height < 44 ||
      b.x < 0 ||
      b.y < 0 ||
      b.right > innerWidth + 1 ||
      b.bottom > innerHeight + 1 ||
      a.scrollWidth > a.clientWidth + 1 ||
      a.scrollHeight > a.clientHeight + 1
    )
      bad.push(a.outerHTML.slice(0, 100))
    for (const o of ctrl)
      if (a !== o) {
        const c = bounds(o)
        if (b.x < c.right - 1 && c.x < b.right - 1 && b.y < c.bottom - 1 && c.y < b.bottom - 1)
          bad.push([a.textContent, o.textContent])
      }
  }
  return bad
}
