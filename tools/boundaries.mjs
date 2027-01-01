import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const root = path.resolve('web/src'),
  done = new Set()
function visit(file, chain = []) {
  assert(!chain.includes(file), chain.concat(file).join(' → '))
  if (done.has(file)) return
  const layer = path.relative(root, file).split(path.sep)[0]
  const data = fs.readFileSync(file, 'utf8')
  assert(data.trimEnd().split('\n').length <= 400, file + ' exceeds 400 lines')
  for (const [, name] of data.matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+)['"]/g)) {
    if (name.endsWith('.css')) continue
    const target = path.resolve(path.dirname(file), name + '.ts'),
      dep = path.relative(root, target).split(path.sep)[0]
    if (['domain', 'sim', 'content'].includes(layer))
      assert(['domain', 'sim', 'content', 'config'].includes(dep), file + ' → ' + dep)
    visit(target, [...chain, file])
  }
  done.add(file)
}
for (const file of fs.readdirSync(root, { recursive: true }))
  if (file.endsWith('.ts')) visit(path.resolve(root, file))
console.log(done.size, 'modules · boundaries OK')
