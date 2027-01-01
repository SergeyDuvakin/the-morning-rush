import fs from 'node:fs'
import assert from 'node:assert/strict'
const lock = JSON.parse(fs.readFileSync('package-lock.json', 'utf8'))
const inventory = Object.entries(lock.packages)
  .filter(([location]) => location)
  .map(([location, p]) => {
    assert(p.license && p.version, 'Нет версии или лицензии ' + location)
    return { location, version: p.version, license: p.license, development: !!p.dev, optional: !!p.optional }
  })
const delivered = inventory.filter((p) => !p.development)
assert.deepEqual(
  delivered.map((x) => x.location),
  ['node_modules/zod'],
  'Обновите список поставляемых библиотек и уведомлений'
)
const source = delivered[0].location
const pkg = JSON.parse(fs.readFileSync(source + '/package.json', 'utf8'))
assert.equal(pkg.version, delivered[0].version)
assert.equal(pkg.license, delivered[0].license)
const notice = fs.readFileSync(source + '/LICENSE', 'utf8').replaceAll('\r\n', '\n')
assert.ok(notice.includes('Copyright'))
const file = 'dist/THIRD_PARTY_NOTICES.txt'
const text = pkg.name + ' ' + pkg.version + '\n\n' + notice
if (process.argv.includes('--write')) fs.writeFileSync(file, text)
assert.equal(fs.readFileSync(file, 'utf8'), text)
fs.mkdirSync('reports', { recursive: true })
fs.writeFileSync('reports/dependencies.json', JSON.stringify(inventory, null, 2))
console.log(
  inventory.length,
  'lockfile entries;',
  delivered.length,
  'runtime;',
  pkg.name,
  pkg.version,
  pkg.license
)
