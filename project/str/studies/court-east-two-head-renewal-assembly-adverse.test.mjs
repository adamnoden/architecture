/** Independent same-factored-stage integration challenge. All witness fields
 * are explicitly synthetic bounded examples; never actual observations. */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileRenewalAssembly} from './court-east-two-head-renewal-assembly.mjs'
import {renewalCapTrials} from './court-east-two-head-renewal-coupling.mjs'
import {zeroDisturbanceComparison} from './court-east-two-head-renewal-axis.mjs'
import {readRenewalR2Source,renewalR2Trial} from './court-east-two-head-renewal-r2.mjs'
import {protectedStateIds,closureTerms,extraWrenchComponents} from './court-east-two-head-renewal-witness.mjs'

const trial=renewalCapTrials.find(t=>t.id==='k100-r100000')
const ids=protectedStateIds.slice(0,2)
const repeated=(keys,range)=>Object.fromEntries(keys.map(k=>[k,[...range]]))
const near=(a,b,e=1e-7)=>assert(Math.abs(a-b)<e,`${a} != ${b}`)
function grid(adverse=false){
 const w=[...trial.translationKnPerMm.map(k=>1/k),...trial.rotationKnmPerRad.map(r=>1000/r)]
 const d=[...w,...w,2,2,2,2,1],C=d.map((x,i)=>d.map((_,j)=>i===j?x:0))
 const set=(i,j,v)=>{C[i][j]=C[j][i]=v}
 set(1,12,adverse?.045:.001);set(7,12,adverse?.045:.001);set(12,16,adverse?.16:.005)
 if(!adverse)set(1,16,.001)
 return {compliance:C,offsetByState:Object.fromEntries(ids.map(id=>[id,Array(17).fill(0)]))}
}
const compile=args=>compileRenewalAssembly({trialList:[trial],reciprocalGrid:grid(),...args})
function state(id,D,underloaded=false){
 const token='conditional-synthetic:'+id,F=underloaded?1:D,extra=repeated(closureTerms,[0,0])
 extra.westCapGridCrossCoupling=[0,.04];extra.eastHeadGirderLocal=[0,.04];extra.measurementUncertainty=[0,.01]
 return {id,stateToken:token,configuration:'shoe-locked-before-release',
  contacts:{stateToken:token,direction:'down',sleeveFace:'upper-inner',cheekFaces:['lower','lower'],railDemandKn:underloaded?[1,D]:[D,D],sleeveReactionKn:[F,F],
   eachCheekReactionKn:[[F/2,F/2],[F/2,F/2]],railResultantYmm:[7275,7275],cheekResultantYmm:[[7237.5,7237.5],[7312.5,7312.5]]},
  axis:{stateToken:token,pinRadiusMm:[10.5,10.5],sleeveRadiusMm:[11.5,11.5],sleeveLengthMm:[56,56],centreOffsetXmm:[0,0],centreOffsetZmm:[.86,.875],
   slopeXPerY:[0,0],slopeZPerY:[0,0],signedCheekDifferentialMm:[-.2,.2],minimumUnintendedLoadedClearanceMm:[.04,.06],additionalUnintendedClosingTravelMm:[0,.01],slotCentreRadialClearanceMm:[.125,.125],slotRadiusLossMm:[0,0],slotStraightHalfLossMm:[0,0],additionalLongitudinalTravelMm:[0,0],additionalAxialYTravelMm:[0,0],pinAxialLengthChangeMagnitudeMm:[0,0],cheekSpanLossMm:[0,0]},
  closure:{stateToken:token,minimumSeatGapMm:[.4,.5],standbySeatReactionKn:[-.01,.01],relativeSeatRotationRad:[0,0],additionalClosingMm:extra},
  route:{stateToken:token,measuredThroatMm:[230,230],measuredGaugeMm:[196.588,196.589],minimumRemainingFittedNonContactGapMm:[.4,.5],
   additionalCrossingClosingMm:[0,.01],additionalLiftClosingMm:[0,.01],additionalDockClosingMm:[0,.01],additionalCheekShoeClosingMm:[0,.01],additionalUnintendedClosingMm:[0,.01],measurementUncertaintyMm:[0,.01]},
  otherWrench:{stateToken:token,pathRelation:'separate-permanent-restraint-not-seat-or-sliding-slot',pathReference:'conditional-synthetic-separate-restraint-not-verified',
   applied:repeated(extraWrenchComponents,[0,0]),reaction:repeated(extraWrenchComponents,[0,0])}}
}
function witness(base,underloaded=false){
 const D=base.reciprocity.eastFactoredSourceStage.D
 return {schema:'str-court-east-renewal-witness-input/1',scope:'supplied-conditional-intervals-not-authenticated-measurement',
  inputIdentity:base.receipts.protectedWitnessInput,states:protectedStateIds.map(id=>state(id,D,underloaded))}
}
function noRelease(a){
 assert.equal(a.actualRailIndependentSupport,false)
 assert.equal(a.actualFittedRenewalAccepted,false)
 assert.equal(a.actualReleaseAuthority,false)
 assert.equal(a.pinReleaseAllowed,false)
 assert.equal(a.carrierLockEngaged,true)
 assert.equal(a.physicalAcceptance,false)
}

