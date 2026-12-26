import fs from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import path from 'node:path'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium } = await import('playwright')
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'tools/render-trial.ts', name: 'Trial', formats: ['iife'] } }
})
const source = (Array.isArray(bundle) ? bundle[0] : bundle).output.find((f) => f.type === 'chunk').code
const engine = fs.readFileSync('node_modules/phaser/dist/phaser.min.js')
const report = { phaserGzip: gzipSync(engine, { level: 9 }).length, jsBudget: 153600, runs: [] }
const browser = await chromium.launch()
try {
  const root = 'http://127.0.0.1:49126/'
  for (const adapter of ['canvas', 'phaser']) {
    const p = await browser.newPage()
    await p.route('**/*', (r) => {
      const f = r.request().url().slice(root.length)
      if (f === '') return r.fulfill({ contentType: 'text/html', body: '<body></body>' })
      if (f === 'engine.js') return r.fulfill({ contentType: 'application/javascript', body: engine })
      if (f.startsWith('art/')) return r.fulfill({ path: 'web/public/' + f })
      return r.abort()
    })
    await p.goto(root)
    if (adapter === 'phaser') await p.addScriptTag({ url: root + 'engine.js' })
    await p.addScriptTag({ content: source })
    const runs = await p.evaluate(async (a) => await window.Trial.run(a), adapter)
    report.runs.push(...runs)
    await p.close()
  }
  for (let i = 0; i < 2; i++) assert.equal(report.runs[i].checksum, report.runs[i + 2].checksum)
  fs.writeFileSync('reports/renderer.json', JSON.stringify(report, null, 2))
  console.log(report)
} finally {
  await browser.close()
}
