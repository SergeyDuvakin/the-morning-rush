import { cityTime, timeText } from '../content/catalog'
import { type Run } from '../sim/model'
import { context, instruction, highlight } from '../sim/goals'
import { stageAt } from './itinerary'
import { btn } from './cards'
import { bedroom } from '../render/intro'
import { renderer } from '../render/world'
export function mount(root: HTMLElement, run: Run, equipped: number[]) {
  root.innerHTML =
    '<section class="play"><canvas width="448" height="207" aria-label="Игровое поле"></canvas><div class="hud"><div class="clock"><small></small><b></b><span></span></div><b class="task"></b>' +
    btn('pause', 'Ⅱ', 'pause', 'aria-label="Пауза"') +
    '</div>' +
    '<div class="stick" data-control="stick" aria-label="Движение"><i></i></div><div class="ctrl"><button data-control="push">Толкнуть</button><button data-control="use" class="main"></button></div><button hidden class="assist" data-control="assist">Помощь</button>' +
    (run.mode === 'tutorial' ? btn('skip', 'Пропустить', 'skip') : '') +
    '</section>'
  const get = (s: string) => root.querySelector<HTMLElement>(s)!
  const canvas = root.querySelector('canvas')!
  const paint = renderer(canvas)
  const started = performance.now()
  let dismissed = run.started || run.mode !== 'tutorial' || run.extra.chapter !== 0
  canvas.onpointerdown = () => {
    dismissed = true
  }
  const clock = get('.clock small'),
    left = get('.clock b'),
    stage = get('.clock span'),
    goal = get('.task'),
    button = get('[data-control=use]'),
    help = get('.assist')
  const set = (node: HTMLElement, v: string) => {
    if (node.textContent !== v) node.textContent = v
  }
  return (r: Run, calm: boolean) => {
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
    set(goal, instruction(r))
    const action = context(r)
    set(button, action)
    const signal = highlight(r, action)
    if (button.dataset.signal !== signal) button.dataset.signal = signal
    help.hidden = r.stall < 1080
    const waiting = performance.now() - started
    if (!dismissed && !calm && !r.started && waiting < 1650) {
      bedroom(canvas, waiting * 0.06)
      set(goal, 'Коснись экрана · в метро!')
    } else {
      paint(r, calm, equipped)
      if (intro && !r.started && waiting > 4500) set(goal, 'Веди стик к жёлтой метке')
    }
  }
}
