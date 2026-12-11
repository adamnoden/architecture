import assert from 'node:assert/strict'
import{readFileSync}from'node:fs'
import test from'node:test'
import{prepareCurrentDesignCompile}from'./current-design/compile.js'
import{resolveCurrentDesign}from'./current-design/resolve.js'
import{compileFirstLightingLiningCase}from'./current-design/assemblies/first-lighting-lining-case.js'
import{admitFirstLightingLiningChoice}from'./current-design/assemblies/first-lighting-lining-choice.js'
const document=JSON.parse(readFileSync('project/ccr/studies/working-house-comparison.json','utf8'))
const choice=admitFirstLightingLiningChoice(JSON.parse(readFileSync('project/ias/studies/first-lighting-renewal-proposal-inputs.json','utf8')))
assert.ok(choice?.schema==='ias-study-lining-bellmouth/5')
const compiler=prepareCurrentDesignCompile(document.design),kit=await compiler.studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...document.stages.studyRoomKit},document.stages.distributedFloor)
const lighting={schema:'ias-study-lighting-case/1',units:'mm',...document.stages.studyLighting}
const run=(c:typeof choice=choice)=>compileFirstLightingLiningCase(resolveCurrentDesign(document.design),{schema:'ias-first-lighting-lining-case/1',units:'mm',choice:c},lighting,kit)
test('v5 finite north-port tip translation cannot promote failed actual installed-face release',()=>{
 const r=run(),op=r.comparison?.renewalOperation;assert.ok(op)
 assert.equal(op.finiteTipTransit.necessaryGeometry,true)
 assert.equal(op.finiteTipTransit.lengthMm,20)
 assert.equal(op.faceRelease.baseline.necessaryGeometry,false)
 assert.equal(op.faceRelease.proposal.wholeFaceSweep.ownFormedCable.necessaryGeometry,false)
 assert.equal(op.faceRelease.proposal.wholeFaceSweep.installedSocket.necessaryGeometry,false)
 assert.equal(r.necessaryLocalInterfaceGeometry,false)
 assert.equal(r.necessaryRenewalGeometry,false)
 assert.equal(r.composition.tipExitToLowHostContinuousGeometryQualified,false)
 assert.equal(r.originalStraightControl.failedPhases,11)
})
test('current plausible and oversized finite-tip replays derive diameter and axial-length failure separately',()=>{
 const a=run(),b=run({...choice,protectedTipDiameterMm:11}),c=run({...choice,protectedTipDiameterMm:15}),long=run({...choice,protectedTipLengthMm:80})
 const transit=(r:typeof a)=>{const op=r.comparison?.renewalOperation;assert.ok(op);return op.finiteTipTransit}
 assert.equal(transit(a).necessaryGeometry,true);assert.equal(transit(b).necessaryGeometry,true);assert.equal(transit(c).necessaryGeometry,false)
 assert.equal(transit(long).necessaryGeometry,false);assert.ok(transit(long).exitReserveMm<0)
 assert.notEqual(a.comparison!.designDigest,b.comparison!.designDigest)
 assert.deepEqual(a.unchanged,c.unchanged);assert.deepEqual(c.unchanged,long.unchanged)
 assert.equal(a.necessaryRenewalGeometry,false);assert.equal(b.necessaryRenewalGeometry,false)
})
test('v5 choice is versioned and strict; unqualified product and stale face identity cannot inherit geometry',()=>{
 assert.throws(()=>admitFirstLightingLiningChoice({...choice,protectedTipLengthMm:0}),/PROFILE_DOMAIN/)
 assert.throws(()=>admitFirstLightingLiningChoice({...choice,protectedTipDiameterMm:NaN}),/PROFILE_DOMAIN/)
 assert.throws(()=>admitFirstLightingLiningChoice({...choice,suppliedCap:true}),/PROFILE_DOMAIN/)
 assert.throws(()=>run({...choice,liningFaceId:'missing-face'}),/FACE_SOURCE/)
})
