import assert from 'node:assert/strict'
import test from 'node:test'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'

const parser = './request.mjs'
const { request } = await import(parser)
const url = (w: unknown, c: unknown, b: unknown) =>
  `/plan?w=${w}&c=${c}&b=${b}&v=1&t=${'e'.repeat(32)}`

test('all bounded centres and widths, including both endpoints', () => {
  for (const w of [975, 1050]) {
    for (let c = 8537; c <= 8636; c++) {
      for (let b = 3350; b <= 4150; b++) {
        const raw = url(w,c,b)
        assert.equal(request(raw)?.[0], raw)
      }
    }
  }
})

test('no aliases, partial, repeated, unbounded or unknown fields', () => {
  for (const w of [0,974,976,1049,1051,'0975','+975','975.0','9.75e2']) assert.equal(request(url(w,8610,3750)), null)
  for (const c of [8536,8637,'08537','+8537','8537.0','%38%35%33%37','8537 ','','NaN']) assert.equal(request(url(975,c,3750)), null)
  for (const b of [3349,4151,'03350','3.35e3','+3350','3350.0','３３５０','3350&b=3350']) assert.equal(request(url(975,8610,b)), null)
  const raw = url(975,8610,3750)
  for (const bad of [raw+'\n',raw+'&x=1',raw.slice(0,-1),raw+'a',raw.replace('v=1','v=01'),raw.replace('v=1','v=0'),raw.replace('v=1','v=1000000000'),'/index.html','/study.zip','/../engine.mjs']) assert.equal(request(bad),null)
})

test('reviewed assets and witness lists remain independently bound', () => {
  const read = (name: string) => readFileSync(join(import.meta.dirname,name))
  const digest = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex')
  const pins = JSON.parse(read('pins.json').toString())
  assert.ok(read('launch.mjs').toString().includes(digest(read('pins.json'))))
  for (const [name, hash] of Object.entries(pins.service)) assert.equal(digest(read(name)), hash)
  for (const [name, hash] of Object.entries(pins.source)) assert.equal(digest(readFileSync(name)),hash)
  assert.equal(new Set(JSON.parse(read('required.json').toString())).size,48)
  assert.equal(new Set(read('required.txt').toString().split('\n').filter(x=>x.endsWith('.ts'))).size,28)
})

test('missing source and an extra loader flag cannot start the launcher', () => {
  const file=join(import.meta.dirname,'launch.mjs')
  const pin=createHash('sha256').update(readFileSync(file)).digest('hex')
  for (const flags of [[],['--trace-warnings']]) {
    const r=spawnSync(process.execPath,['--no-global-search-paths',...flags,file,pin,'/missing-first-source','/missing-deps','/missing-archive'],{env:{PATH:'/usr/bin:/bin'},encoding:'utf8'})
    assert.equal(r.status,1)
    assert.equal(r.stdout,'')
    assert.match(r.stderr,flags.length ? /trace-warnings/ : /missing-first-source/)
  }
})
