// Private bounded smoke; no house/compiler tests or admission.
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {summarizeIdentity,verifyIdentityParity,projectNative} from './native-identity-reporter.mjs'
const reporter=new URL('./native-identity-reporter.mjs',import.meta.url).href
const fixtures={
  'a.test.cjs':"const {test,describe}=require('node:test');for(let i=0;i<2;i++)describe('twins',()=>{test('same',()=>{});test('dynamic '+i,()=>{});});test('outer',async t=>{await t.test('nested',()=>{});});test('skip',{skip:'why'},()=>{});test('todo',{todo:'later'},()=>{throw Error('expected')});",
  'b.test.cjs':"const {test,describe}=require('node:test');describe('twins',()=>{test('same',()=>{});});test('same',()=>{});describe('skipped suite',{skip:'reason'},()=>{test('never',()=>{throw Error('must not execute')})});",
  'fail.test.cjs':"const {test}=require('node:test');test('bad',()=>{throw Error('bad')});",
  'cancel.test.cjs':"const {test}=require('node:test');test('aborted test',{signal:AbortSignal.abort()},()=>{});",
  'premature.test.cjs':"process.exit(0)",
  'nonzero.test.cjs':"process.exit(3)",
  'late-exit.test.cjs':"const {test}=require('node:test');test('x',()=>{});process.exitCode=3;"
}
test('native event trees preserve full crossing-file and nested multiplicity',()=>{
  const cwd=mkdtempSync(join(tmpdir(),'rh-native-identity-'))
  try{
    for(const [f,source] of Object.entries(fixtures))writeFileSync(join(cwd,f),source)
    function run(id,files,expectedReporterError=null){
      const destination=join(cwd,id+'.ndjson')
      const env={...process.env};delete env.NODE_TEST_CONTEXT
      const cmd=['--test','--test-reporter=tap','--test-reporter='+reporter,'--test-reporter-destination=stdout','--test-reporter-destination='+destination,...files]
      const r=spawnSync(process.execPath,cmd,{cwd,env,encoding:'utf8',timeout:20000})
      assert.ifError(r.error);assert.match(r.stdout,/^TAP version 13/m)
      if(expectedReporterError)assert.match(r.stderr,expectedReporterError)
      const raw=readFileSync(destination,'utf8');assert.ok(raw.endsWith('\n'))
      return {id,events:raw.trimEnd().split('\n').map(JSON.parse),exitCode:r.status,signal:r.signal,timedOut:false}
    }
    const af='a.test.cjs',bf='b.test.cjs'
    const ordinary={tests:10,passed:8,failed:0,cancelled:0,skipped:1,todo:1,topLevel:8,suites:4}
    const expected={oracleFiles:[af,bf],definitions:[af,bf],ordinarySummary:ordinary,roles:[{id:'a',files:[af]},{id:'b',files:[bf]}]}
    const oracle=run('oracle',expected.oracleFiles),parts=[run('a',[af]),run('b',[bf])]
    assert.deepEqual(verifyIdentityParity(expected,oracle,parts),{authority:'diagnostic-only',summary:{tests:10,passed:8,failed:0,cancelled:0,skipped:1,todo:1,topLevel:8,suites:4},files:2})
    const a=summarizeIdentity([af],parts[0].events,0,null,expected.definitions)
    assert.equal(a.perFile[0].tree.filter(r=>r.name==='twins').length,2)
    for(const file of Object.keys(fixtures).filter(f=>![af,bf].includes(f))){
      const r=run(file,[file])
      if(file==='premature.test.cjs')assert.equal(r.exitCode,0,'native file-wrapper false positive premise changed')
      else assert.notEqual(r.exitCode,0)
      assert.throws(()=>summarizeIdentity([file],r.events,r.exitCode,r.signal,[file]))
      // Counterfeit zero exit does not repair missing/failed native lifecycle.
      assert.throws(()=>summarizeIdentity([file],r.events,0,null,[file]))
    }
    const reject=f=>{const q=structuredClone(parts);f(q);assert.throws(()=>verifyIdentityParity(expected,oracle,q))}
    const id=parts[0].events.find(e=>e.entry&&e.kind==='enqueue'&&e.name==='same').id
    reject(q=>q[0].events.forEach(e=>{if(e.entry&&e.id===id)e.name='different'}))
    reject(q=>q[0].events.forEach(e=>{if(e.entry&&e.id===1)e.name='changed ancestor'}))
    const dynamic=parts[0].events.find(e=>e.entry&&e.kind==='enqueue'&&e.name==='dynamic 0')
    const twin=parts[0].events.find(e=>e.entry&&e.kind==='enqueue'&&e.name==='twins'&&e.id!==dynamic.parent)
    reject(q=>q[0].events.forEach(e=>{if(e.entry&&e.id===dynamic.id)e.parent=twin.id}))
    reject(q=>q[0].events.forEach(e=>{if(e.entry&&e.id===id)e.definition=bf}))
    reject(q=>q[0].events.forEach(e=>{if(e.entry&&e.id===id)e.definition='reporter-only-control.js'}))
    reject(q=>{const i=q[0].events.findIndex(e=>e.entry&&e.kind==='pass');q[0].events.splice(i,0,structuredClone(q[0].events[i]))})
    reject(q=>q[0].events=q[0].events.filter(e=>!(e.entry&&e.id===id)))
    reject(q=>q[0].events=q[0].events.filter(e=>!(e.entry&&e.id===id&&e.kind==='complete')))
    reject(q=>q[0].events=q[0].events.filter(e=>!(e.kind==='summary'&&e.file)))
    reject(q=>q[0].events=q[0].events.filter(e=>!(e.kind==='complete'&&e.entry===null)))
    reject(q=>q[0].events=[])
    reject(q=>q[0].events.forEach(e=>{if(e.entry)e.entry=bf}))
    reject(q=>q[0].events.forEach(e=>{if(e.skip==='why')e.skip='other reason'}))
    reject(q=>q[0].events.forEach(e=>{if(e.todo==='later'){e.passed=true;e.failure=null;if(e.kind==='fail')e.kind='pass'}}))
    reject(q=>q[0].exitCode=1)
    reject(q=>q[0].timedOut=true)
    reject(q=>q.pop())
    reject(q=>q.reverse())
    assert.throws(()=>verifyIdentityParity({...expected,roles:[expected.roles[0],{id:'b',files:[af]}]},oracle,parts))
    assert.throws(()=>verifyIdentityParity({...expected,roles:[...expected.roles,{id:'control',files:['reporter.test.js']}]},oracle,parts))

    const terminal=e=>e.kind==='pass'||e.kind==='fail'
    reject(q=>{
      const a=q[0].events,from=a.findIndex(e=>e.entry&&e.id===id&&e.kind==='complete')
      const [row]=a.splice(from,1),after=a.findIndex(e=>e.entry&&e.id===id&&terminal(e))
      a.splice(after+1,0,row)
    })
    reject(q=>{
      const a=q[0].events,from=a.findIndex(e=>e.entry&&e.id===dynamic.parent&&e.kind==='start')
      const [row]=a.splice(from,1),after=a.findIndex(e=>e.entry&&e.id===dynamic.id&&terminal(e))
      a.splice(after+1,0,row)
    })
    reject(q=>{
      const a=q[0].events,rows=a.filter(e=>e.entry&&e.id===dynamic.parent&&(e.kind==='complete'||terminal(e)))
      q[0].events=a.filter(e=>!rows.includes(e))
      const i=q[0].events.findIndex(e=>e.entry&&e.id===dynamic.id&&terminal(e))
      q[0].events.splice(i,0,...rows)
    })
    reject(q=>q[0].events.forEach(e=>{if(e.ordinal!==undefined)e.ordinal=999}))
    reject(q=>q[0].events.forEach(e=>{if(e.entry&&e.parent===null&&terminal(e))e.ordinal+=10}))
    reject(q=>q[0].events.forEach(e=>{if(e.entry===null&&e.kind==='complete')e.ordinal=25}))
    for(const type of ['cancelledByParent','testAborted','testTimeoutFailure','unreviewed'])
      reject(q=>q[0].events.forEach(e=>{if(e.todo==='later'&&e.failure)e.failure.type=type}))
    const omit=a=>{
      const q=structuredClone(a),n=q.events.find(e=>e.entry&&e.name==='dynamic 0')
      q.events=q.events.filter(e=>!(e.entry===n.entry&&e.id===n.id))
      for(const e of q.events)if(e.kind==='summary'&&(e.file===n.entry||e.file===null)){e.counts.tests--;e.counts.passed--}
      return q
    }
    const omittedOracle=omit(oracle),omittedParts=[omit(parts[0]),parts[1]]
    assert.throws(()=>verifyIdentityParity(expected,omittedOracle,omittedParts))
    // External trust limitation: if both raw reports AND the independently
    // provided native summary are forged, structural parity is still possible.
    assert.equal(verifyIdentityParity({...expected,ordinarySummary:{...ordinary,tests:9,passed:7}},omittedOracle,omittedParts).files,2)
    const cf='concurrent.test.cjs',of='other.test.cjs'
    writeFileSync(join(cwd,cf),"const {test,describe}=require('node:test');const delay=n=>new Promise(r=>setTimeout(r,n));describe('siblings',{concurrency:true},()=>{test('slow',async()=>await delay(30));test('fast',async()=>await delay(1));});test('parent',{concurrency:true},async t=>{await Promise.all([t.test('slow nested',async()=>await delay(25)),t.test('quick nested',async()=>await delay(2))]);});")
    writeFileSync(join(cwd,of),"const {test}=require('node:test');test('other root',()=>{});")
    const concurrent={oracleFiles:[cf,of],definitions:[cf,of],ordinarySummary:{tests:6,passed:6,failed:0,cancelled:0,skipped:0,todo:0,topLevel:3,suites:1},roles:[{id:'c',files:[cf]},{id:'d',files:[of]}]}
    assert.equal(verifyIdentityParity(concurrent,run('oracle',[cf,of]),[run('c',[cf]),run('d',[of])]).files,2)
    const xf='expect-failure.test.cjs'
    writeFileSync(join(cwd,xf),"const {test}=require('node:test');test('expected fail',{expectFailure:true},()=>{throw Error('intended')});")
    const unsupported=run('unsupported',[xf],/unsupported native execution directive/)
    assert.notEqual(unsupported.exitCode,0)
    assert.throws(()=>summarizeIdentity([xf],unsupported.events,0,null,[xf]))
    const raw={type:'test:pass',data:{entryFile:'a.js',file:'a.js',line:1,column:1,name:'name',nesting:0,parentId:0,testId:1,tags:[],testNumber:1,details:{type:'test',duration_ms:1}}}
    assert.equal(projectNative(raw,cwd).passed,true)
    assert.throws(()=>projectNative({...raw,data:{...raw.data,expectFailure:true}},cwd))
    assert.throws(()=>projectNative({...raw,data:{...raw.data,unknownDirective:true}},cwd))
    assert.throws(()=>projectNative({...raw,data:{...raw.data,details:{...raw.data.details,unreviewed:true}}},cwd))
    assert.throws(()=>projectNative({...raw,data:{...raw.data,details:{...raw.data.details,attempt:1}}},cwd))
  }finally{rmSync(cwd,{recursive:true,force:true})}
})
