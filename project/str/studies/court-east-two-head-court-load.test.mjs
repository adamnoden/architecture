import test from 'node:test'
import assert from 'node:assert/strict'
import {compareCourtLoads,steppedLinkGravity} from './court-east-two-head-court-load.mjs'
import {readCourtReceiverSource,courtReceiverChoice} from './court-east-two-head-court.mjs'
import {rectangularTube} from './court-east-two-head-frame.mjs'
const source=readCourtReceiverSource(),choice=courtReceiverChoice(source),result=compareCourtLoads({courtSource:source,choice})
const [narrow,wide]=result.variants
const near=(a,b,t=1e-6)=>assert(Math.abs(a-b)<t,a+' differs from '+b)
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const sum=a=>a.reduce((s,x)=>s+x,0)

test('actual rerouted two-row geometry, stepped source actions and extrapolated adapter carry the same wrench',()=>{
 assert.deepEqual(wide.adapter.sourceZ,[6680,6840]);assert.deepEqual(wide.adapter.receiverZ,[6570,6710])
 near(wide.adapter.A[0][1],-13/14);near(wide.adapter.A[1][1],27/14)
 assert.deepEqual(narrow.links[0].points,[[4414.3,8082.5,6680],[4415,7720,6680],[4415,7550,6570],[4415,7510,6570]])
 for(const v of [narrow,wide])for(const t of v.calculations)for(const r of t.cases){
  near(sum(r.sourceGuideForcesKn),sum(r.physicalReceiverRowForcesKn))
  near(dot(r.sourceGuideForcesKn,v.adapter.sourceZ),dot(r.physicalReceiverRowForcesKn,v.adapter.receiverZ))
  near(r.virtualWorkResidualKnmm,0)
  r.recoveredSourceRowsMm.forEach((x,i)=>near(x,r.mast.actualMastGuideRowsMm[i]))
  assert(r.frameResponse.forceMomentResidual.every(x=>Math.abs(x)<1e-6))
  assert(!r.actualForceRatedAdapterAccepted&&!r.actualSignedHeadCapacityAccepted)
 }
})

test('actual two-bay alternating diagonal frame avoids a duplicate crossing brace; flex and gravity from its finite member spans',()=>{
 const t=narrow.calculations[0]
 const braces=t.frameMembers.filter(m=>m.id.startsWith('diag'))
 assert.equal(t.frameMembers.length,9)
 assert.deepEqual(braces.map(m=>[m.a,m.b]),[['S0','N1'],['N1','S2']])
 near(t.frameMassKg,521.9865981686285)
 near(t.allBareWeightKn,5.1742340729315925)
 assert(t.sourceFreeRowsMm.some(x=>Math.abs(x)>0))
 near(t.gravityTransfer.forceResidualKn,0);near(t.gravityTransfer.momentResidualKnm,0)
 assert(t.gravityTransfer.eccentricMomentXKnm<0)
})

test('coupled narrow stepped link fails movement even with ideal foot; wider stock only conditional and 50 kN/mm suction fails',()=>{
 near(narrow.links[0].optimisticComplianceMmPerKn,.05368971201293816)
 near(narrow.links[1].optimisticComplianceMmPerKn,.09390093016316586)
 near(narrow.calculations[0].cases[0].mast.wholeMastBowPlusTwistMm,3.5178731503576524)
 near(narrow.calculations[0].cases[1].mast.wholeMastBowPlusTwistMm,3.4715483038943242)
 assert(narrow.calculations.every(t=>t.cases.every(r=>!r.necessaryComparativeScreenPass)))
 near(wide.links[0].optimisticComplianceMmPerKn,.02249485593862336)
 near(wide.links[1].optimisticComplianceMmPerKn,.03925002458710081)
 const w100=wide.calculations.find(t=>t.effectivePostFootStiffnessTrialKnPerMm===100)
 assert(w100.cases.every(r=>r.necessaryComparativeScreenPass))
 near(w100.cases[0].mast.wholeMastBowPlusTwistMm,2.5789209744991917)
 near(w100.cases[1].mast.wholeMastBowPlusTwistMm,2.64230551474217)
 const w50=wide.calculations.find(t=>t.effectivePostFootStiffnessTrialKnPerMm===50)
 near(w50.cases[1].mast.wholeMastBowPlusTwistMm,3.0072565402093483)
 assert(!w50.cases[1].necessaryComparativeScreenPass)
 assert(w100.cases.every(r=>r.maxEulerComparisonRatio<1&&r.maxGrossComparisonRatio<1))
})

