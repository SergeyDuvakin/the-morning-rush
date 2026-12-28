import fs from 'node:fs'
import path from 'node:path'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium } = await import('playwright')
const server = await createServer({
  cacheDir: 'node_modules/.vite-touch',
  server: { host: '127.0.0.1', port: 5195, strictPort: true, hmr: false }
})
await server.listen()
const b = await chromium.launch()
fs.mkdirSync('reports/touch', { recursive: true })
try {
  for (const mode of ['right', 'left', 'portrait']) {
    const portrait = mode === 'portrait'
    const p = await b.newPage({
      viewport: portrait ? { width: 390, height: 844 } : { width: 844, height: 390 },
      hasTouch: true,
      deviceScaleFactor: 2,
      isMobile: true
    })
    const errors = []
    p.on('pageerror', (err) => errors.push(err.message))
    p.setDefaultTimeout(7500)
    const tap = async (id) => p.locator('[data-id="' + id + '"]').tap()
    await p.goto('http://127.0.0.1:5195/?e2e=1')
    if (portrait) await tap('turn')
    if (mode === 'left') {
      await tap('prefs')
      await p.locator('[data-flag=left]').check()
      await tap('back')
    }
    await tap('start')
    await tap('skip')
    await tap('go')
    await p.locator('.stick').waitFor()
    const cd = await p.context().newCDPSession(p)
    const box = await p.locator('.stick').boundingBox()
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 }
    const touch = (type) =>
      cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [point] })
    const snap = () => p.evaluate(() => window.__GAME__.snapshot())
    const shot = async (label) =>
      p.screenshot({ path: 'reports/touch/' + mode + '-' + label + '.png', scale: 'css' })
    const x0 = (await snap()).player.x
    // Начинаем за пределами видимого диска, продолжаем ещё дальше.
    if (portrait) point.y += 156
    else if (mode !== 'left') point.x += 156
    else point.x -= 156
    await touch('touchStart')
    await p.waitForTimeout(300)
    if (mode !== 'left') assert((await snap()).player.x > x0 + 5)
    else assert((await snap()).player.x < x0 - 5)
    if (portrait) point.y += 82
    else point.x += mode === 'left' ? 156 + 52 : 105
    await touch('touchMove')
    await p.waitForTimeout(500)
    await shot('traffic')
    if (!portrait) await p.setViewportSize({ width: 844, height: 381 })
    // Второй палец снимается системой с кнопки. Первое касание должно уцелеть.
    await p
      .locator('[data-control=push]')
      .dispatchEvent('pointercancel', { pointerId: 278, pointerType: 'touch', bubbles: true })
    await p.waitForFunction(() => window.__GAME__.snapshot()?.crossed, {}, { timeout: 16000 })
    await shot('cross')
    await p.waitForFunction(
      () => {
        const r = window.__GAME__.snapshot()
        return r.zone === 'gate' && r.player.x > 98
      },
      {},
      { timeout: 9000 }
    )
    const gate = await snap()
    assert(gate.player.vx > 0)
    const use = p.locator('[data-control=use]')
    const press = async () => {
      const rect = await use.boundingBox()
      const button = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, id: 4 }
      await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point, button] })
      await p.waitForTimeout(90)
      await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [button] })
    }
    for (const [zone, label, x, y] of [
      ['gate', 'Взять жетон', 141, 117],
      ['gate', 'Жетон', 241, 133],
      ['platform', 'Войти', 331, 106]
    ]) {
      await p.waitForFunction(
        ([zone, x]) => {
          const r = window.__GAME__.snapshot()
          return r.zone === zone && r.player.x === x
        },
        [zone, x],
        { timeout: 17000 }
      )
      await p.waitForTimeout(550)
      const stopped = await snap()
      assert.equal(stopped.player.x, x)
      assert.equal(stopped.player.y, y)
      assert.equal(stopped.player.vx, 0)
      assert.equal(await use.textContent(), label)
      await shot(x === 141 ? 'desk' : zone)
      if (zone === 'platform') await p.waitForFunction(() => window.__GAME__.snapshot().elapsed >= 483)
      await press()
      if (zone === 'platform') {
        for (let burst = 0; burst < 4; burst++) await press()
        assert.equal(await p.evaluate(() => window.visualViewport?.scale), 1)
        assert.equal(await p.locator('.assist').count(), 0)
      }
    }
    await p.waitForFunction(() => {
      const r = window.__GAME__.snapshot()
      return r.zone === 'car' && r.player.x > 178
    })
    assert.equal((await snap()).spent.tokens, 1)
    await touch('touchEnd')
    await p.waitForTimeout(400)
    const released = await snap()
    assert(Math.abs(released.player.vx) < 1)
    assert.deepEqual(errors, [])
    console.log(
      mode,
      'held through signal, resize, other pointer cancellation, save and street → gate → platform → car',
      gate.tick,
      'released',
      released.player.vx
    )
    await p.close()
  }
} finally {
  await b.close()
  await server.close()
}
