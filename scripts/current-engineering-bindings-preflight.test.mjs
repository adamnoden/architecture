import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { acceptedPaths, historical, gitBlob, bindingDelta, inspectDocuments, assertTrackedFlags } from './current-engineering-bindings-preflight.mjs'

const old = {
  authoredDefaults:{'default.json':'a'.repeat(40)},
  disciplines:{'one':'b'.repeat(64)},
  implementations:{'old.ts':'c'.repeat(40),'keep.ts':'d'.repeat(40)},
}
const now = {
  authoredDefaults:{'default.json':'e'.repeat(40)},
  disciplines:{'one':'b'.repeat(64),'two':'f'.repeat(64)},
  implementations:{'keep.ts':'d'.repeat(40),'new.ts':'1'.repeat(40)},
}
const schema='current-engineering-document/1'
const rows = (path, doc) => {
  const bytes=Buffer.from(JSON.stringify(doc,null,2)+'\n')
  return {path,bytes,blob:gitBlob(bytes)}
}
const [historicPath] = Object.keys(historical)
const historicBytes = readFileSync(new URL('../'+historicPath,import.meta.url))
const historicRow = {path:historicPath,bytes:historicBytes,blob:gitBlob(historicBytes)}
const docs=()=>acceptedPaths.map(path=>rows(path,{schema,design:{id:'same'},bindings:old,stages:{one:{}}})).concat(historicRow)
function adapter(bindings=old) {
  const counts={admission:0,fresh:0}
  return {counts,readIdentity(d){
    counts.admission++
    if(d.design?.source?.id==='RH-LAYOUT-REVISION-02')throw Error('Stale engineering source or implementation binding; explicitly read and review a refreshed document')
    if(d.schema!==schema||!d.stages?.one)throw Error('Unsupported document')
    if(bindingDelta(d.bindings,bindings).length)throw Error('Stale binding')
    return {digest:'fixture-only'}
  },readFreshBindings(){counts.fresh++;return bindings}}
}
test('exact inventory, historical fixture pin, canonical admission of all current documents',()=>{
  assert.equal(historicRow.blob,historical[historicPath])
  const a=adapter(),result=inspectDocuments(docs(),a)
  assert.equal(result.passed,true)
  assert.equal(result.documents.length,8)
  assert.equal(result.inventory.length,9)
  assert.deepEqual(a.counts,{admission:9,fresh:0})
})
test('every stale document refused, complete deterministic changed/added/removed maps',()=>{
  const a=adapter(now),result=inspectDocuments(docs(),a)
  assert.equal(result.passed,false)
  assert.deepEqual(a.counts,{admission:9,fresh:1})
  const expected=[
    {group:'authoredDefaults',key:'default.json',kind:'changed',before:'a'.repeat(40),after:'e'.repeat(40)},
    {group:'disciplines',key:'two',kind:'added',before:null,after:'f'.repeat(64)},
    {group:'implementations',key:'new.ts',kind:'added',before:null,after:'1'.repeat(40)},
    {group:'implementations',key:'old.ts',kind:'removed',before:'c'.repeat(40),after:null},
  ]
  for(const d of result.documents) {assert.equal(d.admitted,false);assert.deepEqual(d.changes,expected)}
})
test('inventory rejects missing, duplicate, unknown, nested, future schema and changed historical fixture',()=>{
  const base=docs()
  const cases=[
    base.slice(1),
    [...base,base[0]],
    [...base,rows('unknown.json',{schema})],
    [...base,rows('nested.json',{receipt:{schema}})],
    [...base,rows('future.json',{schema:'current-engineering-document/2'})],
    [...base.slice(0,-1),rows(historicPath,{schema})],
    [...base.slice(1),rows(base[0].path,{schema:'other'})],
  ]
  for(const entries of cases)assert.equal(inspectDocuments(entries,adapter()).passed,false)
})
test('malformed JSON, wrong blob, duplicate current keys, invalid binding map and stages refuse',()=>{
  const base=docs(),path=base[0].path
  const bad=bytes=>({path,bytes,blob:gitBlob(bytes)})
  const original=base[0].bytes.toString('utf8')
  const cases=[
    bad(Buffer.from('{invalid')),
    {...base[0],blob:'0'.repeat(40)},
    bad(Buffer.from(original.replace('"schema":','"schema":"other","schema":'))),
    rows(path,{schema,design:{id:'same'},bindings:{},stages:{one:{}}}),
    rows(path,{schema,design:{id:'same'},bindings:old,stages:{}}),
  ]
  for(const row of cases)assert.equal(inspectDocuments([row,...base.slice(1)],adapter()).passed,false)
  assert.throws(()=>bindingDelta({...old,unknown:{}},now),/Unknown binding groups/)
  assert.throws(()=>bindingDelta({...old,implementations:{bad:'x'}},now),/Malformed binding identity/)
})

test('hidden index state, concealed family schema, escaped key and invalid UTF-8 are refused',()=>{
  assert.doesNotThrow(()=>assertTrackedFlags('H path\\with spaces.ts\0H another.ts\0'))
  for (const flag of ['h','S','s','M','?']) assert.throws(()=>assertTrackedFlags(flag+' hidden.ts\0'),/Hidden or invalid/)
  const base=docs(), extra=raw=>{const bytes=Buffer.from(raw);return {path:'unrelated.json',blob:gitBlob(bytes),bytes}}
  for (const raw of [
    '{"schema":"current-engineering-document/1","schema":"other"}',
    '{"receipt":{"schema":"current-engineering-document/1"},"receipt":{}}',
    '{"\\u0073chema":"current-engineering-document\\u002f2"}',
  ])assert.equal(inspectDocuments([...base,extra(raw)],adapter()).passed,false)
  const bytes=Buffer.from(base[0].bytes);const index=bytes.indexOf('same');bytes[index]=0xff
  assert.equal(inspectDocuments([{...base[0],bytes,blob:gitBlob(bytes)},...base.slice(1)],adapter()).passed,false)
})
test('historical snapshot must actually retain canonical stale refusal',()=>{
  const a=adapter(), admit=a.readIdentity
  a.readIdentity=(d)=>d.design?.source?.id==='RH-LAYOUT-REVISION-02'?{digest:'wrong'}:admit(d)
  assert.equal(inspectDocuments(docs(),a).passed,false)
  a.readIdentity=(d)=>{if(d.design?.source?.id==='RH-LAYOUT-REVISION-02')throw Error('Unrelated failure');return admit(d)}
  assert.equal(inspectDocuments(docs(),a).passed,false)
})
