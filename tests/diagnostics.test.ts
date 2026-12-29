import { it, expect, vi, afterEach } from 'vitest'
import { Diagnostics, FrameTimes } from '../web/src/debug/diagnostics'
import { createRun } from '../web/src/sim/plan'
afterEach(() => {
  vi.unstubAllGlobals()
})
it('Интервалы измеряются без накопления отдельных кадров и сбрасываются между попытками', () => {
  const f = new FrameTimes()
  for (let i = 0; i < 95; i++) f.add(1000 / 60, false)
  for (let i = 0; i < 4; i++) f.add(55, false)
  f.add(310, true)
  expect(f.snapshot()).toEqual({
    frames: 100,
    fps_p50: 60,
    frame_ms_p95: 16.7,
    frame_ms_p99: 55,
    long_frames: 5,
    auto_pause: 1
  })
  f.reset()
  expect(f.snapshot().frames).toBe(0)
})
it('Журнал хранит последние 50 событий, фильтрует лишние поля и не наследует текст исключений', () => {
  let raw = '[]'
  vi.stubGlobal('localStorage', {
    getItem: () => raw,
    setItem: (_: string, s: string) => {
      raw = s
    },
    removeItem: () => {
      raw = '[]'
    }
  })
  const d = new Diagnostics('test')
  for (let i = 0; i < 65; i++) d.record('storage_event', { kind: 'read' })
  const all = JSON.parse(raw)
  expect(all).toHaveLength(50)
  all[12].data.input = 'secret'
  all[13].data.kind = 'secret'
  all[14].event = 'constructor'
  all[15].msg = 'secret'
  raw = JSON.stringify(all)
  const copy = new Diagnostics('test')
  expect(JSON.parse(copy.text())).toHaveLength(48)
  expect(copy.text()).not.toContain('secret')
  copy.clear()
  expect(raw).toBe('[]')
})
it('Нет места в хранилище, пауза, дедупликация, лимит ошибок, завершение вкладки', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {
      throw new Error('quota')
    }
  })
  const d = new Diagnostics('test')
  const r = createRun('ranked', 2, 1, 1)
  d.begin(r)
  d.begin(r)
  d.error('rejection')
  d.error('rejection')
  for (let i = 0; i < 7; i++) d.error('error', i)
  d.finish(1)
  d.hide()
  d.hide()
  expect(d.memoryOnly).toBe(true)
  const names = JSON.parse(d.text()).map((e: { event: string }) => e.event)
  expect(names).toEqual([
    'trip_start',
    'zone_enter',
    ...Array(5).fill('client_error'),
    'zone_exit',
    'trip_end',
    'perf_sample',
    'session_end'
  ])
})
