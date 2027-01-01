import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { Script } from 'node:vm'
import assert from 'node:assert/strict'
const full = JSON.parse(readFileSync('package.json', 'utf8')).scripts['check:full'].split(' && ')
assert.equal(full[0], 'npm run check')
assert.deepEqual(full.filter((cmd) => cmd.startsWith('npm run test:balance')), [
  'npm run test:balance',
  'npm run test:balance -- 100 100'
])
assert.match(readFileSync('.github/workflows/game-v5.yml', 'utf8'), /^\s*- run: npm run check:full\s*$/m)
const source = '504a1d420eee8b62a158f2db5ba6e0743bd055a3'
const read = (f) =>
  execFileSync(
    'git',
    ['-c', 'safe.directory=' + process.cwd().replaceAll('\\', '/'), 'show', source + ':' + f],
    { maxBuffer: 8 * 1024 * 1024 }
  )
const { files, ver } = JSON.parse(read('build.json'))
const digest = (b) => createHash('sha256').update(b).digest('hex')
const raw = (f) => read(f).toString('utf8').replace(/\r\n/g, '\n')
assert.equal(ver, '4.1.11')
assert.equal(Object.keys(files).length, 80)
for (const [file, hash] of Object.entries(files)) {
  const b = read(file)
  assert(digest(b) === hash || (!file.endsWith('.png') && digest(raw(file)) === hash), file)
  if (file.endsWith('.js')) new Script(raw(file), { filename: file })
}
const markers = [
  ['street4ev', 'TR.tLeft=Math.min(TR.tTotal,ss.tLeft)'],
  ['ux5', 'const nx=TR.idx+1'],
  ['heroes_ui', "id==='baba'?save.unlockedBaba"],
  ['day', 'save.streak.n++'],
  ['zone_passage', 'z.openAt=6; z.openFor=8'],
  ['p_ui', 'Math.min(15*k,fs*1.75)'],
  ['fb6', 'introOff:!!navigator.webdriver']
]
for (const [name, marker] of markers) assert(raw('src/' + name + '.js').includes(marker), marker)
console.log(ver, '· 80 files verified · 7 historical code locations verified')
