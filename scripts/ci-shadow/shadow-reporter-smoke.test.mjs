// Bounded native reporter smoke: no actual house or compiler suite execution.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {summarizeReporter,parityReports} from './shadow-receipt-core.mjs'
const reporter=new URL('./shadow-test-reporter.mjs',import.meta.url).href

test('real Node events retain skipped suite, nested/imported skip, todo and full-vs-file parity',()=>{
 const cwd=mkdtempSync(join(tmpdir(),'health-shadow-smoke-'))
 try{
  writeFileSync(join(cwd,'helper.mjs'),"import {test} from 'node:test'; export function imported(){test('imported skip',{skip:'imported reason'},()=>{});}\n")
  writeFileSync(join(cwd,'a.test.mjs'),"import {test,describe} from 'node:test';import {imported} from './helper.mjs';describe('skipped suite',{skip:'suite reason'},()=>{test('never executed',()=>{throw Error('skipped child executed')});});test('outer',async t=>{await t.test('nested skip',{skip:'nested reason'},()=>{});});imported();\n")
  writeFileSync(join(cwd,'b.test.mjs'),"import {test} from 'node:test';test('plain pass',()=>{});test('plain todo',{todo:'todo reason'},()=>{});\n")
  writeFileSync(join(cwd,'fail.test.mjs'),"import {test} from 'node:test';test('expected failure',()=>{throw Error('expected smoke failure')});\n")
  function run(name,files,expectSuccess=true){
   const destination=join(cwd,name+'.ndjson')
   const argv=['--test','--test-reporter=spec','--test-reporter='+reporter,'--test-reporter-destination=stdout',
    '--test-reporter-destination='+destination,...files]
   // The fixture deliberately launches a fresh independent Node test process.
   // Do not inherit the parent node:test worker's recursion marker.
   const env={...process.env};delete env.NODE_TEST_CONTEXT
   const r=spawnSync(process.execPath,argv,{cwd,env,encoding:'utf8',timeout:20000})
   assert.ifError(r.error)
   if(expectSuccess)assert.equal(r.status,0,r.stdout+r.stderr)
   const raw=readFileSync(destination,'utf8')
   assert.ok(raw.endsWith('\n'))
   const events=raw.slice(0,-1).split('\n').map(JSON.parse)
   if(!expectSuccess){assert.notEqual(r.status,0);assert.throws(()=>summarizeReporter(files,events));return null}
   assert.equal(r.status,0,r.stdout+r.stderr)
   return summarizeReporter(files,events)
  }
  const full=run('full',['a.test.mjs','b.test.mjs'])
  const a=run('a',['a.test.mjs']),b=run('b',['b.test.mjs'])
  assert.equal(parityReports(full,[a,b]),true)
  const row=full.perFile.find(x=>x.file==='a.test.mjs')
  assert.ok(row.suiteSkips.some(x=>x.name==='skipped suite'&&x.reason==='suite reason'))
  assert.ok(row.skips.some(x=>x.name==='nested skip'&&x.reason==='nested reason'))
  assert.ok(row.skips.some(x=>x.name==='imported skip'&&x.definitionFile==='helper.mjs'))
  assert.ok(full.perFile.find(x=>x.file==='b.test.mjs').todos.some(x=>x.name==='plain todo'))
  run('negative',['fail.test.mjs'],false)
 }finally{rmSync(cwd,{recursive:true,force:true})}
})
