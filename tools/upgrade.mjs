// Временный браузер. Проверяет настоящую предыдущую публикацию без обращения к Pages.
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium } = await import('playwright')
const fromThird = process.argv.includes('--alpha3')
const fromFourth = process.argv.includes('--alpha4')
const fromFifth = process.argv.includes('--alpha5')
const fromEighth = process.argv.includes('--alpha8')
const fromSeventh = process.argv.includes('--alpha7')
const compatible = process.argv.includes('--alpha6') || fromSeventh || fromEighth
const old = fromEighth
  ? '864219f6a93259bcdc5d77f2c66ce10484a79755'
  : fromSeventh
    ? '21e3a664954cd57af52851ecb0783f8c241c7486'
    : compatible
      ? '7de32461f1b9f847cf9a5659168df5041164daa0'
      : fromFifth
        ? 'e1353291df071317fa23d4840fe61ac13092b7cf'
        : fromFourth
          ? '7afcb04077dcf5c0c1bff09654f55a7e8183a71f'
          : fromThird
            ? '5bff84e4d421e04b0eb7941b75112f79dba508ad'
            : process.argv.includes('--alpha1')
              ? '9237a4117b03f43c601638d219cb27b91065920b'
              : '8c8587bd73823ea691d24176658036c32fc6e709'
const origin = 'http://127.0.0.1:5194',
  base = '/the-morning-rush/',
  url = origin + base
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json'
}
function bundle(read) {
  const meta = read('build.json')
  const files = new Map([
    ['build.json', meta],
    ['sw.js', read('sw.js')]
  ])
  const build = JSON.parse(meta)
  for (const name of Object.keys(build.files)) files.set(name, read(name))
  return { files, version: build.version }
}
const original = bundle((name) =>
  execFileSync('git', ['-c', 'safe.directory=' + process.cwd().replaceAll('\\', '/'), 'show', old + ':' + name])
)
const next = bundle((name) => fs.readFileSync('dist/' + name))
let served = original
const server = createServer((req, res) => {
  if (req.url === '/monitor') {
    res.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>QA</title>')
    return
  }
  const name = req.url.split('?')[0].slice(base.length) || 'index.html'
  if (!req.url.startsWith(base) || !served.files.has(name)) return res.writeHead(404).end()
  res
    .writeHead(200, { 'Content-Type': types[path.extname(name)], 'Cache-Control': 'no-store' })
    .end(served.files.get(name))
})
await new Promise((ok, fail) => server.on('error', fail).listen(5194, '127.0.0.1', ok))
const browser = await chromium.launch()
try {
  const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 844, height: 390 } })
  ctx.setDefaultTimeout(12000)
  const monitor = await ctx.newPage()
  await monitor.goto(origin + '/monitor')
  const read = () =>
    monitor.evaluate(async () => {
      const db = await new Promise((ok, fail) => {
        const q = indexedDB.open('the-morning-rush.prod')
        q.onsuccess = () => ok(q.result)
        q.onerror = () => fail(q.error)
      })
      const q = db.transaction('snapshots').objectStore('snapshots').get('profile')
      return new Promise((ok, fail) => {
        q.onsuccess = () => {
          db.close()
          ok(q.result)
        }
        q.onerror = () => fail(q.error)
      })
    })
  async function open() {
    const p = await ctx.newPage()
    await p.goto(url)
    await p.locator('[data-id=start],[data-id=original]').first().waitFor()
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    return p
  }
  const tap = (p, id) => p.locator('[data-id="' + id + '"]').tap()
  const version = (p) => p.evaluate(async () => (await (await fetch('./build.json')).json()).version)
  async function start(p, first) {
    await tap(p, 'start')
    if (first) await tap(p, 'skip')
    await tap(p, 'go')
    await tap(p, 'pause')
    await p.locator('[data-id=resume]').waitFor()
    return read()
  }
  async function waitForWorker(page, state) {
    for (let i = 0; i < 120; i++) {
      if (
        await page.evaluate(
          async ({ url, state }) => {
            const reg = await navigator.serviceWorker.getRegistration(url)
            return state === 'waiting'
              ? reg?.waiting?.state === 'installed'
              : reg?.active?.state === 'activated' && !reg.waiting && !reg.installing
          },
          { url, state }
        )
      )
        return
      await page.waitForTimeout(100)
    }
    throw Error('Service worker timeout: ' + state)
  }
  async function update(p, target, sibling) {
    const before = await version(p)
    served = target
    await p.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready
      await reg.update()
    })
    await waitForWorker(p, 'waiting')
    assert.equal(await version(p), before)
    await p.close()
    if (sibling) {
      await waitForWorker(sibling, 'waiting')
      assert.equal(await version(sibling), before)
      await sibling.close()
    }
    await waitForWorker(monitor, 'active')
    const result = await open()
    assert.equal(await version(result), target.version)
    return result
  }
  const originalTab = await open()
  await originalTab.reload()
  await originalTab.waitForFunction(() => !!navigator.serviceWorker.controller)
  const second = await open()
  const first = await start(second, true)
  assert.equal(
    first.run.planVersion,
    process.argv.includes('--alpha1') ? 1 : compatible ? 6 : fromFifth ? 5 : fromFourth ? 4 : fromThird ? 3 : 2
  )
  const upgraded = await update(second, next, originalTab)
  await ctx.setOffline(true)
  await upgraded.reload()
  const restored = await start(upgraded, false)
  assert.equal(restored.run.planVersion, first.run.planVersion)
  assert.equal(restored.run.extra.briskSteps, false)
  assert.deepEqual(restored.run.schedule, first.run.schedule)
  assert.equal(restored.build, next.version)
  assert.equal(restored.run.seed, first.run.seed)
  assert.equal(restored.run.total, first.run.total)
  assert.deepEqual(restored.wallet, first.wallet)
  assert(restored.run.left <= first.run.left && first.run.left - restored.run.left < 120)
  console.log('Offline resume with original plan, day and wallet OK')
  await ctx.setOffline(false)
  await tap(upgraded, 'leave')
  await tap(upgraded, 'back')
  await tap(upgraded, 'prefs')
  await tap(upgraded, 'reset')
  await tap(upgraded, 'erase')
  await upgraded.locator('[data-id=start]').waitFor()
  const current = await start(upgraded, true)
  assert.equal(current.run.planVersion, 6)
  assert.equal(current.run.extra.briskSteps, true)
  const rollback = await update(upgraded, original)
  if (compatible) {
    const older = await start(rollback, false)
    assert.equal(older.build, original.version)
    assert.deepEqual(older.run.schedule, current.run.schedule)
    assert.deepEqual(older.wallet, current.wallet)
    assert.equal(older.run.attempt, current.run.attempt)
  } else {
    await rollback.locator('[data-id=original]').waitFor()
    assert.match(await rollback.locator('body').innerText(), /новая версия/)
    assert.deepEqual(await read(), current)
  }
  const recovered = await update(rollback, next)
  const after = await start(recovered, false)
  assert.deepEqual(current.run.schedule, after.run.schedule)
  assert.deepEqual(current.wallet, after.wallet)
  console.log(
    compatible
      ? 'Compatible plan 6 restored both ways OK'
      : 'Older client refuses the newer plan without overwriting it. Reinstall and resume OK'
  )
} finally {
  await browser.close()
  server.close()
}
