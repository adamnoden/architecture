import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync,rmSync,readFileSync,writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { candidate,datum,verifyCandidateBasis } from './source.js'
import { buildDrawingReceipt,verifyDrawingReceipt,writeDrawingFamily,checkDrawingFamily } from './receipt.js'
import { createNorthCorridorCandidate } from '../north-corridor/source.js'
import { sha256SemanticFingerprint } from '../../../../compiler/core/identity.js'
import { producerManifest,byteDigest } from './provenance.js'
const c=candidate(), base=buildDrawingReceipt(c)
const selected=createNorthCorridorCandidate()
test('receipt binds actual compiler digest, every primitive, room labels, snapshot and producer bytes',()=>{
 assert.equal(base.receipt.nativePlanDigest,c.compiled.source.planDigest)
 assert.equal(base.receipt.sourceSnapshotDigest,sha256SemanticFingerprint(c.snapshot))
 assert.equal(base.receipt.nativeFirstPrimitivesDigest,sha256SemanticFingerprint(c.compiled.plans.FIRST.primitives))
 assert.equal(base.receipt.nativeFirstRoomLabelsDigest,sha256SemanticFingerprint(c.snapshot.storeys.FIRST.rooms.map(r=>({id:r.id,label:r.label}))))
 assert.equal(base.receipt.producerDigest,producerManifest([...Object.keys(c.data.occupiedBinding.identities),...Object.keys(c.data.coordination.bindings),...c.data.development.extraSources]).digest)
 assert.equal(base.receipt.views.length,9)
 assert.ok(Object.keys(c.producers.sources).some(p=>p.endsWith('/candidate-plan.ts')))
 assert.ok(Object.keys(c.producers.sources).some(p=>p.endsWith('/svg.ts')))
 assert.ok(Object.keys(c.producers.sources).some(p=>p.endsWith('/water-replan.json')))
 assert.deepEqual(verifyDrawingReceipt(base.receipt,base.artifacts,c),base.receipt)
})
test('real one-millimetre partition mutation recompiles and rejects old receipt',()=>{
 const modified={...selected,storeys:{...selected.storeys,FIRST:{...selected.storeys.FIRST,partitions:selected.storeys.FIRST.partitions.map(w=>
  w.id==='FIRST/bed4-east'?{...w,from:[w.from[0]+1,w.from[1]] as const,to:[w.to[0]+1,w.to[1]] as const}:w)}}}
 const next=candidate(datum,modified)
 assert.notEqual(next.compiled.source.planDigest,c.compiled.source.planDigest)
 assert.notEqual(sha256SemanticFingerprint(next.compiled.plans.FIRST.primitives),base.receipt.nativeFirstPrimitivesDigest)
 assert.throws(()=>buildDrawingReceipt(next),/Stale or substituted independently derived drawing data|Stale or substituted native source snapshot/)
})
test('room-label-only mutation changes actual plan digest and rendered label receipt',()=>{
 const modified={...selected,storeys:{...selected.storeys,FIRST:{...selected.storeys.FIRST,rooms:selected.storeys.FIRST.rooms.map(r=>r.id==='FIRST/U-BED2'?{...r,label:'Bedroom two'}:r)}}}
 const next=candidate(datum,modified)
 assert.notEqual(next.compiled.source.planDigest,c.compiled.source.planDigest)
 assert.equal(sha256SemanticFingerprint(next.compiled.plans.FIRST.primitives),base.receipt.nativeFirstPrimitivesDigest)
 assert.notEqual(next.snapshot.storeys.FIRST.rooms.find(r=>r.id==='FIRST/U-BED2')?.label,'Bedroom 2')
 assert.throws(()=>buildDrawingReceipt(next),/Stale or substituted independently derived drawing data|Stale or substituted native source snapshot/)
})
test('substituted compiled result or producer account fails even with refreshed source digest',()=>{
 const bad=structuredClone(c)
 bad.compiled.plans.FIRST.primitives.pop()
 const {digest:_,...basis}=bad
 assert.throws(()=>verifyCandidateBasis({...basis,digest:sha256SemanticFingerprint(basis)}),/Native compiled plan mismatch/)
 const stale=structuredClone(c)
 stale.producers.digest='0'.repeat(64)
 const {digest:__,...other}=stale
 assert.throws(()=>verifyCandidateBasis({...other,digest:sha256SemanticFingerprint(other)}),/Stale or substituted complete producer manifest/)
})
test('modified SVG, scene or full saved snapshot all rejected; hash-only rebless rejected',()=>{
 for(const name of ['Ovid-datum-01.svg','Ovid-datum-01.scene.json','source-snapshot.json']){
  const modified={...base.artifacts,[name]:base.artifacts[name]+' '}
  assert.throws(()=>verifyDrawingReceipt(base.receipt,modified,c),/Stale or substituted drawing artifact/)
  const forged={...base.receipt,files:{...base.receipt.files,[name]:byteDigest(modified[name])}}
  assert.throws(()=>verifyDrawingReceipt(forged,modified,c),/Stale or substituted drawing receipt/)
 }
})
test('write, independently check and reject a changed saved drawing without rewriting',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ovid-datum-receipt-'))
 try{
  writeDrawingFamily(dir,c)
  assert.deepEqual(checkDrawingFamily(dir,c),base.receipt)
  const path=join(dir,'Ovid-datum-01.svg'), altered=readFileSync(path,'utf8').replace('Bedroom 2','Bedroom two')
  writeFileSync(path,altered)
  assert.throws(()=>checkDrawingFamily(dir,c),/Stale or substituted drawing artifact/)
  assert.equal(readFileSync(path,'utf8'),altered)
 }finally{rmSync(dir,{recursive:true,force:true})}
})

