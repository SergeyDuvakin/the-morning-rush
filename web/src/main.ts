import { Diagnostics, removeReport } from './debug/diagnostics'
import { escalators } from './app/escalators'
import './ui/style.css'
import './ui/menu.css'
import './ui/play.css'
import { Session, today } from './app/session'
import { Game } from './app/game'
import { layout } from './app/layout'
import { Sound } from './fx/audio'
import { Controller } from './input/controller'
import { context } from './sim/goals'
import { weekendPending } from './domain/week'
import { menuAction } from './app/actions'
import { loadArt } from './render/art'
import { screen, type Screen, type Choice } from './ui/screens'
const root = document.querySelector<HTMLElement>('#app')!
const menu = document.querySelector<HTMLElement>('#menu')!
const s = new Session()
const sound = new Sound(() => s.p.prefs)
const input = new Controller(
  root,
  () => game.active,
  () => context(s.current!),
  () => handle('back')
)
const game: Game = new Game(
  menu,
  input,
  sound,
  pause,
  finish,
  checkpoint,
  () => s.p.prefs.calm,
  () => s.p.week.equipped,
  () => storingBoundary
)
const choice: Choice = { route: 'R01', hero: 'serega', product: 'token' }
let waitingUpdate = false
function updateMessage() {
  const slot = menu.querySelector<HTMLElement>('.version')
  if (slot && waitingUpdate) slot.textContent = 'Обновление готово. Закрой вкладки игры и открой снова.'
}
let page: Screen = 'loading'
const nav: { aboutFrom: Screen; focus: string; heroFrom: 'title' | 'route' } = {
  heroFrom: 'route',
  aboutFrom: 'catalog',
  focus: ''
}
let storingBoundary = false
let writing = false,
  queued = false,
  hard = false,
  after: (() => void) | undefined
let portrait = false,
  turn = false,
  ready = false
function render(next: Screen, focusId = '') {
  if (next === 'route' && weekendPending(s.p)) next = 'weekend'
  page = next
  input.clear()
  root.classList.toggle('large', s.p.prefs.large)
  root.classList.toggle('calm', s.p.prefs.calm)
  root.classList.toggle('left', s.p.prefs.left)
  root.classList.toggle('temporary', s.store.temporary)
  menu.innerHTML = screen(
    s,
    portrait ? 'rotate' : next,
    choice,
    !!game.diagnostics,
    game.diagnostics?.memoryOnly
  )
  updateMessage()
  const el =
    menu.querySelector<HTMLElement>('[data-id="' + focusId + '"]') ??
    menu.querySelector<HTMLElement>('.main') ??
    menu.querySelector('button')
  el?.focus({ preventScroll: true })
}
let vertical = innerWidth < innerHeight
function resize() {
  const next = innerWidth < innerHeight
  if (game.active && next !== vertical) pause()
  vertical = next
  portrait = layout(root, turn || s.p.prefs.rotated)
  if (ready && !game.active && !after) render(page)
}
function play() {
  if (!s.current) return
  if (portrait || document.hidden) {
    render('pause')
    return
  }
  s.current.passDate = today()
  game.start(s.current)
  if (s.current.mode === 'tutorial' && !s.current.started) sound.cue('alarm')
}
function checkpoint(boundary = false) {
  requestWrite(undefined, boundary)
}
function requestWrite(callback?: () => void, boundary = false) {
  if (callback) after = callback
  hard ||= boundary
  if (writing) {
    queued = true
    return
  }
  writing = true
  void drain()
}
async function drain() {
  try {
    do {
      queued = false
      const boundary = hard
      hard = false
      storingBoundary = boundary
      await s.store.save(s.p, boundary)
      storingBoundary = false
    } while (queued)
  } catch (e) {
    game.diagnostics?.record('storage_event', {
      kind: e instanceof Error && e.name === 'QuotaExceededError' ? 'quota' : 'write'
    })
    storingBoundary = false
    s.failure = e instanceof Error && e.name === 'Error' ? e.message : 'Проверка сохранения не пройдена'
    if (game.active) {
      game.stop()
      after = () => render('pause')
    }
    writing = false
    sound.suspend()
    render('storage')
    return
  }
  const callback = after
  after = undefined
  writing = false
  callback?.()
}
function pause() {
  if (!game.active) return
  game.stop()
  sound.suspend()
  requestWrite(() => render('pause'))
}
function finish() {
  s.finish()
  game.diagnostics?.finish(
    s.current?.mode === 'ranked' || s.current?.mode === 'practice' ? (s.result()?.stars ?? 0) : 0
  )
  requestWrite(() => render('summary'))
}
function back() {
  if (game.active) {
    pause()
    return
  }
  switch (page) {
    case 'heroes':
      render(nav.heroFrom, 'heroes')
      break
    case 'catalog':
    case 'stars':
      render('route', page)
      break
    case 'switch':
      render('catalog', choice.route)
      break
    case 'about':
      render(nav.aboutFrom, choice.route)
      break
    case 'purchase':
      render('bio')
      break
    case 'bio':
      render('heroes', choice.hero)
      break
    case 'goods':
      render('wallet', choice.product)
      break
    case 'details':
    case 'closeDay':
      render('summary')
      break
    case 'pause':
      play()
      break
    case 'restart':
      render('pause')
      break
    case 'privacy':
      render('prefs', 'privacy')
      break
    case 'reset':
    case 'import':
    case 'badFile':
      render('prefs')
      break
    case 'prefs':
      requestWrite(() => render('title', 'prefs'))
      break
    case 'title':
    case 'storage':
    case 'readError':
    case 'summary':
      break
    default:
      render('title', nav.focus)
  }
}
function handle(id: string) {
  if (((after && page !== 'storage') || (writing && page === 'storage')) && id !== 'turn') return
  if (portrait && id !== 'turn') return
  if (id === 'turn') {
    turn = true
    s.p.prefs.rotated = true
    resize()
    if (ready && page !== 'storage' && page !== 'readError' && page !== 'error') checkpoint()
    return
  }
  if (id === 'reload') {
    location.reload()
    return
  }
  const p = s.p
  const save = (dest: Screen, button = '') => requestWrite(() => render(dest, button))
  if (id === 'back') {
    back()
    return
  }
  if (game.active) {
    if (id === 'pause') pause()
    if (id === 'skip' && s.current?.mode === 'tutorial') {
      game.diagnostics?.finish(0, 'skip')
      game.stop()
      p.lesson = null
      p.prefs.tutorial = true
      save('route')
    }
    return
  }
  if (id === 'privacy' && page === 'prefs') return render('privacy')
  if (page === 'privacy') {
    if (id === 'copyReport') void game.diagnostics?.copy(menu)
    if (id === 'clearReport') {
      const cleared = game.diagnostics?.clear() ?? removeReport(s.scope)
      render('privacy', 'clearReport')
      const status = menu.querySelector<HTMLElement>('[role=status]')!
      status.textContent = cleared
        ? 'Журнал очищен. Прогресс сохранён.'
        : 'Не удалось очистить данные браузера.'
      status.scrollIntoView({ block: 'nearest' })
    }
    return
  }
  if (id === 'temporary') game.diagnostics?.record('storage_event', { kind: 'temporary' })
  if (id === 'heroes' && (page === 'title' || page === 'route')) nav.heroFrom = page
  if (page === 'bioLocked' && id === 'route' && nav.heroFrom === 'title') {
    render('title', 'heroes')
    return
  }
  menuAction(id, { s, choice, nav, render, play, requestWrite, after })
}
menu.addEventListener('click', (event) => {
  const id = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-id]')?.dataset.id : null
  if (id) {
    sound.cue('click')
    handle(id)
  }
})
menu.addEventListener('change', async (event) => {
  const el = event.target
  if (!(el instanceof HTMLInputElement) || after) return
  const p = s.p.prefs
  const k = el.dataset.flag,
    v = el.dataset.volume
  if (k === 'left' || k === 'calm' || k === 'haptic' || k === 'mute' || k === 'large') {
    p[k] = el.checked
    root.classList.toggle('large', p.large)
    root.classList.toggle('left', p.left)
    root.classList.toggle('calm', p.calm)
    checkpoint()
  }
  if (v === 'music' || v === 'sfx' || v === 'voice') {
    p[v] = el.valueAsNumber
    checkpoint()
  }
  if (el.files?.[0]) {
    try {
      await s.readImport(el.files[0])
      render('import')
    } catch {
      render('badFile')
    }
  }
})
for (const event of ['pointerdown', 'keydown'])
  window.addEventListener(event, () => sound.unlock(), { capture: true })
