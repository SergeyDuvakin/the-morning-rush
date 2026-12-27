import { createServer } from 'vite'
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  optimizeDeps: { noDiscovery: true }
})
const load = (name) => server.ssrLoadModule('/web/src/' + name + '.ts')
import fs from 'node:fs'
import assert from 'node:assert/strict'
const { createRun } = await load('sim/plan')
const { step } = await load('sim/step')
const { command } = await load('sim/bot')
const { heroIds, routeIds, supported, routes } = await load('content/catalog')
const { paceResult } = await load('sim/pace')
const { outcome } = await load('domain/result')
await server.close()
const csv = [
  'route,hero,level,seed,status,ticks,left,stars,push,help,zone,task,penalty,coins,comfort,stall,legs,scandals,debt,tokens,rides,pace'
]
const start = Number(process.argv[2] ?? 0),
  count = Number(process.argv[3] ?? 100)
let failed = 0
const folder = 'reports/series-' + start + (process.argv.includes('--no-assist') ? '-solo' : '')
fs.mkdirSync(folder, { recursive: true })
for (const route of routeIds.filter(supported))
  for (const hero of heroIds)
    for (const level of hero === 'serega' ? [0, 1, 2] : [1]) {
      const interval = [27, 13, 6][level],
        n = hero === 'serega' ? count : Math.min(count, 10)
      const times = []
      let assist = 0
      for (let seed = start; seed < start + n; seed++) {
        const r = createRun('ranked', seed, routes[route].days + 1 + (seed % 5), 1, hero, undefined, '', route)
        let i = { x: 0, y: 0 }
        let stall = 0
        const legs = []
        while (r.status === 'active' && r.tick <= r.total) {
          if (r.tick % interval === 0) i = command(r, level)
          else i = { x: i.x, y: i.y }
          if (process.argv.includes('--no-assist')) delete i.assist
          const zone = r.zone
          const elapsed = r.elapsed
          step(r, i)
          stall = Math.max(stall, r.stall)
          if (zone !== r.zone || r.status !== 'active') legs.push(zone + ':' + (elapsed + 1))
        }
        assert(Number.isFinite(r.player.x) && r.status !== 'active' && r.spent.coins <= r.initial.coins)
        csv.push(
          [
            route,
            hero,
            level,
            seed,
            r.status,
            r.tick,
            r.left,
            outcome(r).stars,
            r.tally.pushHits,
            r.tally.assisted,
            r.zone,
            outcome(r).task,
            r.penalties,
            r.spent.coins,
            r.tally.bestComfort,
            stall,
            legs.join('|'),
            r.tally.scandals,
            r.spent.debt,
            r.spent.tokens,
            r.spent.rides,
            paceResult(r)?.met ?? false
          ].join(',')
        )
        if (r.status === 'office') times.push(r.tick / 60)
        else {
          failed++
          fs.writeFileSync(
            folder + '/fail-' + route + '-' + hero + '-' + level + '-' + seed + '.json',
            JSON.stringify({
              seed,
              hero,
              level,
              route,
              interval,
              day: r.dayId,
              tick: r.tick,
              zone: r.zone,
              position: r.player,
              status: r.status
            })
          )
        }
        if (r.tally.assisted) assist++
      }
      times.sort((a, b) => a - b)
      console.log(
        route,
        hero,
        level,
        times.length + '/' + n,
        'p50',
        times[Math.floor(times.length * 0.5)]?.toFixed(1),
        'p90',
        times[Math.floor(times.length * 0.9)]?.toFixed(1),
        'assist',
        assist
      )
    }
fs.writeFileSync(folder + '/balance-' + start + '.csv', csv.join('\n'))
console.log('defeats:', failed)
