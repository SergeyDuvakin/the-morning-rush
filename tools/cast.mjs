import fs from 'node:fs'
import { build } from 'vite'
import path from 'node:path'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'tools/cast.ts', name: 'Trial', formats: ['iife'] } }
})
const source = (Array.isArray(bundle) ? bundle[0] : bundle).output.find((f) => f.type === 'chunk').code
const root = 'http://127.0.0.1:49126/'
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage()
    await p.route('**/*', (r) => {
      const f = r.request().url().slice(root.length)
      if (!f) return r.fulfill({ contentType: 'text/html', body: '<body></body>' })
      if (f.startsWith('art/')) return r.fulfill({ path: 'web/public/' + f })
      return r.abort()
    })
    await p.goto(root)
    await p.addScriptTag({ content: source })
    const { result: frames, failures } = await p.evaluate(() => window.Trial.inspect())
    const dir = 'reports/cast/' + engine.name()
    fs.mkdirSync(dir, { recursive: true })
    const names = Object.keys(frames)
    assert.equal(names.length, 14)
    if (failures.length) {
      console.error(engine.name(), failures)
      process.exitCode = 1
    }
    for (const name of names)
      fs.writeFileSync(dir + '/' + name + '.png', Buffer.from(frames[name].split(',')[1], 'base64'))
    console.log(
      dir,
      names.length,
      'sheets · 8 heroes × 192 outfits · 12 NPC · 8 phases · stairs, grip, seat and door'
    )
  } finally {
    await browser.close()
  }
}
