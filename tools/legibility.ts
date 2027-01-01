import '../web/src/ui/index.css'
import { mount } from '../web/src/ui/hud'
import { brush, loadArt } from '../web/src/render/art'
import { protagonist } from '../web/src/render/actors'
import { fit } from '../web/src/render/wardrobe'
import { createRun, arrive } from '../web/src/sim/plan'
import { layout } from '../web/src/app/layout'
import { details } from '../web/src/ui/dialogs'
import { outcome } from '../web/src/domain/result'
import { fresh } from '../web/src/domain/profile'
import { railTarget } from '../web/src/sim/rail-entry'
import { step } from '../web/src/sim/step'
import { Motion } from '../web/src/render/motion'
export { loadArt }
// Один и тот же ввод для обоих размеров и режимов. Проверяем реальные события симуляции.
export function motionShot(stage, calm) {
  const root = document.querySelector('#app'),
    v = document.querySelector('#view')
  root.classList.remove('left', 'large')
  layout(root, false)
  const r = createRun('ranked', 25, 20, 1, 'gena', undefined, '', 'R07')
  arrive(r, r.plan.indexOf(stage))
  r.started = true
  const motion = new Motion()
  const press = stage === 'platform'
  if (press) {
    Object.assign(r.player, { x: 210, y: 150, dir: 1 })
    Object.assign(r.people[0], { x: 226, y: 150 })
  }
  for (let i = 0; i < (press ? 1 : 45); i++) {
    motion.capture(r)
    for (const event of step(r, {
      x: press ? 0 : stage === 'escalator' ? -1 : 1,
      y: stage === 'escalator' ? 1 : 0,
      push: press
    }))
      motion.observe(event, r)
  }
  const snapshot = JSON.stringify(r)
  const draw = mount(v, r, [])
  const sample = motion.sample(r, 0.5)
  draw(r, calm, sample)
  if (press || stage === 'car') {
    const ref = document.createElement('canvas')
    ref.width = ref.height = 64
    const ctx = ref.getContext('2d')
    protagonist(brush(ctx), r, 32, 55, r.player.dir < 0 ? -1 : 1, calm ? 0 : r.tick, false, [])
    const top = fit[r.hero].eyes - 44 - 5
    const x = Math.round(sample.hero.x) - sample.view - 7 + sample.direction * sample.offset(calm)
    const y = Math.round(sample.hero.y) + top
    const want = ctx.getImageData(25, 55 + top, 15, 11).data
    const actual = v.querySelector('canvas').getContext('2d').getImageData(x, y, 15, 11).data
    let visible = 0,
      all = 0
    for (let i = 0; i < want.length; i += 4)
      if (want[i + 3] === 255) {
        all++
        if (want[i] === actual[i] && want[i + 1] === actual[i + 1] && want[i + 2] === actual[i + 2]) visible++
      }
    if (!all || visible / all < 0.9) throw Error(stage + ' · лицо героя ' + visible + '/' + all)
  }
  if (snapshot !== JSON.stringify(r)) throw Error('Кадр изменил поездку')
  if (press && (!sample.contact() || sample.offset(calm) !== (calm ? 0 : 2))) throw Error('Неверный отклик')
}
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