test('signed uplift and local lowered-cap moment obligations are distinct from pure point head equilibrium',()=>{
 const [p,s]=wide.calculations[1].cases
 near(p.mast.heads.requiredTensionKn[1],5.348720008941105)
 near(s.mast.heads.requiredTensionKn[0],5.496400947871058)
 near(p.headDuties[1].footPureUpliftKn,4.699582423263641)
 near(s.headDuties[0].footPureUpliftKn,4.842307962515729)
 assert.deepEqual(s.headDuties[0].leverMm,[-185,-50,395])
 near(s.headDuties[0].prying[0].anchorTensionKn,8.117986878335193)
 near(s.headDuties[0].prying[1].anchorTensionKn,27.60115538633966)
 assert(Math.abs(s.headDuties[0].momentKnm[1])>.8)
 assert(s.mast.heads.actualHeadResistance===null&&s.headDuties[0].actualPedestalStiffness===null)
 near(s.spatialAudit.residualMomentKnm[0],0)
 assert(Math.abs(s.spatialAudit.residualMomentKnm[2])>0.002)
 assert(!s.spatialAudit.outOfPlaneClosureAccepted&&s.spatialAudit.localCapCouplesNotAdmitted)
})

test('wider stock does not cure roof corner, water staging or worker access',()=>{
 near(narrow.retainedGeometryFailures.roofSteppedMm[1],-8.062401050055087)
 near(narrow.retainedGeometryFailures.roofCornerMm[1],-101.27841121107485)
 near(wide.retainedGeometryFailures.roofSteppedMm[1],-17.388554213154748)
 near(wide.retainedGeometryFailures.roofCornerMm[1],-102.7228556555192)
 near(wide.retainedGeometryFailures.coverStageMm,-202)
 assert.equal(wide.retainedGeometryFailures.windowProjections,4)
 assert(!wide.retainedGeometryFailures.actualFittedRenewalAccepted)
 for(const v of result.variants)assert.deepEqual([v.actualGeometryAccepted,v.actualStructuralAcceptance,v.actualRenewalAcceptance,v.physicalAcceptance],[false,false,false,false])
 assert.deepEqual([result.actualReceiverResistance,result.actualFoundationResistance,result.actualSignedHouseCombinationAccepted],[null,null,false])
})

test('formed link gravity is real mass and separate fixed-root selfweight cross-work',()=>{
 const E=result.benchmark.steelEMpa,tube=rectangularTube(40,40,4)
 const straight=steppedLinkGravity([[0,0,0],[0,1000,0]],tube,E)
 near(straight.weightKn,576*1000*7850e-9*9.81/1000)
 near(straight.tipYDisplacementMm,0)
 assert(narrow.links.every(l=>l.gravity.tipYDisplacementMm>0))
})

test('source-fed step edit recalculates affected coupled results and withdraws stale evidence, retains actual signed root identity',()=>{
 const m=compareCourtLoads({courtSource:source,choice:{...choice,upperTurnYmm:choice.upperTurnYmm+1},previous:result.receipts})
 assert.deepEqual(m.previousEvidence,[{stage:'retained-signed-root-actions',state:'retained'},
  {stage:'court-coupled-40×40×4',state:'withdrawn'},{stage:'court-coupled-80×40×6',state:'withdrawn'}])
 near(m.variants[0].links[0].optimisticComplianceMmPerKn,narrow.links[0].optimisticComplianceMmPerKn)
 assert.notEqual(m.variants[0].links[1].optimisticComplianceMmPerKn,narrow.links[1].optimisticComplianceMmPerKn)
 assert.notDeepEqual(m.variants[0].calculations[0].cases[0].sourceGuideForcesKn,narrow.calculations[0].cases[0].sourceGuideForcesKn)
 assert.deepEqual(m.receipts[0],result.receipts[0])
})

test('unverified steel comparison or invalid post-foot stiffness refuses calculation',()=>{
 const stale={...source,pin:{...source.pin,sourceEvidence:{...source.pin.sourceEvidence,steel:'not-current'}}}
 assert.throws(()=>compareCourtLoads({courtSource:stale}),/Stale steel comparison/)
 assert.throws(()=>compareCourtLoads({courtSource:source,choice,stiffnessTrials:[0]}),/Invalid foot stiffness/)
})

test('rebinding source identity cannot admit modified raw geometry while retaining old dependency digests',()=>{
 const stale=structuredClone(source);stale.had.court=Array.isArray(stale.had.court)?stale.had.court.map((v,i)=>i===0?v+1:v):{...stale.had.court,x0:0}
 assert.throws(()=>compareCourtLoads({courtSource:stale,choice:courtReceiverChoice(stale)}),/Unreviewed courtyard baseline source override/)
})
