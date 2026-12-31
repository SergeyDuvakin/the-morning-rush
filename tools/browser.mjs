import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const visual = process.argv.includes('--visual')
const base = 'http://127.0.0.1:49126/the-morning-rush/'
const folder = 'reports/' + (visual ? 'visual' : 'browser')
fs.mkdirSync(folder, { recursive: true })
const registry = JSON.parse(fs.readFileSync('dist/build.json'))
const stats = { views: 0, buttons: 0, failures: [], errors: [], timings: [] }
const routed = async (route) => {
  const url = route.request().url().split('?')[0]
  if (!url.startsWith(base)) {
    stats.errors.push(url)
    return route.abort()
  }
  const f = url.slice(base.length) || 'index.html'
  if (!Object.hasOwn(registry.files, f) && f !== 'build.json') return route.fulfill({ status: 404, body: '' })
  return route.fulfill({ path: path.resolve('dist', f) })
}
const by = (p, id) => p.locator('[data-id="' + id + '"]')
async function tap(p, id) {
  try {
    await by(p, id).tap()
  } catch (error) {
    console.error('Before ' + id, await p.locator('body').innerText())
    throw error
  }
  await p.waitForTimeout(45)
}
async function inspect(p, name) {
  await p.locator('button').first().waitFor()
  const data = await p.evaluate(() => {
    const controls = [...document.querySelectorAll('button:not([hidden])')]
    const rects = controls.map((el) => el.getBoundingClientRect())
    const bad = []
    for (const [i, r] of rects.entries()) {
      const el = controls[i],
        key = el.dataset.id || el.dataset.control
      if (!r.width || !r.height) continue
      if (
        Math.min(r.width, r.height) < 43.95 ||
        el.scrollWidth > el.clientWidth + 1 ||
        el.scrollHeight > el.clientHeight + 1 ||
        r.x < -0.1 ||
        r.y < -0.1 ||
        r.right > innerWidth + 0.1 ||
        r.bottom > innerHeight + 0.1
      )
        bad.push([key, Math.round(r.x), Math.round(r.y), r.width, r.height, el.scrollWidth, el.clientWidth])
      for (const b of rects.slice(i + 1))
        if (
          Math.min(r.right, b.right) - Math.max(r.left, b.left) > 0.2 &&
          Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 0.2
        )
          bad.push([key, 'overlap'])
    }
    return { bad, count: controls.length }
  })
  stats.buttons += data.count
  stats.views++
  if (data.bad.length) stats.failures.push({ name, bad: data.bad })
  if (visual || data.bad.length) {
    const b = await p.screenshot({ path: folder + '/' + name + '.png', scale: 'css', animations: 'disabled' })
    if (!visual || name.includes('play')) return
    const b2 = await p.screenshot({ scale: 'css', animations: 'disabled' })
    if (createHash('sha256').update(b).digest('hex') !== createHash('sha256').update(b2).digest('hex'))
      stats.failures.push(name + ' unstable')
  }
}
// Снимок и ручное нажатие нужны именно на игровом экране. Если между
// кадрами сработала защитная пауза, возвращаемся через штатную кнопку.
async function inspectAndPause(p, name) {
  const active = by(p, 'pause'),
    resume = by(p, 'resume')
  for (let attempt = 0; attempt < 3; attempt++) {
    await active.or(resume).waitFor()
    if (await resume.isVisible()) await tap(p, 'resume')
    await active.waitFor()
    await inspect(p, name)
    if (await resume.isVisible()) continue
    try {
      await active.tap()
    } catch (error) {
      if (error.name !== 'TimeoutError' || !(await resume.isVisible())) throw error
      continue
    }
    await resume.waitFor()
    return
  }
  assert.fail(name + ' не удерживает активную поездку до ручного нажатия паузы')
}
const setup = async (ctx, width, height) => {
  const p = await ctx.newPage()
  p.setDefaultTimeout(4500)
  p.on('pageerror', (err) => stats.errors.push(String(err)))
  await p.setViewportSize({ width, height })
  await p.goto(base)
  return p
}
async function matrix(engine, browser, w, h) {
  const ctx = await browser.newContext({
    hasTouch: true,
    deviceScaleFactor: Math.max(w, h) === 844 ? 3 : 2,
    isMobile: true,
    serviceWorkers: 'block'
  })
  try {
    await ctx.route('**/*', routed)
    const p = await setup(ctx, w, h),
      name = engine + '-' + w + '-' + h + '-'
    if (h > w) {
      await inspect(p, name + 'rotate')
      await tap(p, 'turn')
    }
    await inspect(p, name + 'title')
    const now = Date.now()
    await tap(p, 'start')
    await p.locator('canvas').waitFor()
    assert(Date.now() - now < 5000)
    stats.timings.push(Date.now() - now)
    await inspect(p, name + 'play-lesson')
    await tap(p, 'skip')
    await by(p, 'catalog').waitFor()
    await inspect(p, name + 'route')
    await tap(p, 'catalog')
    await inspect(p, name + 'catalog')
    await tap(p, 'R08')
    await inspect(p, name + 'locked')
    await tap(p, 'back')
    await tap(p, 'R01')
    await tap(p, 'heroes')
    await inspect(p, name + 'heroes')
    await tap(p, 'baba')
    await tap(p, 'heroes')
    await tap(p, 'serega')
    await tap(p, 'pick')
    await tap(p, 'go')
    // Смена фокуса может остановить игру до первого касания HUD (WebKit в CI).
    if (!visual && w === 390) {
      await by(p, 'pause').waitFor()
      await p.evaluate(() => window.dispatchEvent(new Event('blur')))
      await by(p, 'resume').waitFor()
    }
    await inspectAndPause(p, name + 'play-street')
    await inspect(p, name + 'pause')
    await tap(p, 'leave')
    assert.match(await by(p, 'go').innerText(), /Продолжить/)
    await p.reload()
    await tap(p, 'start')
    assert.match(await by(p, 'go').innerText(), /Продолжить/)
    await tap(p, 'back')
    await tap(p, 'quick')
    await inspectAndPause(p, name + 'play-quick')
    await tap(p, 'leave')
    await tap(p, 'prefs')
    await inspect(p, name + 'settings')
    await p.locator('[data-flag=calm]').check()
    await tap(p, 'back')
    await p.reload()
    await tap(p, 'prefs')
    assert(await p.locator('[data-flag=calm]').isChecked())
    await tap(p, 'back')
    await tap(p, 'start')
    await tap(p, 'go')
    await p.locator('canvas').waitFor()
    await p.setViewportSize({ width: h, height: w })
    if (h < w) await tap(p, 'turn')
    await by(p, 'resume').waitFor()
    await tap(p, 'resume')
    await p.locator('canvas').waitFor()
  } finally {
    await ctx.close()
  }
}
async function saves(browser, engine) {
  const ctx = await browser.newContext({ hasTouch: true, serviceWorkers: 'block' })
  try {
    await ctx.route('**/*', routed)
    const raw = JSON.stringify({
      v: 1,
      sv: 3,
      career: 2816,
      day: { seed: 77 },
      segSave: { idx: 1, route: 1, seed: 77, tLeft: 64.5, seg: 'street2' },
      wallet: { tokens: 2, coins: 12 },
      routes: { cur: 1, days: 1 }
    })
    await ctx.addInitScript((text) => {
      if (!localStorage.getItem('davka_v1')) localStorage.setItem('davka_v1', text)
    }, raw)
    const a = await setup(ctx, 844, 390)
    await tap(a, 'start')
    await tap(a, 'restore')
    await by(a, 'go').waitFor()
    assert.match(await a.locator('.ticket-head').innerText(), /1:05/)
    const b = await setup(ctx, 844, 390)
    await by(b, 'start').waitFor()
    await tap(a, 'go')
    await by(a, 'reload').waitFor()
    assert.match(await a.locator('body').innerText(), /другой вкладке/)
    assert.equal(await a.evaluate(() => localStorage.getItem('davka_v1')), raw)
    // После проверки конфликта WebKit может оставить первую вкладку на переднем плане.
    await a.close()
    await b.bringToFront()
    await b.waitForFunction(() => !document.hidden)
    await tap(b, 'start')
    await tap(b, 'go')
    // Ждём реальный шаг часов. При разрыве кадра > 250 мс игра сама уходит на паузу.
    const active = by(b, 'pause'),
      resume = by(b, 'resume')
    let advanced = false
    for (let i = 0; i < 3 && !advanced; i++) {
      await active.or(resume).waitFor()
      if (await resume.isVisible()) await tap(b, 'resume')
      await active.waitFor()
      await b.keyboard.down('ArrowRight')
      try {
        await b.waitForFunction(() => {
          const text = document.querySelector('.clock b')?.textContent
          return (text && text !== '1:05') || !!document.querySelector('[data-id=resume]')
        })
      } finally {
        await b.keyboard.up('ArrowRight')
      }
      advanced = await b
        .locator('.clock b')
        .evaluateAll((nodes) => !!nodes[0]?.textContent && nodes[0].textContent !== '1:05')
    }
    assert(advanced, engine + ' did not progress after migration')
    if (await active.isVisible()) await tap(b, 'pause')
    await resume.waitFor()
    await tap(b, 'leave')
    await b.reload()
    await tap(b, 'start')
    await by(b, 'go').waitFor()
    assert.doesNotMatch(await b.locator('.ticket-head').innerText(), /1:05/)
    await tap(b, 'go')
    await by(b, 'pause').waitFor()
    assert.equal(await b.evaluate(() => localStorage.getItem('davka_v1')), raw)
    console.log(engine, 'legacy, conflict, reload OK')
  } finally {
    await ctx.close()
  }
}
try {
  for (const engine of ['chromium', 'webkit']) {
    const browser = await (engine === 'chromium' ? chromium : webkit).launch({ headless: true })
    try {
      const sizes = visual
        ? [
            [568, 320],
            [667, 375],
            [844, 390],
            [896, 414],
            [932, 430]
          ]
        : [
            [390, 844],
            [414, 896],
            [568, 320]
          ]
      for (const [w, h] of sizes) await matrix(engine, browser, w, h)
      if (!visual) await saves(browser, engine)
    } finally {
      await browser.close()
    }
  }
} finally {
  fs.writeFileSync(folder + '/result.json', JSON.stringify(stats, null, 2))
  console.log(JSON.stringify(stats).slice(0, 1600))
}
assert.equal(stats.failures.length + stats.errors.length, 0)