test('actual on-disk occupied operating state and MAT trunk mutation each withdraw old receipt',async()=>{
 const {cpSync,mkdirSync,symlinkSync}=await import('node:fs')
 const {dirname,resolve}=await import('node:path')
 const {spawnSync}=await import('node:child_process')
 const {fileURLToPath}=await import('node:url')
 const root=fileURLToPath(new URL('../../../../',import.meta.url))
 const tmp=mkdtempSync(join(tmpdir(),'ovid-source-mutation-'))
 try{
  const src=join(tmp,'source'),out=join(tmp,'drawing')
  const clone=spawnSync('git',['clone','--shared','--no-hardlinks',root,src],{encoding:'utf8'});assert.equal(clone.status,0,clone.stderr)
  const paths=new Set([...Object.keys(c.producers.sources),...Object.keys(c.data.coordination.bindings)])
  for(const p of paths){const dest=join(src,p);mkdirSync(dirname(dest),{recursive:true});cpSync(join(root,p),dest)}
  symlinkSync(resolve(root,'node_modules'),join(src,'node_modules'),'dir')
  writeDrawingFamily(out,c)
  const run=()=>spawnSync(process.execPath,['--import','tsx','project/had/studies/architectural-datum-comparison/render.ts','--check',out],{cwd:src,encoding:'utf8'})
  const baseline=run()
  assert.equal(baseline.status,0,baseline.stderr)
  for(const path of ['project/had/studies/water-replan.json','project/mat/studies/whole-house-service-baseline.json','.nvmrc']){
   const file=join(src,path),old=readFileSync(file,'utf8'),json=path==='.nvmrc'?null:JSON.parse(old)
   if(path.includes('water-replan'))json.model.archOpeningRegister.GROUND.find((a:any)=>a.id==='west-window-2').operation='OPENABLE'
   else if(path!=='.nvmrc')json.trunks.find((a:any)=>a.id==='upper-front-west').axisZ+=100
   writeFileSync(file,path==='.nvmrc'?old+'\n':JSON.stringify(json,null,2)+'\n')
   const bad=run()
   assert.notEqual(bad.status,0)
   assert.match(bad.stderr,/Stale native coordination input|Current discipline source binding failed|source binding|source receipt|Stale or substituted drawing receipt/i)
   writeFileSync(file,old)
  }
  assert.equal(run().status,0)
 }finally{rmSync(tmp,{recursive:true,force:true})}
})

test('supplied pavilion shift with caller-rehashed data and stale separation is refused',()=>{
 const altered=structuredClone(c)
 altered.data.pavilion.pavilion.body[0]=14600
 const {digest:_,...body}=altered
 assert.throws(()=>buildDrawingReceipt({...body,digest:sha256SemanticFingerprint(body)}),/independently derived drawing data/)
})
test('tampered .nvmrc ledger rejected with claimed identical or rehashed manifest',()=>{
 for(const rehash of [false,true]){
  const bad=structuredClone(c);bad.producers.sources['.nvmrc']='f'.repeat(64)
  if(rehash){const {digest:_,...rest}=bad.producers;bad.producers.digest=sha256SemanticFingerprint(rest)}
  const {digest:_,...basis}=bad
  assert.throws(()=>buildDrawingReceipt({...basis,digest:sha256SemanticFingerprint(basis)}),/complete producer manifest/)
 }
})
