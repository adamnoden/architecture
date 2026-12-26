import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {bindWetDedicatedBayProvenance,verifyWetDedicatedBayProvenance,verifyOptionalHistoricalReceiverCheckpoint} from './wet-dedicated-bay-provenance.mjs'

const root=new URL('../../../',import.meta.url)
const sourcePath='project/had/studies/wet-terminal-result.json'
const reentryPath='project/str/studies/court-east-haunch-reentry-replay.json'

test('binds the merged wet-terminal receipt and every exact source identity, without inherited acceptance',()=>{
 const r=bindWetDedicatedBayProvenance()
 assert.equal(r.upstream.actualMain,'f3119c03c23e12c000ce24281ccf506b1690e64c')
 assert.equal(r.upstream.sourceReceipt.blob,'eddf2d3e5fc43bc7b656e3bb632000341e245188')
 assert.deepEqual(r.upstream.groupCounts,{methods:16,direct:13,fitted:43,predecessor:14,occupied:50})
 assert.equal(r.upstream.verifiedRecordCount,136)
 assert.equal(r.upstream.verifiedUniquePathCount,118)
 assert.deepEqual(r.upstream.reentryReceipt,{path:reentryPath,blob:'08d7b0aa199646bff5423af08355bb5408ea5d9b'})
 assert.equal(r.upstream.reentry.sourceCount,24)
 assert.equal(r.upstream.reentry.checksCount,74)
 assert.equal(r.upstream.reentry.rowSourceReferences,107)
 assert.equal(r.upstream.reentry.rowUniqueSourcePaths,10)
 assert.equal(r.upstream.reentry.combinedUniqueConstituentPathCount,136)
 assert.equal(r.upstream.reentry.status.completeActualFiniteServiceInventoryBound,false)
 assert.equal(r.upstream.reentry.status.actualSupportAndFixingsBound,false)
 const byId=Object.fromEntries(r.geometry.reentryChecks.map(c=>[c.id,c]))
 assert.deepEqual(byId['E-track-post-12250-6350'].axesXYZMm,[[12225,12275],[6325,6375],null])
 assert.deepEqual(byId['E-track-rail-6525'].axesXYZMm,[[7950,14950],[6500,6550],null])
 assert.deepEqual(byId['E-fixed-service-platform-1'].axesXYZMm,[[12000,16200],[6000,10800],null])
 assert.deepEqual(byId['RWT-east-wet-lane-bypass'].axesXYZMm,[null,[6125,7225],null])
 assert.deepEqual(r.geometry.foulStack,[12000,5475,450,300])
 assert.deepEqual(r.geometry.galleryPlan,[12460,700,380,5080])
 assert.deepEqual(r.geometry.receiver.receiverBounds,[12500,6100,2000,1600])
 assert.deepEqual(r.geometry.receiver.blockedOutletSpill.requiredContinuation,[14500,6100,1500,1600])
 assert.deepEqual(r.geometry.cartridgePlan,[12225,6568.5,550,663])
 assert.deepEqual(r.geometry.wallSupportBeamPlan,[11217.5,332.5,900,11335])
 assert.deepEqual(r.geometry.wallSupportNodePlans,[[11217.5,5700,900,600],[11217.5,7500,900,600]])
 assert.equal(r.geometry.receiver.directedSpillBoundary.additionalWaveSplashMovementToleranceMm,null)
 assert.equal(r.geometry.receiver.retainedStructuralPenetrations.footingBounds,null)
 assert.deepEqual(r.geometry.house,[0,0,12000,12000])
 assert.deepEqual(r.geometry.pavilionBody,[14500,0,3450,2100])
 assert.deepEqual(r.geometry.pavilionWorking,[14500,-1800,3450,1800])
 assert.deepEqual(r.geometry.walkwayBands,[[5250,-6250,1500,5500],[5250,-6250,14275,1500],[18025,-6250,1500,7550]])
 assert.equal(r.geometry.walkwayPosts.length,20)
 assert.ok(r.geometry.walkwayPosts.some(b=>b.every((v,i)=>v===[13437.5,-4887.5,125,125][i])))
 assert.deepEqual(r.geometry.houseEntry.rawY,[3900,5300])
 assert.deepEqual(r.geometry.existingHouseColdAxes,[[10080,-90,450],[10285,-90,570]])
 assert.deepEqual(r.geometry.predecessorFirstRest,[12350,-4722,600,5100])
 assert.equal(r.geometry.cargoOperations.store.actualTransferPermission,false)
 assert.equal(r.geometry.walkway.utilityCarrier,false)
 assert.equal(r.geometry.walkway.sharedStructure,false)
 assert.equal(r.geometry.walkway.actualFoundation,null)
 assert.equal(r.utilitySweeps.length,4)
 assert.deepEqual(r.utilitySweeps[0].box,[10915,735,550,620,610,1085])
 assert.ok(Object.values(r.priorFlags).every(v=>v===false))
 assert.equal(verifyWetDedicatedBayProvenance(r.upstream),true)
})

