import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import { preview } from 'vite'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium } = await import('playwright')
const server = await preview({
  base: '/the-morning-rush/',
  preview: { host: '127.0.0.1', port: 5197, strictPort: true }
})
const b = await chromium.launch()
try {
  const context = await b.newContext({ hasTouch: true, viewport: { width: 844, height: 390 } })
  const p = await context.newPage()
  p.setDefaultTimeout(5000)
  const url = 'http://127.0.0.1:5197/the-morning-rush/'
  await p.goto(url)
  await p.locator('[data-id=start]').waitFor()
  const scope = await p.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  assert.equal(scope, url)
  await p.reload()
  await p.locator('[data-id=start]').tap()
  await p.locator('[data-id=skip]').tap()
  await p.locator('[data-id=go]').tap()
  await p.locator('[data-id=pause]').tap()
  await p.locator('[data-id=resume]').waitFor()
  await context.setOffline(true)
  await p.reload()
  await p.locator('[data-id=start]').tap()
  const resume = p.locator('[data-id=go]')
  assert.match(await resume.innerText(), /Продолжить/)
  await resume.tap()
  await p.locator('canvas').waitFor()
  console.log('Offline launch and active R01 restored', scope)
} finally {
  await b.close()
  await server.close()
}
