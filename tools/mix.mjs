import { build } from 'vite'
import path from 'node:path'
import assert from 'node:assert/strict'
import fs from 'node:fs'
if (fs.existsSync('.playwright')) process.env.PLAYWRIGHT_BROWSERS_PATH = path.resolve('.playwright')
const { chromium, webkit } = await import('playwright')
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'web/src/fx/audio.ts', name: 'Mix', formats: ['iife'] } }
})
const code = bundle[0].output.find((x) => x.type === 'chunk').code
const result = {}
for (const engine of [chromium, webkit]) {
  const b = await engine.launch()
  try {
    const p = await b.newPage()
    await p.addScriptTag({ content: code })
    const levels = await p.evaluate(async () => {
      const Audio = window.OfflineAudioContext || window.webkitOfflineAudioContext
      if (!Audio) {
        const quiet = new window.Mix.Sound(() => ({ mute: false, calm: true, haptic: false }))
        quiet.unlock()
        quiet.cue('alarm')
        quiet.music(true)
        quiet.suspend()
        return { unsupported: true }
      }
      async function play(cues, settings = {}, frequencies = []) {
        const ctx = new Audio(1, 24000, 48000)
        // Подаём настоящие узлы Web Audio на буфер без звука из динамиков.
        const sound = new window.Mix.Sound(() => ({
          music: 100,
          sfx: 100,
          voice: 100,
          calm: true,
          haptic: false,
          ...settings
        }))
        sound.ctx = {
          state: 'running',
          currentTime: 0,
          suspend: async () => {},
          createGain: () => ctx.createGain(),
          createOscillator: () => {
            const osc = ctx.createOscillator()
            frequencies.push(osc)
            return osc
          },
          destination: ctx.destination
        }
        for (const cue of cues)
          if (cue === 'pause') sound.suspend()
          else if (cue === 'music') sound.music(true)
          else sound.cue(cue)
        const pcm = (await ctx.startRendering()).getChannelData(0)
        let peak = 0
        for (const sample of pcm) peak = Math.max(peak, Math.abs(sample))
        return Number(peak.toFixed(5))
      }
      const all = ['alarm', 'door', 'please', 'music', 'push', 'ticket', 'step', 'click']
      const nodes = []
      const busy = await play(
        ['music', 'ticket', 'step', 'please', 'click', 'go', 'hold', 'door', 'alarm'],
        {},
        nodes
      )
      return {
        busy,
        notes: nodes.map((n) => n.frequency.value),
        paused: await play([...all, 'pause']),
        mute: await play(all, { mute: true }),
        musicOff: await play(['music'], { music: 0 }),
        voiceOff: await play(['please'], { voice: 0 }),
        fxOff: await play(['alarm'], { sfx: 0 }),
        step: await play(['step']),
        door: await play(['door']),
        half: await play(['door'], { sfx: 50 }),
        alarm: await play(['alarm']),
        voice: await play(['please']),
        music: await play(['music']),
        mix: await play(all)
      }
    })
    console.log(engine.name(), levels)
    if (levels.unsupported) {
      result[engine.name()] = { offlineAudio: false }
      console.log('Offline rendering unavailable. Silent fallback only.')
      continue
    }
    assert.equal(levels.mute + levels.musicOff + levels.voiceOff + levels.fxOff, 0)
    assert.equal(levels.paused, 0)
    assert.ok(levels.busy > 0 && levels.busy < 0.85 && levels.notes.length <= 10)
    assert.deepEqual(levels.notes.slice(-4), [784, 784, 280, 220])
    assert(levels.mix < 0.85 && levels.mix > 0 && levels.music > 0 && levels.voice > 0 && levels.step > 0)
    assert(
      levels.alarm > levels.step * 2 &&
        levels.door > levels.music &&
        Math.abs(levels.half * 2 - levels.door) < 0.01
    )
    result[engine.name()] = levels
  } finally {
    await b.close()
  }
}
fs.mkdirSync('reports', { recursive: true })
fs.writeFileSync('reports/mix.json', JSON.stringify(result, null, 2))