test('historical rejected receiver is exact provenance only, not a required checkout input',()=>{
 const a=bindWetDedicatedBayProvenance().upstream.historicalReceiverCheckpoint
 assert.equal(a.commit,'44243e30217b10e618b4e2a164f9ff55d3f38742')
 assert.equal(a.tree,'67e98b121cf356940965a54ee57404e2fb3a5950')
 assert.equal(a.paths['project/had/studies/wet-receiver-result.json'],'9f13e43776bb7134f3f99142294a45c0b85ede1a')
 assert.equal(Object.keys(a.paths).length,10)
 assert.equal(a.computationalInput,false)
 // If the object exists in this local checkout, it is verified byte-for-byte.
 // Shallow independent CI need not recover it to use current merged sources.
 assert.equal(typeof verifyOptionalHistoricalReceiverCheckpoint(),'boolean')
 const scratch=mkdtempSync(join(tmpdir(),'wet-bay-no-history-'))
 try{assert.equal(verifyOptionalHistoricalReceiverCheckpoint(scratch),false)}finally{rmSync(scratch,{recursive:true,force:true})}
 const copy=bindWetDedicatedBayProvenance().upstream
 copy.historicalReceiverCheckpoint.paths['project/had/studies/wet-receiver-result.json']='0'.repeat(40)
 assert.throws(()=>verifyWetDedicatedBayProvenance(copy),/Stale or altered/)
})

test('altered or incomplete readback never changes the internal pin',()=>{
 const r=bindWetDedicatedBayProvenance(),copy=structuredClone(r.upstream)
 copy.groups.occupied.pop()
 assert.throws(()=>verifyWetDedicatedBayProvenance(copy),/Stale or altered/)
 r.upstream.sourceReceipt.blob='0'.repeat(40)
 assert.throws(()=>verifyWetDedicatedBayProvenance(r.upstream),/Stale or altered/)
 const reentryChanged=bindWetDedicatedBayProvenance().upstream
 reentryChanged.reentry.checks[0].sourceBlobs[Object.keys(reentryChanged.reentry.checks[0].sourceBlobs)[0]]='0'.repeat(40)
 assert.throws(()=>verifyWetDedicatedBayProvenance(reentryChanged),/Stale or altered/)
 assert.equal(bindWetDedicatedBayProvenance().upstream.sourceReceipt.blob,'eddf2d3e5fc43bc7b656e3bb632000341e245188')
})

test('a stale separate STR reentry receipt or its independent constituent fails closed',()=>{
 const scratch=mkdtempSync(join(tmpdir(),'wet-receiver-reentry-pin-'))
 try{
  const {upstream}=bindWetDedicatedBayProvenance()
  const paths=new Set([sourcePath,reentryPath,...Object.values(upstream.groups).flat().map(r=>r.path),...upstream.reentry.sources.map(r=>r.path)])
  const put=(path,bytes)=>{const target=join(scratch,path);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,bytes)}
  for(const path of paths)put(path,readFileSync(new URL(path,root)))
  assert.equal(verifyWetDedicatedBayProvenance(upstream,scratch),true)
  const exact=readFileSync(new URL(reentryPath,root))
  put(reentryPath,Buffer.concat([exact,Buffer.from(' ')]))
  assert.throws(()=>bindWetDedicatedBayProvenance(scratch),/STR reentry receipt changed/)
  put(reentryPath,exact)
  const prior=new Set(Object.values(upstream.groups).flat().map(r=>r.path))
  const own=upstream.reentry.sources.find(r=>!prior.has(r.path)).path
  put(own,Buffer.concat([readFileSync(new URL(own,root)),Buffer.from(' ')]))
  assert.throws(()=>bindWetDedicatedBayProvenance(scratch),/STR reentry source drift/)
 }finally{rmSync(scratch,{recursive:true,force:true})}
})

test('changed source bytes fail at the receipt or constituent even in a separate workdir',()=>{
 const scratch=mkdtempSync(join(tmpdir(),'wet-receiver-pin-'))
 try{
  const receipt=join(scratch,sourcePath)
  mkdirSync(dirname(receipt),{recursive:true})
  const exact=readFileSync(new URL(sourcePath,root))
  writeFileSync(receipt,Buffer.concat([exact,Buffer.from(' ')]))
  assert.throws(()=>bindWetDedicatedBayProvenance(scratch),/Merged wet-terminal receipt changed/)
  writeFileSync(receipt,exact)
  const first=Object.keys(JSON.parse(exact.toString()).methods)[0]
  const constituent=join(scratch,'project/had/studies',first)
  writeFileSync(constituent,'Changed constituent rather than a native recompile')
  assert.throws(()=>bindWetDedicatedBayProvenance(scratch),/Source drift requires native recompilation/)
 }finally{rmSync(scratch,{recursive:true,force:true})}
})
