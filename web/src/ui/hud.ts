import { onBus, busArrived, busDestination, inStation } from '../sim/space'
import { legIndex, lineStop } from '../sim/timetable'
import { fork } from '../sim/forks'
import { cityTime, timeText, station } from '../content/catalog'
import { doorOpen, type Run } from '../sim/model'
import { context, instruction, highlight } from '../sim/goals'
import { stageAt } from './itinerary'
import { btn } from './cards'
import { bedroom } from '../render/intro'
import { renderer } from '../render/world'
import type { Motion } from '../render/motion'
export function mount(root: HTMLElement, run: Run, equipped: number[]) {
  root.innerHTML =
    '<section class="play"><canvas width="448" height="207" aria-label="Игровое поле"></canvas><div class="hud"><div class="clock"><small></small><b></b><span></span></div>' +
    '<div class="travel"><div class="rail-info" hidden><b></b><span></span><i aria-hidden="true"></i><strong></strong></div><b class="task"></b></div>' +
    btn('pause', 'Ⅱ', 'pause', 'aria-label="Пауза"') +
    '</div>' +
    '<div class="stick" data-control="stick" aria-label="Движение"><i></i></div><div class="ctrl"><button data-control="push">Толкнуть</button><button data-control="use" class="main"></button></div>' +
    '<div class="fork" hidden><button data-control="forkA"></button><button data-control="forkB"></button></div>' +
    (run.mode === 'tutorial' ? btn('skip', 'Пропустить', 'skip') : '') +
    '</section>'
  const get = (s: string) => root.querySelector<HTMLElement>(s)!
  const canvas = root.querySelector('canvas')!
  const paint = renderer(canvas)
  const paths = get('.fork'),
    first = get('[data-control=forkA]'),
    second = get('[data-control=forkB]')
  const started = performance.now()
  let dismissed = run.started || run.mode !== 'tutorial' || run.extra.chapter !== 0
  canvas.onpointerdown = () => {
    dismissed = true
  }
  const clock = get('.clock small'),
    left = get('.clock b'),
    stage = get('.clock span'),
    goal = get('.task'),
    button = get('[data-control=use]')
  const set = (node: HTMLElement, v: string) => {
    if (node.textContent !== v) node.textContent = v
  }
  // Панель принадлежит поездке. Позиция пассажира и смещение камеры её не меняют.
  const travel = get('.travel'),
    board = get('.rail-info'),
    line = get('.rail-info b'),
    destination = get('.rail-info span'),
    track = get('.rail-info i'),
    counter = get('.rail-info strong')
  let lastStage = -1,
    lastLeg: number | string = -1,
    wasOpen = false,
    missed = false
  function updateBoard(r: Run, bus: boolean, visible: boolean) {
    if (board.hidden === visible) {
      board.hidden = !visible
      travel.classList.toggle('aboard', visible)
      lastStage = -1
    }
    if (!visible) return
    // На автобусе выбранная остановка может поменяться уже во время движения.
    const leg = bus ? busDestination(r) : legIndex(r)
    const open = bus ? busArrived(r) : inStation(r) || doorOpen(r)
    if (r.index === lastStage && lastLeg === leg && wasOpen === open && missed === r.missed) return
    lastStage = r.index
    lastLeg = leg
    wasOpen = open
    missed = r.missed
    const prev = r.plan[r.index - 1]
    const stop = bus ? null : lineStop(r)
    const to = typeof leg === 'string' ? leg : (stop?.destination ?? station(r.plan, r.index))
    const count = stop?.names.length ?? 1
    const left = stop?.left ?? Number(!open)
    set(line, bus ? '№ 42' : prev === 'mcd' ? 'МЦД' : prev === 'mck' ? 'МЦК' : 'Метро')
    set(destination, '→ ' + to)
    set(track, '●'.repeat(count - left) + '○'.repeat(left))
    set(counter, missed ? 'Назад' : !left ? (bus ? 'Выход' : 'Выход № 2') : 'Ещё ' + left + ' ост.')
  }
  return (r: Run, calm: boolean, frame?: Motion) => {
    const quick = r.mode === 'quick',
      intro = r.mode === 'tutorial',
      off = r.mode === 'weekend'
    set(
      clock,
      quick
        ? r.elapsed < 360
          ? 'До открытия'
          : 'До закрытия'
        : off
          ? 'Выходной'
          : intro
            ? 'Обучение'
            : cityTime(r.left, r.total)
    )
    set(
      left,
      quick
        ? Math.ceil(((r.elapsed < 360 ? 360 : 840) - r.elapsed) / 60) + ' с'
        : intro
          ? 'Урок ' + (r.extra.chapter + 1)
          : timeText(Math.ceil(r.left / 60))
    )
    const currentStage = stageAt(r)
    set(stage, quick || intro || off ? '' : '━'.repeat(currentStage) + '┄'.repeat(3 - currentStage))
    const offer = fork(r)
    paths.hidden = !offer
    if (offer) {
      set(first, offer.options[0])
      set(second, offer.options[1])
    }
    const bus = onBus(r)
    updateBoard(r, bus, bus || (r.zone === 'car' && !quick && !intro))
    set(goal, instruction(r))
    const action = context(r)
    set(button, action)
    const signal = highlight(r, action)
    if (button.dataset.signal !== signal) button.dataset.signal = signal
    const waiting = performance.now() - started
    if (!dismissed && !calm && !r.started && waiting < 1650) {
      bedroom(canvas, waiting * 0.06)
      set(goal, 'Коснись экрана · в метро!')
    } else {
      paint(r, calm, equipped, frame)
      if (intro && !r.started && waiting > 4500) set(goal, 'Веди стик к жёлтой метке')
    }
  }
}
