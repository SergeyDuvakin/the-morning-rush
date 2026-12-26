import fs from 'node:fs'
import { PNG } from 'pngjs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const original = JSON.parse(fs.readFileSync('tools/art-hashes.json'))
const dest = 'web/public/'
const sheets = JSON.parse(fs.readFileSync(dest + 'art/frames.json'))
if (process.argv.includes('--strict')) {
  for (const [file, hash] of Object.entries(original))
    assert.equal(
      createHash('sha256')
        .update(fs.readFileSync(dest + file))
        .digest('hex'),
      hash,
      file
    )
}
const colors = new Set()
let count = 0
for (const [id, { url, map }] of Object.entries(sheets)) {
  assert.equal(url, 'art/' + id + '.png')
  assert(Object.hasOwn(original, url))
  const pic = PNG.sync.read(fs.readFileSync(dest + url))
  for (const [x, y, w, h] of Object.values(map)) {
    assert(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= pic.width && y + h <= pic.height, id)
    count++
  }
  for (let i = 0; i < pic.data.length; i += 4)
    if (pic.data[i + 3]) colors.add(pic.data.toString('hex', i, i + 3))
}
assert.equal(Object.keys(sheets).length, 7)
assert.equal(count, 469)
fs.mkdirSync('reports', { recursive: true })
fs.writeFileSync('reports/palette.json', JSON.stringify([...colors].sort()))
console.log('7 original sheets ·', count, 'frames ·', colors.size, 'colors')
