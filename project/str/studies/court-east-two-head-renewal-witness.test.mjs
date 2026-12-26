import test from 'node:test'
import assert from 'node:assert/strict'
import {readRenewalWitnessSource,compileRenewalWitness,commonDirectionalContact,finiteAxisEnvelope,closureTerms,extraWrenchComponents,protectedStateIds} from './court-east-two-head-renewal-witness.mjs'
const s=readRenewalWitnessSource(),external={conditionalJointActionExample:'a'.repeat(64)},base=compileRenewalWitness({source:s,externalReceipts:external})
const near=(a,b,t=1e-7)=>assert(Math.abs(a-b)<t,`${a} != ${b}`)
const all=(keys,a)=>Object.fromEntries(keys.map(k=>[k,[...a]])),state=(id,token,d,cheek)=>({id,stateToken:token,configuration:'shoe-locked-before-release',
 contacts:{stateToken:token,direction:'down',sleeveFace:'upper-inner',cheekFaces:['lower','lower'],railDemandKn:d,sleeveReactionKn:d,
  eachCheekReactionKn:[cheek,cheek],railResultantYmm:[7275,7275],cheekResultantYmm:[[7237.5,7237.5],[7312.5,7312.5]]},
 axis:{stateToken:token,pinRadiusMm:[10.5,10.5],sleeveRadiusMm:[11.5,11.5],sleeveLengthMm:[56,56],centreOffsetXmm:[0,0],centreOffsetZmm:[.86,.875],
  slopeXPerY:[0,0],slopeZPerY:[0,0],signedCheekDifferentialMm:[-.2,.2],minimumUnintendedLoadedClearanceMm:[.04,.06],additionalUnintendedClosingTravelMm:[0,.01],slotCentreRadialClearanceMm:[.125,.125],slotRadiusLossMm:[0,0],slotStraightHalfLossMm:[0,0],additionalLongitudinalTravelMm:[0,0],additionalAxialYTravelMm:[0,0],pinAxialLengthChangeMagnitudeMm:[0,0],cheekSpanLossMm:[0,0]},
 closure:{stateToken:token,minimumSeatGapMm:[.4,.5],standbySeatReactionKn:[-.01,.01],relativeSeatRotationRad:[0,0],additionalClosingMm:all(closureTerms,[0,.01])},
 route:{stateToken:token,measuredThroatMm:[230,230],measuredGaugeMm:[196.588,196.589],minimumRemainingFittedNonContactGapMm:[.4,.5],
  additionalCrossingClosingMm:[0,.01],additionalLiftClosingMm:[0,.01],additionalDockClosingMm:[0,.01],additionalCheekShoeClosingMm:[0,.01],additionalUnintendedClosingMm:[0,.01],measurementUncertaintyMm:[0,.01]},
 otherWrench:{stateToken:token,pathRelation:'separate-permanent-restraint-not-seat-or-sliding-slot',pathReference:'synthetic-unverified-retained-restraint-example',
  applied:all(extraWrenchComponents,[0,0]),reaction:all(extraWrenchComponents,[0,0])}})
const synthetic=()=>({schema:'str-court-east-renewal-witness-input/1',scope:'supplied-conditional-intervals-not-authenticated-measurement',inputIdentity:base.inputIdentity,states:[
 state(protectedStateIds[0],'synthetic-p',[1,1.02],[.49,.52]),state(protectedStateIds[1],'synthetic-s',[1.1,1.12],[.54,.57]),state(protectedStateIds[2],'synthetic-all',[1,1.12],[.49,.57]) ]})
const compile=witness=>compileRenewalWitness({source:s,witness,externalReceipts:external})

test('exact retained G122/3 pin and G124 route + west comparison, no actual witness or load transfer promoted',()=>{
 assert.equal(s.selectedStock.id,'21-inward-cheeks-compact');assert.equal(s.geometry.freeSignReversalMm,4)
 assert.deepEqual(s.geometry.cheekYmm,[[7230,7245],[7305,7320]]);assert.deepEqual(s.geometry.sleeveYmm,[7247,7303])
 near(s.loadComparison.initialGapAfterTakeupAndSlopeMm,.6676470588235294)
 near(s.loadComparison.rows[0].remainingAfterNarrowStripSensitivityMm,.6658894393785182)
 near(s.loadComparison.rows[1].remainingAfterNarrowStripSensitivityMm,.5727378976352467)
 near(s.loadComparison.rows[2].remainingAfterNarrowStripSensitivityMm,.525546959957857)
 near(s.route.adverseThroatMm-s.route.fittedGaugeMm,33.41176470588243)
 assert.deepEqual(s.eastRailHost.eastHeadIds,['P36','P37-relocated']);assert.deepEqual(s.eastRailHost.westHeadIds,['P28','P29'])
 assert.equal(base.conditionalWitnessConsistent,false);assert.equal(base.actualReleaseAuthority,false);assert.equal(base.receipts.conditionalWitness,null)
 assert.match(base.reason,/No same-state measured witness/)
})

