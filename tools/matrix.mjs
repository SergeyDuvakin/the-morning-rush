import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const ssr = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true }
})
const load = (f) => ssr.ssrLoadModule('/web/src/' + f + '.ts')
const { routeIds, heroIds, journeys } = await load('content/catalog')
const { createRun, arrive } = await load('sim/plan')
const { fresh, unlock } = await load('domain/profile')
await ssr.close()
const folder = 'reports/matrix'
fs.mkdirSync(folder, { recursive: true })
const url = 'http://127.0.0.1:49126/the-morning-rush/'
const allowed = JSON.parse(fs.readFileSync('dist/build.json')).files
const failures = []
let checks = 0
for (const browserType of [chromium, webkit]) {
  const browser = await browserType.launch()
  try {
    const p = await browser.newPage({
      viewport: { width: 568, height: 320 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block'
    })
    p.on('pageerror', (err) => failures.push(err.message))
    p.setDefaultTimeout(4000)
    await p.route('**/*', (r) => {
      const f = r.request().url().slice(url.length) || 'index.html'
      return Object.hasOwn(allowed, f) ? r.fulfill({ path: 'dist/' + f }) : r.abort()
    })
    const name = browserType.name()
    const by = (id) => p.locator('[data-id="' + id + '"]')
    const tap = async (id) => {
      await by(id).tap()
    }
    const shot = async (label) => {
      const bad = await p.evaluate(() => {
        const errors = []
        const rect = (el) => el.getBoundingClientRect()
        const controls = [
          ...document.querySelectorAll('button:not([hidden]),.node b,.node small,h1,.ribbon,.task')
        ]
        for (const el of controls) {
          const a = rect(el)
          if (
            a.width &&
            a.height &&
            (a.left < -0.25 ||
              a.top < -0.25 ||
              a.right > innerWidth + 0.25 ||
              a.bottom > innerHeight + 0.25 ||
              el.scrollWidth > el.clientWidth + 1 ||
              el.scrollHeight > el.clientHeight + 1)
          )
            errors.push(el.innerText)
        }
        return errors
      })
      checks++
      if (bad.length) failures.push([name, label, bad])
      await p.screenshot({ path: folder + '/' + name + '-' + label + '.png', scale: 'css' })
    }
    await p.goto(url)
    await by('start').waitFor()
    const inject = async (state) => {
      await tap('prefs')
      await p.locator('#file').setInputFiles({
        name: 'fixture.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(state))
      })
      await tap('replace')
      await by('start').waitFor()
    }
    const profile = fresh()
    profile.days = 19
    profile.week.completed = 3
    profile.weekendDone = true
    profile.prefs.tutorial = true
    profile.wallet.coins = 120
    profile.career = 38000
    unlock(profile)
    await inject(profile)
    await tap('start')
    for (const id of routeIds) {
      await tap('catalog')
      await tap(id)
      await by('go').waitFor()
      await shot('card-' + id)
    }
    await tap('go')
    await tap('pause')
    await tap('leave')
    await tap('catalog')
    await tap('R02')
    await tap('stay')
    assert.match(await p.locator('h1').innerText(), /Через весь город/)
    await tap('catalog')
    await tap('R02')
    await tap('change')
    await by('go').waitFor()
    assert.match(await p.locator('h1').innerText(), /Через светофор/)
    await tap('back')
    await p.setViewportSize({ width: 844, height: 390 })
    await p.addStyleTag({ content: '#app{padding:0 44px 21px}' })
    // Ранний выход выбирается уже после посадки, когда табло видимо.
    profile.route = 'R04'
    const ride = createRun('ranked', 89, 20, 1, profile.hero, profile.wallet, '', 'R04')
    arrive(ride, journeys.R04.indexOf('bus'))
    ride.extra.busStart = 1
    ride.tick = ride.elapsed = 12
    profile.run = ride
    await inject(profile)
    await tap('start')
    await tap('go')
    const destination = p.locator('.rail-info span')
    const yard = p.locator('[data-control=forkB]')
    await yard.waitFor()
    assert.equal(await destination.textContent(), '→ Метро')
    await yard.tap()
    await yard.waitFor({ state: 'hidden' })
    await shot('play-early-stop')
    assert.equal(await destination.textContent(), '→ Двор')
    await tap('pause')
    await tap('leave')
    await tap('back')
    for (const [i, zone] of [
      'street1',
      'bus',
      'mcd',
      'gate',
      'escalator',
      'platform',
      'car',
      'transfer',
      'mck',
      'exit',
      'street2',
      'office'
    ].entries()) {
      const route = zone === 'mcd' ? 'R07' : 'R08'
      const hero = heroIds[i % 8]
      profile.hero = hero
      profile.route = route
      const r = createRun('ranked', 89, 20, 1, hero, profile.wallet, '', route)
      arrive(r, journeys[route].indexOf(zone))
      profile.run = r
      await inject(profile)
      await tap('start')
      await by('go').waitFor()
      await shot('resume-' + zone)
      await tap('go')
      await by('pause').waitFor()
      await shot('play-' + zone)
      if (zone === 'car') {
        const board = p.locator('.rail-info')
        assert(await board.isVisible(), 'Табло должно быть в верхней панели вне движущихся вагонов')
        const stops = r.schedule.service[r.index].stops
        assert.equal(await board.locator('span').textContent(), '→ ' + stops.at(-1))
        assert.equal(await board.locator('strong').textContent(), 'Ещё ' + stops.length + ' ост.')
        const bounds = await p.locator('.travel').boundingBox()
        const canvas = await p.locator('.play canvas').boundingBox()
        assert(bounds.y + bounds.height <= canvas.y + (36 * canvas.height) / 207, 'Табло опустилось на окна')
      }
      await tap('pause')
      await tap('leave')
      await tap('back')
    }
    profile.run = null
    profile.days = 20
    await inject(profile)
    await tap('start')
    await by('sleep').waitFor()
    await shot('weekend')
    await tap('sleep')
    await tap('route')
    await by('go').waitFor()
    await tap('back')
    await p.addStyleTag({ content: '#app{padding:0}' })
    await p.setViewportSize({ width: 568, height: 320 })
    await tap('prefs')
    await p.locator('[data-flag=large]').check()
    await p.locator('[data-flag=left]').check()
    await tap('back')
    await by('start').waitFor()
    await shot('large-title')
    await tap('start')
    await shot('large-card')
    await tap('go')
    await by('pause').waitFor()
    await shot('large-play')
    await tap('pause')
    await by('resume').waitFor()
    await shot('large-pause')
  } finally {
    await browser.close()
  }
}
console.log('Matrix', checks, 'views', failures.slice(0, 20))
assert.equal(failures.length, 0)
