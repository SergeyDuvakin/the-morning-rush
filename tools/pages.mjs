// Run only with synthetic profiles in a disposable browser context.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { preview } from 'vite'

if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const published = process.argv.includes('--live')
const isolated = !published && process.argv.includes('--preview')
const base = isolated ? '/the-morning-rush/v5/' : '/the-morning-rush/'
const url = (published ? 'https://sergeyduvakin.github.io' : 'http://127.0.0.1:5196') + base
const build = JSON.parse(fs.readFileSync('dist/build.json'))
const server = published
  ? null
  : await preview({ base, preview: { host: '127.0.0.1', port: 5196, strictPort: true } })
const expected = ['build.json', 'sw.js', ...Object.keys(build.files)]
const raw = JSON.stringify({ v: 1, career: 28000, routes: { cur: 1, days: 19 } })
const digest = (data) => createHash('sha256').update(data).digest('hex')

async function test(engine) {
  const b = await engine.launch()
  try {
    const ctx = await b.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { width: 320, height: 568 },
      deviceScaleFactor: 2
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(published ? 30000 : 12000)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    const by = (id) => p.locator('[data-id="' + id + '"]')
    const tap = (id) => by(id).tap()
    await p.addInitScript((value) => {
      if (!sessionStorage.getItem('fixture')) {
        localStorage.setItem('davka_v1', value)
        sessionStorage.setItem('fixture', '1')
      }
    }, raw)
    const response = await p.goto(url)
    assert.equal(response.status(), 200)
    assert.equal(p.url(), url)
    if (engine === chromium) {
      // Verify the live artefact independently of the browser cache.
      for (const name of expected) {
        const res = await ctx.request.get(url + name, { timeout: 15000 })
        assert.equal(res.status(), 200, name)
        assert.equal(digest(await res.body()), digest(fs.readFileSync('dist/' + name)), name)
      }
      console.log(expected.length, 'files verified', build.revision)
    }
    await tap('turn')
    await tap('start')
    if (isolated) await tap('skip')
    await by('go').waitFor()
    assert.match(await by('catalog').innerText(), isolated ? /1\/8/ : /8\/8/)
    assert.equal(await p.locator('.rail svg').count(), 3)
    await tap('catalog')
    await tap('R08')
    if (isolated) {
      await tap('back')
      await tap('back')
    } else {
      await by('go').waitFor()
      assert.equal(await p.locator('.rail svg').count(), 6)
      assert.match(await p.locator('h1').innerText(), /Через весь город/)
    }
    await tap('go')
    await by('pause').waitFor()
    await p.setViewportSize({ width: 568, height: 320 })
    await by('resume').waitFor()
    await tap('resume')
    await tap('pause')
    await by('resume').waitFor()
    if (engine === chromium) {
      await p.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active)
      assert.equal(await p.evaluate(async () => (await navigator.serviceWorker.ready).scope), url)
      const names = await p.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))
      assert.deepEqual(names, [isolated ? 'the-morning-rush.preview.' + base : 'the-morning-rush.prod'])
      await p.reload()
      await by('start').waitFor()
      await ctx.setOffline(true)
    }
    await p.reload()
    await tap('start')
    assert.match(await by('go').innerText(), /Продолжить/)
    assert.match(await p.locator('h1').innerText(), isolated ? /Первый день/ : /Через весь город/)
    await tap('go')
    await p.locator('canvas').waitFor()
    assert.equal(await p.evaluate(() => localStorage.getItem('davka_v1')), raw)
    assert.equal(await p.evaluate(() => typeof window.__GAME__), 'undefined')
    assert.deepEqual(errors, [])
    const fresh = await b.newPage({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } })
    fresh.setDefaultTimeout(20000)
    await fresh.goto(url)
    await fresh.locator('[data-id=start]').tap()
    await fresh.locator('[data-id=skip]').tap()
    await fresh.locator('[data-id=go]').waitFor()
    assert.match(await fresh.locator('[data-id=catalog]').innerText(), /1\/8/)
    await fresh.locator('[data-id=go]').tap()
    await fresh.locator('canvas').waitFor()
    console.log(engine.name(), 'clean profile, 4.x fixture, rotation, pause and reload OK', url)
  } finally {
    await b.close()
  }
}
try {
  for (const engine of [chromium, webkit]) await test(engine)
} finally {
  await server?.close()
}