test('synthetic full protected envelope passes ONLY a common signed mechanical and fit consistency comparison',()=>{
 const r=compile(synthetic());assert.equal(r.conditionalWitnessConsistent,true);assert(r.receipts.conditionalWitness)
 for(const v of r.states){
  assert(v.consistent);near(v.contact.constructive.signedForceResidualKn,0);near(v.contact.constructive.signedMomentResidualKnMm,0)
  assert(v.contact.constructive.signedCheeksKn.every(x=>x>0));assert(v.axis.certifiedClearanceLowerMm>0)
  assert(v.axis.intentionalSeatedBearingFacesExcludedFromUnintendedGap);assert(v.closure.remainingStrictGapMm>0)
  assert(Object.values(v.route.margins).every(x=>x>0));assert(v.otherWrench.slidingSlotResistanceCredited===false)
 }
 assert.equal(r.actualSameStateMeasurementAuthenticated,false);assert.equal(r.actualIndependentRailSupportVerified,false)
 assert.equal(r.actualCompleteFittedRenewalAccepted,false);assert.equal(r.actualReleaseAuthority,false)
})

test('joint force and moment share a single positive resultant, not independent feasible residuals',()=>{
 const v=synthetic().states[0].contacts
 const bad=[{...v,railDemandKn:[1,2],sleeveReactionKn:[1,1],eachCheekReactionKn:[[1,1],[1,1]]},
  {...v,railDemandKn:[1,1],sleeveReactionKn:[1,1],eachCheekReactionKn:[[.8,.8],[.2,.2]]},
  {...v,eachCheekReactionKn:[[1,1],[0,0]]},{...v,cheekResultantYmm:[[7215,7215],[7312.5,7312.5]]}]
 assert(bad.every(x=>!commonDirectionalContact(x,s.geometry).consistent))
 const good=commonDirectionalContact(v,s.geometry);assert(good.consistent);near(good.geometricRightShareInterval[0],.5)
 const upward={...v,direction:'up',sleeveFace:'lower-inner',cheekFaces:['upper','upper'],railDemandKn:[-1.02,-1],sleeveReactionKn:[-1.02,-1],eachCheekReactionKn:[[-.52,-.49],[-.52,-.49]]}
 const up=commonDirectionalContact(upward,s.geometry);assert(up.consistent);assert(!up.releaseDirectionEligible)
 const w=synthetic();w.states[1].contacts={...upward,stateToken:w.states[1].stateToken};const r=compile(w)
 assert(!r.conditionalWitnessConsistent);assert.match(r.reason,/4 mm open reversal/)
})

test('exact all-axis finite-cylinder support bound encloses known one-axis trial and rejects combined-axis clash',()=>{
 const a=synthetic().states[0].axis,trial=finiteAxisEnvelope(a,s.geometry)
 assert(trial.consistent);assert(trial.certifiedClearanceLowerMm<s.geometry.retainedMeasuredTrialReserveMm)
 assert(trial.possibleClearanceUpperMm>=s.geometry.retainedMeasuredTrialReserveMm-1e-10)
 assert(trial.certifiedExactSupremumUpperMm-trial.sampledExactSupremumLowerMm<.002)
 const c=.875/Math.sqrt(2),slope=.2/60,two={...a,centreOffsetXmm:[c,c],centreOffsetZmm:[c,c],slopeXPerY:[slope,slope],slopeZPerY:[slope,slope]}
 const adverse=finiteAxisEnvelope(two,s.geometry)
 assert(!adverse.consistent&&adverse.certifiedClearanceLowerMm<0);assert.match(adverse.reason,/All-axis/)
 assert(!finiteAxisEnvelope({...a,signedCheekDifferentialMm:[-.21,.2]},s.geometry).consistent)
 assert(!finiteAxisEnvelope({...a,minimumUnintendedLoadedClearanceMm:[.01,.02]},s.geometry).consistent)
})

