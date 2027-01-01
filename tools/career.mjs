import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true }
})
const load = (name) => server.ssrLoadModule('/web/src/' + name + '.ts')
const { fresh, profileSchema, selectRoute, buyHero } = await load('domain/profile')
const { weekendPending, closeWeekend } = await load('domain/week')
const { createRun, restart } = await load('sim/plan')
const { rememberWeek } = await load('sim/encounters')
const { step } = await load('sim/step')
const { seedFor } = await load('app/session')
const { command } = await load('sim/bot')
const { settle } = await load('domain/result')
const { heroIds, routeIds } = await load('content/catalog')
await server.close()
function play(r) {
  let i = { x: 0, y: 0 }
  while (r.status === 'active' && r.tick < r.total + (r.extra.readTicks ?? 0)) {
    i = r.tick % 13 === 0 ? command(r, 1) : { x: i.x, y: i.y }
    step(r, i)
  }
  assert.notEqual(r.status, 'active', r.zone)
  return r
}
const timeline = []
for (const empty of [true, false]) {
  let p = fresh()
  if (empty) {
    p.wallet.tokens = p.wallet.coins = 0
  }
  const first = { serega: 0 }
  for (let day = 1; day <= 20; day++) {
    assert.ok(selectRoute(p, p.open.at(-1)))
    const w = structuredClone(p.wallet)
    const r = createRun('ranked', seedFor(p), day, ++p.serial, p.hero, p.wallet, p.daily, p.route)
    rememberWeek(r, p.last)
    p.receipt = null
    p.run = r
    assert.ok(!buyHero(p, 'gena'))
    play(r)
    assert.deepEqual(w, p.wallet)
    const again = restart(r, p.serial + 1, false)
    assert.deepEqual(again.initial, w)
    assert.equal(again.spent.coins + again.spent.tokens + again.spent.debt, 0)
    const receipt = settle(p, r)
    if (empty && day === 1) assert.equal(p.wallet.debt, 1)
    assert.equal(p.wallet.coins, w.coins + receipt.coins - r.spent.coins)
    const after = structuredClone(p)
    assert.deepEqual(settle(p, r), receipt)
    assert.deepEqual(after, p)
    if (weekendPending(p)) {
      const id = (day / 5 - 1) % 3
      p.week.run = play(
        createRun('weekend', seedFor(p), day + 1, ++p.serial, p.hero, p.wallet, p.daily, 'R01', id)
      )
      assert.ok(closeWeekend(p, id))
      assert.ok(!closeWeekend(p, id))
    }
    p = profileSchema.parse(JSON.parse(JSON.stringify(p)))
    for (const hero of p.owned) first[hero] ??= day
    timeline.push({
      empty,
      day,
      route: r.route,
      status: r.status,
      score: p.career,
      wallet: p.wallet,
      heroes: [...p.owned]
    })
  }
  assert.deepEqual(p.open, routeIds)
  assert.deepEqual(p.owned, heroIds)
  console.log(empty ? 'Без средств' : 'Стартовый набор', first, p.career, p.wallet)
}
fs.mkdirSync('reports', { recursive: true })
fs.writeFileSync('reports/career.json', JSON.stringify(timeline, null, 2))
