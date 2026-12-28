import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium } = await import('playwright')
const server = await createServer({
  cacheDir: 'node_modules/.vite-test',
  server: { host: '127.0.0.1', port: 5198, strictPort: true, hmr: false }
})
await server.listen()
const browser = await chromium.launch()
try {
  const p = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    deviceScaleFactor: 2,
    isMobile: true
  })
  const problems = []
  p.on('pageerror', (e) => problems.push(e.message))
  p.setDefaultTimeout(5000)
  const base = 'http://127.0.0.1:5198/?e2e=1'
  const by = (id) => p.locator('[data-id="' + id + '"]')
  const tap = async (id) => {
    await by(id).tap()
  }
  const state = () => p.evaluate(() => window.__GAME__.snapshot())
  const record = async (name) => p.screenshot({ path: 'reports/journey/' + name + '.png', scale: 'css' })
  fs.mkdirSync('reports/journey', { recursive: true })
  await p.goto(base)
  await tap('start')
  await by('skip').waitFor()
  const cd = await p.context().newCDPSession(p)
  const spot = async (selector) => {
    const { x, y, width, height } = await p.locator(selector).boundingBox()
    return { x: x + width / 2, y: y + height / 2 }
  }
  const move = { ...(await spot('.stick')), id: 0 },
    push = { ...(await spot('[data-control=push]')), id: 1 }
  const touch = (type, ...touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
  const initialX = (await state()).player.x
  await touch('touchStart', move)
  move.x += 55
  await touch('touchMove', move)
  await p.waitForTimeout(330)
  await touch('touchStart', move, push)
  await touch('touchEnd', push)
  await p.waitForTimeout(95)
  const moving = await state()
  console.log('Touch', moving.player.x, moving.cool)
  assert(moving.player.x > initialX + 3 && moving.cool > 0, 'two pointers')
  await touch('touchCancel')
  await p.waitForTimeout(250)
  assert(Math.abs((await state()).player.vx) < 1)
  await tap('skip')
  await tap('go')
  await by('pause').waitFor()
  await p.evaluate(() => window.__GAME__.bot(true))
  const seen = new Set()
  const until = Date.now() + 100000
  while (!(await by('next').count()) && Date.now() < until) {
    const r = await state()
    if (!seen.has(r.zone)) {
      seen.add(r.zone)
      console.log('entered', r.zone, r.tick)
      await record(r.zone)
    }
    if (r.zone === 'car' && r.elapsed > 300 && !seen.has('reload')) {
      seen.add('reload')
      await tap('pause')
      await tap('leave')
      await by('go').waitFor()
      const paused = await state()
      await p.reload()
      await tap('start')
      await tap('go')
      await by('pause').waitFor()
      const restored = await state()
      assert.equal(restored.zone, 'car')
      assert.equal(restored.paid, true)
      assert.equal(restored.tally.score, paused.tally.score)
      assert(restored.left <= paused.left && restored.left >= paused.left - 120)
      await p.evaluate(() => window.__GAME__.bot(true))
    }
    if (await by('resume').count()) await tap('resume')
    if (await by('reload').count()) throw Error(await p.locator('body').innerText())
    await p.waitForTimeout(180)
  }
  await by('next').waitFor()
  await record('result')
  assert.equal(seen.size, 8)
  assert.equal((await state()).status, 'office')
  const replay = await p.evaluate(() => window.__GAME__.replay())
  assert.equal(replay.commands.length, 900)
  const { step } = await server.ssrLoadModule('/src/sim/step.ts')
  const sim = replay.initial
  for (const f of replay.commands) {
    assert.equal(sim.tick, f.tick)
    step(sim, f.input)
  }
  assert.deepEqual(sim, replay.final)
  await p.reload()
  await by('next').waitFor()
  await tap('next')
  await by('go').waitFor()
  assert.match(await p.locator('header').innerText(), /Вторник/)
  assert.deepEqual(problems, [])
  console.log('Touch, pointercancel, R01, mid-car reload, last 15 s replay, receipt and next day OK')
} finally {
  await browser.close()
  await server.close()
}
