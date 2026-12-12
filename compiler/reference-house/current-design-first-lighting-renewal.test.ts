import assert from'node:assert/strict'
import{readFileSync}from'node:fs'
import test from'node:test'
import{prepareCurrentDesignCompile}from'./current-design/compile.js'
import{resolveCurrentDesign}from'./current-design/resolve.js'
import{compileFirstLightingLiningCase}from'./current-design/assemblies/first-lighting-lining-case.js'
import{admitFirstLightingLiningChoice}from'./current-design/assemblies/first-lighting-lining-choice.js'
const d=JSON.parse(readFileSync('project/ccr/studies/working-house-comparison.json','utf8')),choice=admitFirstLightingLiningChoice(JSON.parse(readFileSync('project/ias/studies/first-lighting-renewal-proposal-inputs.json','utf8')))
assert.ok(choice?.schema==='ias-study-lighting-feed/1')
const compiler=prepareCurrentDesignCompile(d.design),kit=await compiler.studyRoomKit({schema:'ias-study-room-kit-case/1',units:'mm',...d.stages.studyRoomKit},d.stages.distributedFloor),lighting={schema:'ias-study-lighting-case/1',units:'mm',...d.stages.studyLighting}
const run=(c:typeof choice=choice)=>{const r=compileFirstLightingLiningCase(resolveCurrentDesign(d.design),{schema:'ias-first-lighting-lining-case/1',units:'mm',choice:c},lighting,kit);assert.ok('feedProposal'in r&&r.feedProposal);return r.feedProposal}
test('ordinary upper-only D20 derives actual joined route, closed scene, curvature and increased order',()=>{
 const r=run(),s=r.selectedInstalled
 assert.equal(s.offsetMm,20);assert.equal(s.upperBowBottomZMm,s.stationTopZMm+10)
 assert.ok(s.minimumClosedReserveMm>=5);assert.ok(s.minimumSocketReserveMm>=5);assert.ok(s.wallReserveMm>=0)
 assert.ok(s.minimumCentreRadiusMm>=s.requiredCentreRadiusMm);assert.ok(Math.abs(s.closureMm!)<1e-7)
 assert.deepEqual(s.entryMm,s.unchangedEntryMm);assert.equal(r.controls.generalTopFaceLeftInstalled,true)
 assert.deepEqual(r.controls.distributedAdmissibleOffsetsMm,[])
 assert.ok(r.controls.originalD0.minimumWallReserveMm<0)
 assert.ok(Math.abs(r.quantities.installedLengthDeltaMm-20)<.01)
 assert.ok(Math.abs(r.quantities.proposedOrderMm-r.quantities.baselineOrderMm-20)<.01)
 assert.equal(r.phaseComposition.wholeReplacementGeometryQualified,false)
 assert.deepEqual(JSON.parse(JSON.stringify(r)),r)
})
test('same owning case replays alternate D30, sleeve-failing D0 and a return below the closed station',()=>{
 const current=run(),alternate=run({...choice,installedOffsetMm:30}),failed=run({...choice,installedOffsetMm:0}),low=run({...choice,upperBowAdditionalOffsetMm:-1200})
 assert.equal(current.necessaryLocalGeometry,true);assert.equal(alternate.necessaryLocalGeometry,true)
 assert.equal(failed.selectedInstalled.necessaryGeometry,false);assert.ok(failed.selectedInstalled.wallReserveMm<0)
 assert.ok(low.selectedInstalled.minimumClosedReserveMm<5)
 assert.deepEqual(current.selectedInstalled.entryMm,alternate.selectedInstalled.entryMm)
 assert.notEqual(current.designDigest,alternate.designDigest)
 assert.deepEqual(JSON.parse(JSON.stringify(failed)),failed)
})
test('finite protected-tip diameter and length are both source-bound; tiny cap and malformed fields reject',()=>{
 assert.equal(run({...choice,protectedTipDiameterMm:15}).finiteTipTransit.necessaryGeometry,false)
 assert.equal(run({...choice,protectedTipLengthMm:120}).finiteTipTransit.necessaryGeometry,false)
 assert.throws(()=>run({...choice,protectedTipDiameterMm:1}),/TIP_TOO_SMALL/)
 assert.throws(()=>admitFirstLightingLiningChoice({...choice,protectedTipLengthMm:0}),/FEED_PROPOSAL_DOMAIN/)
 assert.throws(()=>admitFirstLightingLiningChoice({...choice,suppliedCap:true}),/FEED_PROPOSAL_DOMAIN/)
})