window.addEventListener('resize', resize)
window.addEventListener('pagehide', pause)
window.addEventListener('blur', () => {
  input.clear()
  if (game.active) pause()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pause()
    sound.suspend()
  }
})
async function start() {
  const search = new URLSearchParams(location.search)
  const ride = search.get('escalator')
  if (search.get('diagnostics') === '1' && ride !== 'up' && ride !== 'down') {
    game.diagnostics = new Diagnostics(s.scope)
    game.diagnostics.install()
  }
  if (import.meta.env.DEV && s.scope === 'test') {
    const { Recorder } = await import('./debug/replay')
    game.recorder = new Recorder()
  }
  try {
    await loadArt()
  } catch {
    game.diagnostics?.error('art')
    ready = true
    render('error')
    return
  }
  if (ride === 'up' || ride === 'down') {
    escalators(ride === 'up', search.get('view') === 'side', search.get('hero'))
    return
  }
  try {
    await s.open()
    if (s.store.recovered) game.diagnostics?.record('storage_event', { kind: 'rollback' })
    else if (s.store.migrated) game.diagnostics?.record('storage_event', { kind: 'migrate' })
  } catch (e) {
    game.diagnostics?.record('storage_event', { kind: 'read' })
    ready = true
    s.failure = e instanceof Error && e.name === 'Error' ? e.message : 'Не удалось прочитать данные'
    render('readError')
    return
  }
  ready = true
  portrait = layout(root, s.p.prefs.rotated)
  const initial = s.store.recovered ? 'recovered' : s.current ? 'summary' : 'title'
  requestWrite(() => {
    render(initial)
    if (game.diagnostics) requestAnimationFrame(() => game.diagnostics?.boot())
  })
}
function frame(now: number) {
  game.frame(now)
  requestAnimationFrame(frame)
}
resize()
void start()
requestAnimationFrame(frame)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker
    .register('./sw.js', { scope: './' })
    .then((reg) => {
      const check = () => {
        if (navigator.serviceWorker.controller && reg.waiting) {
          waitingUpdate = true
          updateMessage()
        }
      }
      const watch = () => reg.installing?.addEventListener('statechange', check)
      watch()
      check()
      reg.addEventListener('updatefound', watch)
    })
    .catch(() => console.warn('Автономный режим недоступен'))
