import fs from 'node:fs'
import { createServer } from 'vite'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true }
})
const load = (name) => server.ssrLoadModule('/web/src/' + name + '.ts')
const { createRun } = await load('sim/plan')
const { step } = await load('sim/step')
const { context, highlight } = await load('sim/goals')
const { routes, routeIds } = await load('content/catalog')

const needed = new Set([
  'Взять жетон',
  'Жетон',
  'Войти',
  'Выйти',
  'В офис',
  'Пропуск',
  'В лифт',
  'Войти в БЦ',
  'В автобус',
  'Держаться',
  'Приложить',
  'Показать билет',
  'Проснуться'
])
const data = []
const { command } = await load('sim/bot')
await server.close()
for (const lag of [7, 21, 33, 13])
  for (const route of routeIds) {
    for (let seed = 5000; seed < 5025; seed++) {
      const r = createRun(
        'ranked',
        seed,
        routes[route].days + 1 + (seed % 5),
        1,
        'serega',
        undefined,
        '',
        route
      )
      let bot = { x: 0, y: 0 },
        taps = 0,
        car = 0,
        stand = 0,
        after = 0
      while (r.status === 'active' && r.tick < r.total + (r.extra.readTicks ?? 0)) {
        const a = context(r)
        const ready = (r.zone !== 'car' || a !== 'Держаться') && needed.has(a) && highlight(r, a) === 'ready'
        after = ready ? after + 1 : 0
        const input = { x: 1, y: 0 }
        if (after >= lag) {
          input.action = a
          taps++
          after = 0
        }
        if (r.zone === 'car') {
          car++
          if (a === 'Выйти' && !ready) stand++
        }
        if (lag === 13) bot = r.tick % 13 === 0 ? command(r, 1) : { x: bot.x, y: bot.y }
        step(r, lag === 13 ? bot : input)
      }
      if (r.status === 'active') throw Error('Незавершённый заезд')
      data.push({
        reading: (r.extra.readTicks ?? 0) / 60,
        lag,
        route,
        seed,
        status: r.status,
        zone: r.zone,
        taps: lag === 13 ? null : taps,
        stand: stand / 60,
        car: car / 60,
        elapsed: r.tick / 60,
        loss: r.penalties / 60
      })
    }
    const list = data.filter((x) => x.route === route && x.lag === lag)
    console.log(
      lag,
      route,
      list.filter((x) => x.status === 'office').length,
      ...['elapsed', 'car', 'stand', 'loss'].map((k) =>
        (list.reduce((s, x) => s + x[k], 0) / list.length).toFixed(1)
      )
    )
  }
fs.mkdirSync('reports', { recursive: true })
fs.writeFileSync('reports/reaction.json', JSON.stringify(data))
for (const lag of [7, 21, 33, 13]) {
  const list = data.filter((t) => t.lag === lag && t.status === 'office')
  console.log(
    lag === 13 ? 'standard' : lag,
    list.length,
    '/200',
    Array.from({ length: 5 }, (_, i) => list.filter((t) => t.seed % 5 === i).length)
  )
}
