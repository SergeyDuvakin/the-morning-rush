import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createServer, build } from 'vite'
import path from 'node:path'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'tools/visibility.ts', name: 'Trial', formats: ['iife'] } }
})
const source = (Array.isArray(bundle) ? bundle[0] : bundle).output.find((f) => f.type === 'chunk').code
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true }
})
const load = (name) => server.ssrLoadModule('/web/src/' + name + '.ts')
const { createRun } = await load('sim/plan'),
  { step } = await load('sim/step'),
  { command } = await load('sim/bot'),
  { heroIds, routeIds, routes } = await load('content/catalog'),
  { doorOpen } = await load('sim/model')
await server.close()
const samples = []
for (const route of ['R06', 'R07']) {
  for (const hero of heroIds)
    for (let seed = 10; seed < 13; seed++) {
      const r = createRun('ranked', seed, routes[route].days + 1 + (seed % 5), 1, hero, undefined, '', route)
      let i = { x: 0, y: 0 },
        idx = -1
      while (r.status === 'active' && r.tick <= r.total + (r.extra.readTicks ?? 0)) {
        if (r.zone === 'car' && doorOpen(r) && r.index !== idx) {
          idx = r.index
          samples.push(structuredClone(r))
        }
        i = r.tick % 13 === 0 ? command(r, 1) : { x: i.x, y: i.y }
        step(r, i)
      }
    }
  console.log(route, samples.length)
}
fs.mkdirSync('reports', { recursive: true })
assert.equal(samples.length, 96)
const root = 'http://127.0.0.1:49126/'
for (const engine of [chromium, webkit]) {
  const b = await engine.launch()
  try {
    const p = await b.newPage()
    await p.route('**/*', (r) => {
      const f = r.request().url().slice(root.length)
      if (!f) return r.fulfill({ contentType: 'text/html', body: '<body></body>' })
      if (f.startsWith('art/')) return r.fulfill({ path: 'web/public/' + f })
      return r.abort()
    })
    await p.goto(root)
    await p.addScriptTag({ content: source })
    await p.evaluate(() => Trial.loadArt())
    const results = []
    for (let i = 0; i < samples.length; i += 20)
      results.push(...(await p.evaluate((arr) => arr.map((r) => Trial.inspect(r)), samples.slice(i, i + 20))))
    const list = results.map((v, i) => ({ ...v, i })).sort((a, b) => a.face - b.face || a.body - b.body)
    console.log(
      engine.name(),
      list.length,
      'face<.5',
      list.filter((e) => e.face < 0.5).length,
      'body<.25',
      list.filter((e) => e.body < 0.25).length
    )
    console.log(list.slice(0, 5))
    fs.writeFileSync('reports/doors-' + engine.name() + '.json', JSON.stringify(list))
    for (const [key, ix] of Object.entries({
      reference: list.find(
        (e) => e.hero === 'tima' && e.route === 'R06' && e.seed === 10 && e.line === 'platform'
      ).i,
      worst: list[0].i,
      gena: list.find((e) => e.hero === 'gena').i,
      r06: list.find((e) => e.route === 'R06' && e.line === 'mck').i,
      r07: list.find((e) => e.route === 'R07' && e.line === 'mcd').i
    })) {
      const img = await p.evaluate((r) => Trial.shot(r), samples[ix])
      fs.writeFileSync(
        'reports/door-' + engine.name() + '-' + key + '.png',
        Buffer.from(img.split(',')[1], 'base64')
      )
    }
    assert.ok(
      list.every((v) => v.face >= 0.5 && v.body >= 0.25),
      'Пассажиры закрыли игрока у выхода'
    )
  } finally {
    await b.close()
  }
}
