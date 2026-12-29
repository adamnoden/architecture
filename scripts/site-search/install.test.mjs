import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync, copyFileSync, appendFileSync, linkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { files, prepare } from './install.mjs'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { EXPECTED, sha } from '../build-site.mjs'
import { planHealth } from '../ci-health-cold-fanout.mjs'

function fixture(t) {
  const root=mkdtempSync(join(tmpdir(),'search-'))
  t.after(()=>rmSync(root,{force:true,recursive:true}))
  for(const file of files) {
    mkdirSync(dirname(join(root,file)),{recursive:true})
    copyFileSync(file,join(root,file))
  }
  return root
}
for(const role of ['control','ordered-a','ordered-b']) test(role,t=>{
  const root=fixture(t)
  const {original,installed}=prepare(root,role)
  assert.notEqual(original.hashes[4], installed.hashes[4])
  assert.throws(()=>prepare(root,role))
})
for(const file of files) test('refuse drift '+file,t=>{
  const root=fixture(t)
  appendFileSync(join(root,file),' ')
  assert.throws(()=>prepare(root,'ordered-a'))
})
test('reject linked chunk',t=>{
  const root=fixture(t)
  linkSync(join(root,files[4]),join(root,'other'))
  assert.throws(()=>prepare(root,'control'))
})


test('single explicit docs entry in the full cold plan, no lifecycle bypass',()=>{
  const raw=readFileSync('package.json')
  const {scripts}=JSON.parse(raw)
  assert.equal(scripts['docs:build'],'node scripts/build-site.mjs')
  for(const name of ['predocs:build','postdocs:build','postinstall'])
    assert(!Object.hasOwn(scripts,name))
  const plan=planHealth(raw)
  assert.equal(plan.packageSHA256,sha(raw))
  for(const role of ['ordinary-oracle','health-core']) {
    assert.deepEqual(plan.roles[role].filter(c=>c.command==='npm run docs:build'),
      [{command:'npm run docs:build',script:scripts['docs:build']}])
  }
})

test('production CLI refuses a physical serial-control chunk before executing VitePress',t=>{
  const root=fixture(t)
  for(const file of ['.nvmrc','package.json','scripts/build-site.mjs',
    'scripts/site-search/install.mjs','scripts/site-search/ordered.mjs',EXPECTED.cli]) {
    mkdirSync(dirname(join(root,file)),{recursive:true})
    copyFileSync(file,join(root,file))
  }
  prepare(root,'control')
  const result=spawnSync(process.execPath,['scripts/build-site.mjs'],{
    cwd:root,env:{PATH:process.env.PATH},encoding:'utf8',timeout:10000
  })
  assert.equal(result.status,1)
  assert.match(result.stderr,/unreviewed initial chunk \(including serial control\)/)
  assert.equal(sha(readFileSync(join(root,EXPECTED.chunk))),EXPECTED.control)
})
