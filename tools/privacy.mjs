import { preview } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const before = process.argv.includes('--before')
const dir = 'reports/standards-' + (before ? 'before' : 'after')
fs.mkdirSync(dir, { recursive: true })
const host = 'http://127.0.0.1:5206',
  key = 'the-morning-rush.diagnostics.preview./'
const server = await preview({ base: '/', preview: { host: '127.0.0.1', port: 5206, strictPort: true } })
const small = []
try {
  for (const engine of [chromium, webkit]) {
    const b = await engine.launch()
    try {
      const p = await b.newPage({ viewport: { width: 568, height: 320 }, hasTouch: true, isMobile: true })
      const lab = engine.name()
      const shot = (label) => p.screenshot({ path: dir + '/' + lab + '-' + label + '.png', scale: 'css' })
      const by = (id) => p.locator('[data-id="' + id + '"]')
      const tap = async (id) => by(id).tap({ timeout: 4500 })
      const read = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '[]'), key)
      const external = []
      p.on('request', (req) => {
        if (req.method() !== 'GET' || !req.url().startsWith(host + '/')) external.push(req.method())
      })
      await p.goto(host + '/?escalator=up&hero=gena')
      const back = p.locator('.demo a')
      await back.waitFor()
      await p.locator('#stop').tap()
      await shot('demo')
      const hero = p.getByRole('combobox', { name: 'Герой' })
      assert.equal(await hero.count(), 1)
      assert.equal(await hero.inputValue(), 'gena')
      assert.equal(await hero.locator('option').count(), 8)
      for (const id of ['gena', 'baba', 'kostya', 'serega', 'lena', 'rustam', 'tima', 'varya']) {
        await hero.selectOption(id)
        await p.locator('#down').tap()
        await p.locator('#up').tap()
        assert.equal(await hero.inputValue(), id)
      }
      const picker = await hero.boundingBox()
      if (Math.min(picker.width, picker.height) < 44 || picker.x + picker.width > 568) small.push([lab, picker])
      assert.equal(await p.evaluate(() => localStorage.length), 0)
      const size = await back.boundingBox()
      if (Math.min(size.width, size.height) < 44) small.push([lab, size])
      await p.goto(host)
      await tap('prefs')
      await shot('prefs')
      assert.deepEqual(await read(), [])
      if (before) continue
      await tap('privacy')
      await shot('privacy')
      assert.equal(await by('copyReport').count(), 0)
      await tap('back')
      await tap('back')
      await p.goto(host + '/?diagnostics=1')
      await tap('prefs')
      await tap('privacy')
      await shot('report')
      await tap('back')
      await tap('back')
      await tap('start')
      await tap('skip')
      await tap('go')
      await p.locator('[data-id=pause]').waitFor()
      await p.waitForTimeout(330)
      await p.evaluate(() => {
        for (let i = 0; i < 10; i++)
          window.dispatchEvent(
            new ErrorEvent('error', {
              message: 'secret-value',
              filename: 'https://example.test/secret?token=123',
              lineno: i + 1
            })
          )
      })
      await p.reload()
      await tap('prefs')
      await tap('privacy')
      const log = await read()
      for (const name of [
        'app_boot',
        'trip_start',
        'zone_enter',
        'tutorial_step',
        'session_end',
        'perf_sample'
      ])
        assert(
          log.some((x) => x.event === name),
          name
        )
      assert.equal(log.filter((x) => x.event === 'client_error').length, 5)
      assert(!JSON.stringify(log).includes('secret'))
      await tap('copyReport')
      await p
        .locator('[role=status]')
        .filter({ hasText: /Скопировано|Скопируй/ })
        .waitFor({ timeout: 5000 })
      await tap('clearReport')
      assert.deepEqual(await read(), [])
      await tap('back')
      await tap('back')
      assert.match(await by('start').innerText(), /Продолжить/)
      assert.deepEqual(external, [])
      console.log(lab, 'local report, explicit copy, erase, saved trip and private mode OK')
    } finally {
      await b.close()
    }
  }
  assert.deepEqual(small, [])
} finally {
  await server.close()
}
