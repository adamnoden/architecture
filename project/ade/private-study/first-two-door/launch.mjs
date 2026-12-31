// Trust starts with the externally reviewed launcher digest in the runbook.
// Only Node builtins until every staged input has passed its independent pin.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const base = 'eb57de04e90b4d1fa701b9923ea72b706031710a'
const manifest = 'cf5b5a93250475920662dad5d78ef303688e29e85548557bfd3b83169beec9e3'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const [launcher, source, deps, archive] = process.argv.slice(2)
assert.equal(process.argv.length, 6)
assert.deepEqual(process.execArgv, ['--no-global-search-paths'])
assert.deepEqual(Object.keys(process.env), ['PATH'])
assert.equal(process.env.PATH, '/usr/bin:/bin')
assert.equal(process.version, 'v24.24.0')
const here = import.meta.dirname
const watched = new Map()
let revoked = false, notify
function revoke() {
  revoked = true
  notify?.()
}
function stamp(path) {
  const s = fs.lstatSync(path, { bigint: true })
  assert.ok(s.isFile() && fs.realpathSync.native(path) === path, 'Require canonical regular input')
  return [s.dev, s.ino, s.ctimeNs, s.size, s.mode, s.nlink].join('/')
}
function bind(path, digest) {
  const before = stamp(path)
  fs.watch(path, { persistent: false }, revoke).on('error', revoke)
  const bytes = fs.readFileSync(path)
  assert.equal(sha(bytes), digest, 'Input mismatch: ' + path)
  assert.equal(stamp(path), before)
  watched.set(path, before)
  return bytes
}
function check() {
  try {
    assert.ok(!revoked, 'Restart after verifying inputs')
    for (const [path, before] of watched) assert.equal(stamp(path), before)
  } catch (error) {
    revoke()
    throw error
  }
}
bind(import.meta.filename, launcher)
bind(process.execPath, '33a44002e9325102d5c6b62ded489d780fa5de598991538bc3c83187718ce48f')
const pins = JSON.parse(bind(join(here, 'pins.json'), manifest))
for (const [path, digest] of Object.entries(pins.tools)) bind(path, digest)
for (const path of [source, deps, archive]) assert.equal(fs.realpathSync.native(path), path)
const git = (...args) => execFileSync('/usr/bin/git', ['-C', source, ...args], { encoding: 'utf8' }).trim()
assert.equal(git('rev-parse', '--show-toplevel'), source)
assert.equal(git('rev-parse', 'HEAD'), base)
bind(git('rev-parse','--absolute-git-dir') + '/HEAD', sha(base + '\n'))
assert.equal(git('--no-optional-locks', 'status', '--porcelain', '--untracked-files=all'), '')
const study = bind(archive, 'd8ac19399057b59ef99553d905861a5115ff706b551239b5e13bedda65ec47e4')
const scratch = fs.mkdtempSync('/tmp/ovid-first-')
process.on('exit', () => fs.rmSync(scratch, { recursive: true, force: true }))
function stage(name, bytes, executable = false) {
  const dest = resolve(scratch, name)
  assert.ok(dest.startsWith(scratch + '/'))
  fs.mkdirSync(dirname(dest), { recursive: true })
  fs.writeFileSync(dest, bytes, { flag: 'wx', mode: executable ? 0o500 : 0o400 })
  bind(dest, sha(bytes))
}
stage('study.zip', study)
for (const [dir, entries, prefix] of [[here, pins.service, ''], [source, pins.source, ''], [deps, pins.dependencies, 'node_modules/']]) {
  for (const [file, digest] of Object.entries(entries)) {
    stage(prefix + file, bind(join(dir, file), digest), file.endsWith('/bin/esbuild'))
  }
}
const extract = name => execFileSync('/usr/bin/unzip', ['-p', join(scratch, 'study.zip'), name], { maxBuffer: 4194304 })
const receipt = extract('receipts/source-snapshot.json')
assert.equal(sha(receipt), '2f36805faa35f00629cb09c3c5c709e71b185e0b45def15b910bc411b2b0b6e3')
stage('receipts/source-snapshot.json', receipt)
const ids = JSON.parse(receipt).producers.sources
const folder = 'project/had/studies/architectural-datum-comparison/'
for (const name of ['development-layout.ts', 'development-mat-roof.ts', 'development-rooms.ts']) {
  const bytes = extract('source/' + name)
  assert.equal(sha(bytes), ids[folder + name])
  stage(name === 'development-rooms.ts' ? 'source/' + name : folder + name, bytes)
}
const required = JSON.parse(fs.readFileSync(join(scratch,'required.json')))
assert.equal(new Set(required).size, 48)
for (const name of required) assert.equal(sha(fs.readFileSync(join(scratch,name))), ids[name])
// A new shadowing module or changed directory poisons the whole session.
for (const dir of new Set([...watched.keys()].filter(p => p.startsWith(scratch + '/')).map(dirname))) {
  fs.watch(dir, { persistent: false }, revoke).on('error', revoke)
}
process.chdir(scratch)
process.env.TSX_DISABLE_CACHE = '1'
check()
await import(pathToFileURL(join(scratch, 'node_modules/tsx/dist/loader.mjs')))
check()
const { start } = await import(pathToFileURL(join(scratch, 'engine.mjs')))
check()
await start({ check, onDrift(fn) { notify = fn; check() } })
