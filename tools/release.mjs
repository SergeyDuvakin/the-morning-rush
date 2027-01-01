import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
const entries = () =>
  fs
    .readdirSync('dist', { recursive: true })
    .map((s) => s.replaceAll('\\', '/'))
    .filter((f) => fs.statSync('dist/' + f).isFile())
    .sort()
const read = (f) => fs.readFileSync('dist/' + f)
const digest = (b) => createHash('sha256').update(b).digest('hex')
const files = {}
for (const f of entries()) {
  if (['sw.js', 'build.json'].includes(f)) continue
  assert(
    /^(THIRD_PARTY_NOTICES\.txt|index\.html|site\.webmanifest|(?:favicon-32|icon-192|apple-touch-icon)\.png|art\/(?:frames\.json|(?:cover|heroes|pr|pg|tr|gtr|umb|ch)\.png)|assets\/[\w-]+\.(js|css))$/.test(
      f
    ),
    f
  )
  const data = read(f)
  files[f] = { bytes: data.length, sha256: digest(data) }
  if (f.endsWith('.js'))
    assert(
      !/telegram-web-app|api.telegram.org|window\.__GAME__|cdn\.jsdelivr|YANDEX_SDK/i.test(data.toString()),
      f
    )
}
for (const f of Object.keys(files).filter((f) => f.startsWith('art/')))
  assert.equal(files[f].sha256, digest(fs.readFileSync('web/public/' + f)))
const revision = digest(JSON.stringify(files)).slice(0, 16)
const git = (...args) =>
  execFileSync('git', ['-c', 'safe.directory=' + process.cwd().replaceAll('\\', '/'), ...args], {
    encoding: 'utf8'
  }).trim()
const version = JSON.parse(fs.readFileSync('package.json')).version
if (!process.argv.includes('--check') && !process.argv.includes('--clean')) {
  const build = {
    version,
    commit: git('rev-parse', 'HEAD'),
    dirty: !!git('status', '--porcelain'),
    schema: 4,
    contentVersion: 1,
    revision,
    files
  }
  fs.writeFileSync('dist/build.json', JSON.stringify(build, null, 2))
  fs.writeFileSync('dist/sw.js', workerFor(revision, files))
}
function workerFor(revision, files) {
  return fs
    .readFileSync('tools/sw.js', 'utf8')
    .replace('__REVISION__', revision)
    .replace('/*assets*/[]', JSON.stringify([...Object.keys(files), 'build.json']))
}
const manifest = JSON.parse(read('build.json'))
if (process.argv.includes('--clean')) {
  assert.equal(manifest.dirty, false, 'Сборка с незаписанными изменениями')
  assert.equal(git('status', '--porcelain'), '', 'Рабочая копия изменилась')
  assert.equal(manifest.commit, git('rev-parse', 'HEAD'))
  assert.equal(manifest.version, version)
}
assert.deepEqual(manifest.files, files)
assert.equal(manifest.revision, revision)
assert.equal(read('sw.js').toString(), workerFor(revision, files))
let total = 0,
  gzip = 0
for (const f of entries()) {
  const data = read(f)
  total += data.length
  if (f.endsWith('.js')) gzip += gzipSync(data, { level: 9 }).length
}
console.log({ revision, total, gzip })
assert(total <= 2 * 1024 * 1024 && gzip <= 150 * 1024, 'Bundle exceeds budget')