test('all residual closure terms required and strict positive seat/fitted route reserve, no omitted or negative opening credit',()=>{
 const alter=(edit,reason)=>{const w=synthetic();edit(w.states[0]);const r=compile(w);assert(!r.conditionalWitnessConsistent);assert.match(r.reason,reason)}
 alter(v=>delete v.closure.additionalClosingMm.westCapGridCrossCoupling,/ALL explicit/)
 alter(v=>{v.closure.additionalClosingMm=all(closureTerms,[0,0]);v.closure.additionalClosingMm.thermal=[.4,.4]},/Strict positive standby/)
 alter(v=>{v.closure.additionalClosingMm=all(closureTerms,[0,0]);v.closure.additionalClosingMm.thermal=[-.5,-.5];v.closure.additionalClosingMm.westCapGridCrossCoupling=[.4,.4]},/Strict positive standby/)
 alter(v=>v.closure.standbySeatReactionKn=[.01,.02],/unloaded seat/)
 alter(v=>{v.route.additionalLiftClosingMm=[0,3]},/Captured route/)
 alter(v=>{v.route.measuredThroatMm=[196,196]},/Captured route/)
 alter(v=>{v.otherWrench.pathRelation='sliding-slot'},/restraint unspecified/)
 alter(v=>{v.otherWrench.applied.FxKn=[1,2]},/Remaining rail wrench/)
})

test('a continuous downward protected envelope must contain both signed records, no split best-case or mixed-state measurement',()=>{
 const w=synthetic();w.states[0].axis.stateToken='other-state';let r=compile(w);assert(!r.conditionalWitnessConsistent);assert.match(r.reason,/Mixed or missing same-state/)
 const v=synthetic();v.states[2].contacts.railDemandKn=[1,1.08];v.states[2].contacts.sleeveReactionKn=[1,1.08]
 r=compile(v);assert(!r.conditionalWitnessConsistent);assert.match(r.reason,/does not contain both signed/)
 const x=synthetic();x.states[2].contacts.railDemandKn=[-.1,1.12];r=compile(x);assert(!r.conditionalWitnessConsistent);assert.match(r.reason,/strictly positive contact/)
 const z=synthetic();z.states.pop();r=compile(z);assert(!r.conditionalWitnessConsistent);assert.match(r.reason,/Both paired roof signs/)
})

test('immutable source and external same-state action receipt binding withdraw stale conditional witness, preserve independent old geometry',()=>{
 const w=synthetic(),r=compile(w);assert(r.conditionalWitnessConsistent)
 const changed=compileRenewalWitness({source:s,witness:w,externalReceipts:{conditionalJointActionExample:'b'.repeat(64)},previous:r.receipts})
 assert(!changed.conditionalWitnessConsistent&&changed.receipts.conditionalWitness===null);assert.match(changed.reason,/Stale or unauthenticated/)
 assert.equal(changed.previousEvidence.find(x=>x.stage==='conditionalWitness').state,'withdrawn')
 assert.equal(changed.previousEvidence.find(x=>x.stage==='retainedRailGeometry').state,'retained')
 assert.equal(changed.previousEvidence.find(x=>x.stage==='unrelated').state,'retained')
 const stale=structuredClone(s);stale.geometry.sleeveLengthMm+=1
 assert.throws(()=>compileRenewalWitness({source:stale,witness:w}),/Unreviewed renewal witness baseline/)
})

test('one common additional relative rotation consumes both finite-axis and actual relief-corner reserve; straight contact and axial gaps remain separate',()=>{
 const w=synthetic();for(const s of w.states)s.closure.relativeSeatRotationRad=[0,.001]
 const r=compile(w);assert(r.conditionalWitnessConsistent)
 for(const row of r.states){
  const rotation=row.closure.derivedTerms.find(x=>x.id==='sameRelativeRotationAtReliefCorners')
  near(rotation.adverseClosingMm,.0523700113,1e-9)
  assert(row.axis.certifiedClearanceLowerMm>0&&row.axis.certifiedClearanceLowerMm<.004)
  assert(row.axis.fittedSlotAndAxial.flatBearingFaceReserveMm<1.5)
  assert(row.axis.fittedSlotAndAxial.integralSleeveSideReserveMm>0)
 }
 const reverse=synthetic();for(const x of reverse.states)x.closure.relativeSeatRotationRad=[0,.0012]
 assert.match(compile(reverse).reason,/All-axis finite sleeve/)
 const flat=synthetic();flat.states[0].axis.slotStraightHalfLossMm=[1.5,1.5]
 assert.match(compile(flat).reason,/Flat cheek face/)
 const side=synthetic();side.states[0].axis.additionalAxialYTravelMm=[1,1]
 assert.match(compile(side).reason,/axial side/)
 const stage=synthetic(),b=compile(stage);assert.equal(b.states[0].closure.retainedDiscreteSourceDownKn,s.loadComparison.rows[1].loadKn)
 assert.equal(b.states[0].closure.retainedConditionalGapMm,s.loadComparison.rows[1].remainingAfterNarrowStripSensitivityMm)
})
