import fs from 'node:fs'
import assert from 'node:assert/strict'
const t = JSON.parse(fs.readFileSync('web/src/ui/theme.json', 'utf8'))
const write = process.argv.includes('--write')
const header = '/* Generated from ui/theme.json · npm run theme */\n'
function output(path, body) {
  const file = 'web/src/' + path
  if (write) fs.writeFileSync(file, header + body)
  else
    assert.equal(
      fs.readFileSync(file, 'utf8').replaceAll('\r', ''),
      header + body,
      file + ' is stale. Run npm run theme'
    )
}
function block(selector, values) {
  return (
    selector +
    ' {\n' +
    Object.entries(values)
      .map(([k, v]) => '  --' + k + ': ' + v + ';')
      .join('\n') +
    '\n}\n'
  )
}
function safe(sides) {
  assert.deepEqual([...sides].sort(), ['bottom', 'left', 'right', 'top'])
  return sides.map((s) => 'env(safe-area-inset-' + s + ')').join(' ')
}
for (const v of Object.values({ ...t.palette, ...t.signal }))
  assert.match(v, /^#(?:[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i)
for (const v of [
  t.base.hit,
  t.base['ctrl-height'],
  t.compact['ctrl-height'],
  t.compact['action-height'],
  t.base['action-height']
]) {
  assert.match(v, /^\d+px$/)
  assert(parseInt(v, 10) >= 44)
}
output(
  'ui/theme.css',
  block(':root', {
    ...t.palette,
    ...t.signal,
    ...t.base,
    safe: safe(t.safe.normal),
    'safe-rotated': safe(t.safe.rotated)
  }) +
    block('#app.compact', t.compact) +
    block('#app.large', t.large) +
    block('#app.large.compact', t.largeCompact)
)
output('render/theme.ts', 'export const signalColor = ' + JSON.stringify(t.signal, null, 2) + ' as const\n')
