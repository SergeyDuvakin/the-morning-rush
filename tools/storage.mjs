import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const base = 'http://127.0.0.1:49126/the-morning-rush/'
const allowed = JSON.parse(fs.readFileSync('dist/build.json')).files
for (const type of [chromium, webkit]) {
  const b = await type.launch()
  try {
    const errors = []
    const p = await b.newPage({
      hasTouch: true,
      viewport: { width: 844, height: 390 },
      serviceWorkers: 'block'
    })
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(4500)
    let failed = true
    await p.route('**/*', (r) => {
      const f = r.request().url().slice(base.length) || 'index.html'
      if (f === 'art/heroes.png' && failed) return r.fulfill({ status: 503, body: '' })
      return Object.hasOwn(allowed, f) ? r.fulfill({ path: 'dist/' + f }) : r.abort()
    })
    const btn = (id) => p.locator('[data-id="' + id + '"]')
    const tap = (id) => btn(id).tap()
    const put = async (mode, data) =>
      p.evaluate(
        async ({ mode, data }) =>
          new Promise((resolve, reject) => {
            const q = indexedDB.open('the-morning-rush.prod')
            q.onerror = () => reject(q.error)
            q.onsuccess = () => {
              const db = q.result,
                tx = db.transaction('snapshots', 'readwrite')
              let result
              const store = tx.objectStore('snapshots')
              if (mode === 'read') {
                const v = store.get('profile')
                v.onsuccess = () => {
                  result = v.result
                }
              } else store.put(data, mode)
              tx.oncomplete = () => {
                db.close()
                resolve(result)
              }
              tx.onabort = () => reject(tx.error)
            }
          }),
        { mode, data }
      )
    await p.goto(base)
    await btn('reload').waitFor()
    failed = false
    await p.reload()
    await btn('start').waitFor()
    await tap('prefs')
    await p
      .locator('#file')
      .setInputFiles({
        name: 'invalid.json',
        mimeType: 'application/json',
        buffer: Buffer.from('{"schema":9}')
      })
    await tap('prefs')
    await tap('back')
    await btn('start').waitFor()
    const first = await put('read')
    assert.equal(first.wallet.coins, 30)
    await put('profile', { schema: 4, bad: true })
    await p.reload()
    await btn('damaged').waitFor()
    await tap('home')
    const recovered = await put('read')
    assert.equal(recovered.wallet.coins, 30)
    const next = { schema: 77, savings: 100 }
    await put('profile', next)
    await p.reload()
    await btn('temporary').waitFor()
    assert.deepEqual(await put('read'), next)
    await tap('temporary')
    await tap('start')
    await tap('skip')
    await btn('go').waitFor()
    assert.deepEqual(await put('read'), next)
    await put('profile', recovered)
    await p.reload()
    await btn('start').waitFor()
    await p.evaluate(() => {
      const old = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        if (args[1] === 'profile') {
          this.transaction.abort()
          return
        }
        return old.apply(this, args)
      }
      window.allowWrite = () => {
        IDBObjectStore.prototype.put = old
      }
    })
    await tap('wallet')
    await tap('token')
    await tap('buy')
    await btn('write').waitFor()
    assert.equal((await put('read')).wallet.coins, 30)
    await p.evaluate(() => window.allowWrite())
    await tap('write')
    await btn('token').waitFor()
    const after = await put('read')
    assert.equal(after.wallet.coins, 25)
    assert.equal(after.wallet.tokens, 4)
    assert.deepEqual(errors, [])
    console.log(
      type.name(),
      'resource failure, import rejection, backup, future version, temporary session, aborted purchase and retry OK'
    )
  } finally {
    await b.close()
  }
}