test('reciprocity and renewal witness assembly binds one exact factored signed source, not an underloaded interval coincidence',async t=>{
 const base=compile({})
 await t.test('positive synthetic reciprocal source reproduces identical imposed motion and signed finite head forces; missing witness never qualifies',()=>{
  assert.equal(base.completeSourceCurrent,true)
  assert.equal(base.reciprocity.conditionalEnvelopePass,true)
  assert.equal(base.conditionalSelectedStateEnvelopeEligible,true)
  assert(base.receipts.reciprocalGrid)
  assert(base.receipts.protectedWitnessInput)
  assert.equal(base.conditionalWitnessBoundToSameFactoredActions,false)
  assert.equal(base.receipts.conditionalWitness,null)
  for(const r of base.reciprocity.rows){
   const row=base.trialRows[0].rows.find(x=>x.id===r.id)
   assert.equal(row.allStages.length,1)
   assert.deepEqual(row.allStages[0].railStage,base.reciprocity.eastFactoredSourceStage)
   assert.deepEqual(row.west.capHeads.flatMap(h=>h.imposedGridMotionGeneralizedMm),r.imposedWestCapMotionMm)
   assert.deepEqual(row.west.capHeads.flatMap(h=>[...h.reactionOnFrameKn,...h.momentAtShaftKnm].map(v=>-v)),r.capShaftForcesKnNormalized)
   assert.deepEqual(row.west.forcesKn,r.westMastGuideForcesKn)
  }
  noRelease(base)
 })
 await t.test('exact D synthetic contact witness is conditional only',()=>{
  const a=compile({witness:witness(base)})
  assert.equal(a.receipts.protectedWitnessInput,base.receipts.protectedWitnessInput)
  assert.equal(a.conditionalWitnessBoundToSameFactoredActions,true)
  assert(a.receipts.conditionalWitness)
  assert(a.conditionalWitness.states.every(r=>r.consistent))
  noRelease(a)
 })
 await t.test('declared thermal disturbance requires its own bounded witness term, not unrelated closure surplus',()=>{
  const disturbance={...zeroDisturbanceComparison,thermalVerticalClosingMm:.02}
  const thermal=compile({disturbance})
  assert.equal(thermal.conditionalSelectedStateEnvelopeEligible,true)
  assert.notEqual(thermal.receipts.protectedWitnessInput,base.receipts.protectedWitnessInput)
  const w=witness(thermal)
  // An otherwise valid witness has ample overall closure, but zero thermal
  // allowance. Other surplus cannot stand in for the declared thermal loss.
  assert(w.states.every(s=>s.closure.additionalClosingMm.thermal[1]===0))
  const omitted=compile({disturbance,witness:w})
  assert.equal(omitted.conditionalWitnessBoundToSameFactoredActions,false)
  assert.equal(omitted.receipts.conditionalWitness,null)
  noRelease(omitted)
  for(const s of w.states)s.closure.additionalClosingMm.thermal=[0,.02]
  const matched=compile({disturbance,witness:w})
  assert.equal(matched.conditionalWitnessBoundToSameFactoredActions,true)
  assert(matched.receipts.conditionalWitness)
  assert(matched.conditionalWitness.states.every(r=>r.closure.terms.find(v=>v.id==='thermal').adverseClosingMm===.02))
  noRelease(matched)
 })
 await t.test('raw rail interval contains D but feasible common sleeve/cheek force exists only at 1 kN; withdraw witness',()=>{
  const a=compile({witness:witness(base,true)})
  const D=base.reciprocity.eastFactoredSourceStage.D
  assert(D>1)
  assert(a.conditionalWitness.states.every(r=>r.contact.consistent&&r.contact.signedCommonIntervalKn[0]===1&&r.contact.signedCommonIntervalKn[1]===1))
  assert.equal(a.conditionalWitnessBoundToSameFactoredActions,false)
  assert.equal(a.conditionalWitness.conditionalWitnessConsistent,false)
  assert.equal(a.conditionalWitness.receipts.conditionalWitness,null)
  assert.equal(a.receipts.conditionalWitness,null)
  noRelease(a)
 })
 await t.test('still-SPD adverse crossing fails mast and gap; old same-state witness is not transferable',()=>{
  const a=compile({reciprocalGrid:grid(true),witness:witness(base),previous:base.receipts})
  assert.equal(a.reciprocity.conditionalEnvelopePass,false)
  assert(a.reciprocity.rows.some(r=>r.westMastReserveMm<0))
  assert(a.reciprocity.rows.every(r=>r.closing.remainingGapMm<0))
  assert.equal(a.conditionalSelectedStateEnvelopeEligible,false)
  assert.notEqual(a.receipts.protectedWitnessInput,base.receipts.protectedWitnessInput)
  assert.equal(a.receipts.conditionalWitness,null)
  noRelease(a)
 })
 await t.test('R2 keeper height edit defeats the finite envelope; forged R2 native source withdraws the joint binding',()=>{
  assert.equal(base.r2.sourceCurrent,true)
  assert(base.r2.receipts.conditionalEnvelope)
  assert(base.receipts.r2Boundary&&base.receipts.r2SignedActions)
  const changed=compile({r2Options:{choice:{...renewalR2Trial,sideKeeperHeightMm:55}},witness:witness(base),previous:base.receipts})
  assert.equal(changed.r2.sourceCurrent,true)
  assert.equal(changed.r2.geometry.localEnvelopePositive,false)
  assert(changed.r2.geometry.clearances.sideKeeperToMovingLowerFaceAfterRouteReserveMm<0)
  assert.equal(changed.r2.receipts.conditionalEnvelope,null)
  assert.deepEqual(changed.r2.actions,base.r2.actions)
  assert.deepEqual(changed.reciprocity.eastFactoredSourceStage,base.reciprocity.eastFactoredSourceStage)
  assert.equal(changed.receipts.r2SignedActions,base.receipts.r2SignedActions)
  assert.notEqual(changed.receipts.r2Boundary,base.receipts.r2Boundary)
  assert.notEqual(changed.receipts.jointActionLedger,base.receipts.jointActionLedger)
  assert.notEqual(changed.receipts.protectedWitnessInput,base.receipts.protectedWitnessInput)
  assert.equal(changed.conditionalSelectedStateEnvelopeEligible,false)
  assert.equal(changed.receipts.conditionalWitness,null)
  noRelease(changed)
  // Deliberately inconsistent cap form edit against original node and source
  // digests. The comparison may be recomputed but cannot inherit its receipts.
  const source=readRenewalR2Source()
  source.grid.heads.find(h=>h.id==='P44').capXY[1]+=10
  const stale=compile({r2Options:{source},witness:witness(base),previous:base.receipts})
  assert.equal(stale.r2.sourceCurrent,false)
  assert.equal(stale.r2.geometry.capNodeConsistent,false)
  assert.equal(stale.completeSourceCurrent,false)
  for(const key of ['r2Boundary','r2SignedActions','jointActionLedger','protectedWitnessInput','conditionalWitness'])assert.equal(stale.receipts[key],null)
  assert.equal(stale.receipts.pinElastic,base.receipts.pinElastic)
  assert.equal(stale.receipts.unrelated,base.receipts.unrelated)
  noRelease(stale)
 })
 await t.test('changed floor case identity withdraws old reciprocal, joint ledger and witness even with unchanged comparison geometry',()=>{
  const floor=JSON.parse(readFileSync(new URL('./court-east-two-head-floor-replay.json',import.meta.url),'utf8'))
  // The separately run native test proves a real source edit. This is a
  // deliberately stale/foreign case receipt to challenge assembly boundary.
  floor.nativeCaseDigest='0'.repeat(64)
  const a=compile({floorEvidence:floor,witness:witness(base),previous:base.receipts})
  assert.equal(a.completeSourceCurrent,false)
  assert.equal(a.trialRowsAreNotChangedFloorTransfer,true)
  assert.equal(a.receipts.reciprocalGrid,null)
  assert.equal(a.receipts.jointActionLedger,null)
  assert.equal(a.receipts.protectedWitnessInput,null)
  assert.equal(a.receipts.conditionalWitness,null)
  assert.equal(a.receipts.pinElastic,base.receipts.pinElastic)
  assert.equal(a.receipts.unrelated,base.receipts.unrelated)
  noRelease(a)
 })
})
