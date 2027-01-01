import fs from 'node:fs'
import { build } from 'vite'
import path from 'node:path'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const buildout = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'tools/legibility.ts', formats: ['iife'], name: 'QA' } }
})
const code = buildout[0].output.find((f) => f.type === 'chunk').code
const dir = 'reports/legibility'
fs.mkdirSync(dir, { recursive: true })
const css = buildout[0].output.find((f) => f.type === 'asset' && f.fileName.endsWith('.css')).source

const file = 'http://127.0.0.1:49126/'
for (const engine of [chromium, webkit]) {
  const b = await engine.launch(),
    bad = []
  try {
    const p = await b.newPage({
      viewport: { width: 844, height: 390 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2
    })
    p.on('pageerror', (e) => bad.push(e.message))
    await p.route('**/*', (r) => {
      const f = r.request().url().slice(file.length)
      return !f
        ? r.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="app"><div id="view"></div></main>'
          })
        : f.startsWith('art/')
          ? r.fulfill({ path: 'web/public/' + f })
          : r.abort()
    })
    await p.goto(file)
    await p.addStyleTag({ content: css })
    await p.addScriptTag({ content: code })
    await p.evaluate(() => QA.loadArt())
    for (const [width, height] of [
      [844, 390],
      [896, 414]
    ]) {
      await p.setViewportSize({ width, height })
      for (const stage of ['street1', 'platform', 'escalator', 'car']) {
        for (const calm of [false, true]) {
          await p.evaluate(([stage, calm]) => QA.motionShot(stage, calm), [stage, calm])
          await p.screenshot({
            path: dir + '/motion-' + engine.name() + '-' + stage + '-' + width + (calm ? '-calm' : '') + '.png',
            scale: 'css'
          })
        }
      }
    }

    for (const [w, h] of [
      [568, 320],
      [844, 390],
      [480, 270]
    ]) {
      await p.setViewportSize({ width: w, height: h })
      for (const name of [
        'R01-platform',
        'R02-street1',
        'R03-car',
        'R04-bus',
        'R05-street2',
        'R06-platform',
        'R07-street1',
        'R08-car',
        'R03-transfer-1',
        'R03-transfer-2',
        'R08-transfer-2',
        'R05-street2-details',
        'R07-mcd',
        'R07-mcd-show',
        'R07-mcd-check',
        'R06-mck',
        'R06-car-2'
      ]) {
        for (const [left, large] of [
          [false, false],
          [true, true],
          [false, true],
          [true, false]
        ]) {
          const problems = await p.evaluate(([name, l, g]) => QA.shot(name, l, g), [name, left, large])
          if (problems.length) bad.push({ name, w, left, large, problems })
          if (
            (w === 568 || (w === 480 && left) || (w === 844 && left && name === 'R07-street1')) &&
            left === large &&
            engine === chromium
          )
            await p.screenshot({ path: dir + '/' + name + '-' + w + (left ? 'L' : '') + '.png', scale: 'css' })
        }
      }
    }
    console.log(dir, engine.name(), bad.length)
    if (bad.length) {
      console.log(bad[0])
      process.exitCode = 1
    }
    fs.writeFileSync(dir + '/bad-' + engine.name() + '.json', JSON.stringify(bad))
  } finally {
    await b.close()
  }
}
