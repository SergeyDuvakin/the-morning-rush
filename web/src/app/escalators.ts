import { heroIds, heroes } from '../content/catalog'
import { brush } from '../render/art'
import { tunnel } from '../render/tunnel'
import { createRun, arrive } from '../sim/plan'
import { idle } from '../sim/model'
import { step } from '../sim/step'

// Отдельный просмотр без открытия хранилища и записи результата. Оба ракурса используют тот же такт игры.
export function escalators(up: boolean, side: boolean, requested: string | null) {
  const view = document.createElement('main')
  view.className = 'demo'
  view.innerHTML = `<header><strong>Эскалатор</strong><select aria-label="Герой"></select><a href="./">К игре →</a></header>
  <canvas width="448" height="207"></canvas>
  <div><button id="front">А · Сверху</button><button id="side">Б · Сбоку</button>
  <button id="down">↓ Спуск</button><button id="up">↑ Подъём</button>
  <button id="walk">Идти слева</button><button id="stop">Пауза</button></div>`
  document.body.replaceChildren(view)
  const picker = view.querySelector('select')!
  for (const id of heroIds) picker.add(new Option(heroes[id].name, id))
  picker.value = heroIds.find((id) => id === requested) ?? heroIds[0]
  const b = brush(view.querySelector('canvas')!.getContext('2d')!)
  let stopped = false,
    walk = false
  function begin() {
    const hero = heroIds[picker.selectedIndex] ?? heroIds[0]
    const r = createRun('practice', 25, 8, 1, hero, undefined, '', 'R02')
    arrive(r, r.plan.indexOf(up ? 'exit' : 'escalator'))
    if (walk) r.player.x = 192
    return r
  }
  let run = begin()
  const key = (id: string) => view.querySelector<HTMLButtonElement>('#' + id)!
  function show() {
    for (const [id, value] of Object.entries({ up, down: !up, front: !side, side }))
      key(id).setAttribute('aria-pressed', String(value))
    key('walk').textContent = walk ? 'Стать справа' : 'Идти слева'
    key('stop').textContent = stopped ? 'Смотреть' : 'Пауза'
    tunnel(b, run, run.tick, side)
  }
  picker.onchange = () => {
    run = begin()
    show()
  }
  view.onclick = (e) => {
    if (!(e.target instanceof HTMLButtonElement)) return
    const id = e.target.id
    if (id === 'stop') stopped = !stopped
    else if (id === 'front' || id === 'side') side = id === 'side'
    else {
      if (id === 'walk') walk = !walk
      else up = id === 'up'
      run = begin()
      stopped = false
    }
    show()
  }
  let last = performance.now(),
    fraction = 0
  function frame(now: number) {
    if (!stopped && !document.hidden) {
      fraction += Math.min(100, now - last) * 0.06
      while (fraction >= 1) {
        fraction--
        const input = walk
          ? { x: 0, y: up ? -1 : 1, action: run.elapsed % 180 === 116 ? 'Пропустите' : '' }
          : idle
        step(run, input)
        if (run.zone !== (up ? 'exit' : 'escalator')) run = begin()
      }
      tunnel(b, run, run.tick, side)
    }
    last = now
    requestAnimationFrame(frame)
  }
  show()
  requestAnimationFrame(frame)
}
