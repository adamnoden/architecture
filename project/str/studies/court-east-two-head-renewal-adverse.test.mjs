/** Independent integration challenge: generalized finite cap forces, matched
 * east rail increment, axis/witness receipt binding. All comparison only. */
import test from 'node:test'
import assert from 'node:assert/strict'
import {compileRenewalCoupling,renewalCapTrials,crossGridClosureBudget} from './court-east-two-head-renewal-coupling.mjs'
import {compileRenewalActions,readRenewalActionInputs,sourceDemandStages,eastProjection,westActions,wrench} from './court-east-two-head-renewal-actions.mjs'
import {compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'
import {compileRenewalAxis} from './court-east-two-head-renewal-axis.mjs'
import {compileRenewalWitness} from './court-east-two-head-renewal-witness.mjs'

const pressure='unit-normal-pressure',suction='unit-normal-suction',trial=id=>renewalCapTrials.find(t=>t.id===id)
const choices=['fixed-reference','k100-r1000','k100-r100000','k500-r1000'].map(trial),good=trial('k100-r100000'),base=compileRenewalCoupling({trialList:choices})
const model=(r,id)=>r.models.find(m=>m.trial.id===id),row=(m,id)=>m.rows.find(v=>v.id===id),neg=a=>a.map(v=>-v)
const close=(a,b,e=1e-6)=>assert(Math.abs(a-b)<e,`${a} != ${b}`),zero=v=>assert(v.every(x=>Math.abs(x)<1e-5))
const same=v=>[v,[...v]],motionByState={[pressure]:same([0,-.15,0,0,-1.5,0]),[suction]:same([0,.15,0,0,-1.5,0])}
const adverse=compileRenewalCoupling({trialList:[good],motionByState,previous:base.receipts})

test('finite cap rotation is significant, and explicit same-state translation/rotation can independently reject mast and floor fit',()=>{
 const soft=model(base,'k100-r1000'),strong=model(base,'k100-r100000'),m=model(adverse,'k100-r100000')
 assert(!soft.allConditionalMovementPass);assert(strong.allConditionalMovementPass)
 const highTranslationLowRotation=model(base,'k500-r1000'),angular=row(highTranslationLowRotation,suction)
 assert(highTranslationLowRotation.allConditionalMovementPass&&!highTranslationLowRotation.allConditionalFloorPass)
 assert(angular.centrelineOnlyFloorReserveMm>0&&angular.conditionalFloorReserveMm<0,'Angular section sweep must reject the nominal centreline pass')
 assert(strong.rows.every(x=>!x.sourceStateCapMotionSpecified))
 assert(m.rows.every(x=>x.sourceStateCapMotionSpecified))
 const p=row(m,pressure),s=row(m,suction)
 assert(p.paired.wholeMastBowPlusTwistMm>3);assert(s.paired.wholeMastBowPlusTwistMm<3)
 assert(p.sourceFloorReceiptBound&&s.sourceFloorReceiptBound)
 // Roll can fail transverse fitted clearance even with lateral mast pass;
 // the full angular envelope may be stricter than centreline alone.
 assert(!s.conditionalFloorPass&&s.conditionalFloorReserveMm<0)
 if(Object.hasOwn(s,'centrelineOnlyFloorReserveMm'))assert(s.conditionalFloorReserveMm<=s.centrelineOnlyFloorReserveMm)
 assert.notDeepEqual(p.paired.forceOnReceiverKn,row(strong,pressure).paired.forceOnReceiverKn)
 assert.equal(adverse.actualCapStiffness,null);assert.equal(adverse.actualHouseMotion,null);assert.equal(adverse.actualRenewalAccepted,false)
 assert.equal(adverse.previousEvidence.find(x=>x.stage==='capModes').disposition,'withdrawn-stale')
})

test('joint finite cap and east signed increment full wrench closes without substituting a rigid-foot local force distribution',()=>{
 const source=readRenewalActionInputs(),split=compileSplit(source.split,splitBoxChoice),stage=sourceDemandStages(source).find(x=>x.name.startsWith('factored'))
 const east=eastProjection(source,stage.D),origin=east.projectedTransfers[0].atMm
 const m=model(base,'k100-r1000')
 for(const c of m.rows){
  const applied=[...split.guideLoads.map((g,i)=>({atMm:[...split.loadPointXyMm,g.positions[0][2]],forceKn:[0,c.paired.forceOnReceiverKn[i],0]})),
   ...split.weights.map(w=>({atMm:[...w.pointMm,origin[2]],forceKn:[0,0,-w.weightKn]})),{atMm:east.railAtMm,forceKn:[0,0,-stage.D]}]
  const transferred=[...c.frame.heads.map(h=>({atMm:h.shaftOriginMm,forceKn:neg(h.reactionOnFrameKn),momentKnm:neg(h.momentAtShaftKnm)})),...east.projectedTransfers,east.localCouple]
  const a=wrench(applied,origin),b=wrench(transferred,origin)
  a.forceKn.forEach((v,i)=>close(v,b.forceKn[i]));a.momentKnm.forEach((v,i)=>close(v,b.momentKnm[i]))
  zero(c.frame.forceResidualKn);zero(c.frame.momentResidualKnm)
  assert(c.frame.heads.every(h=>h.actualAnchorAndCapResistance===null))
 }
 const c=row(m,pressure),h=c.frame.heads.find(h=>h.id==='P29'),actual=h.feet.reduce((sum,f)=>sum+Math.max(0,-f.reactionKn[2]),0)
 const rigid=westActions(source,split,c.paired).headDemands.find(h=>h.id==='P29').individualFootTensionKn
 assert(actual>12&&actual>rigid+3,'Rigid-foot local uplift may not be promoted for finite cap rotations')
 assert(east.actualEastHeadReaction===null&&east.actualTransverseMomentDistribution===null&&east.p37RelocatedNotAdopted)
})

test('strict PSD cross-grid bound must debit the SAME additional rotation/thermal/measurement closure, not independently claim all available gap',()=>{
 const c=row(model(base,'k100-r100000'),pressure),work=c.crossGridBudget.westWorkKnMm,gap=base.gapFactoredConditionalMm
 const workDirect=c.frame.heads.reduce((sum,h)=>sum+[...h.reactionOnFrameKn,...h.momentAtShaftKnm].reduce((v,x,i)=>v-x*h.relativeSpringMotionMm[i],0),0)
 close(workDirect,work);close(c.crossGridBudget.strictRobustMaximumEastDifferentialFlexibilityMmPerKn,gap*gap/work)
 const other=.0523700113,remaining=gap-other,threshold=remaining*remaining/work
 const pass=crossGridClosureBudget(gap,work,other,threshold*.999),fail=crossGridClosureBudget(gap,work,other,threshold*1.001)
 assert(pass.conditionalPass&&!fail.conditionalPass);assert(threshold<c.crossGridBudget.strictRobustMaximumEastDifferentialFlexibilityMmPerKn)
 assert(!crossGridClosureBudget(gap,work,gap,.00001).conditionalPass)
 assert(pass.actualJointCrossCompliance===null&&pass.actualSameStateClosureAccepted===false)
 assert(base.thermal.localFreeStrainProjectionOnly&&base.thermal.alphaPin===null&&base.thermal.alphaShoe===null&&base.thermal.temperatureField===null&&base.thermal.actualGlobalThermalDisplacement===null)
})

test('actual current conditional ledger, axis and finite-cap receipt identities bind witness; changed cap motion withdraws input while old rail route stays',()=>{
 const ledger=compileRenewalActions(),axis=compileRenewalAxis()
 assert(ledger.receipts.jointActionLedger&&axis.receipts.combinedDisturbance)
 const external={jointActionLedger:ledger.receipts.jointActionLedger,axis:axis.receipts.combinedDisturbance,capModes:base.receipts.capModes,thermal:base.receipts.thermal}
 const a=compileRenewalWitness({externalReceipts:external}),b=compileRenewalWitness({externalReceipts:{...external,capModes:adverse.receipts.capModes},previous:a.receipts})
 assert.notEqual(a.inputIdentity,b.inputIdentity)
 assert.equal(b.previousEvidence.find(v=>v.stage==='protectedWitnessInput').state,'withdrawn')
 assert.equal(b.previousEvidence.find(v=>v.stage==='retainedRailGeometry').state,'retained')
 assert.equal(b.previousEvidence.find(v=>v.stage==='unrelated').state,'retained')
 assert.equal(a.conditionalWitnessConsistent,false);assert.equal(b.actualReleaseAuthority,false)
 assert.equal(ledger.actualSameState,null);assert.equal(ledger.actualReleaseAuthority,false);assert.equal(a.actualIndependentRailSupportVerified,false)
})

test('an authored +1 mm north Y edit cannot inherit the fixed prior floor-geometry receipt',()=>{
 const changed=compileRenewalCoupling({choice:{...splitBoxChoice,northY:splitBoxChoice.northY+1},trialList:[trial('fixed-reference')],previous:base.receipts})
 assert.equal(changed.receipts.sourceFloor,null)
 assert(changed.models.every(m=>m.rows.every(r=>!r.sourceFloorReceiptBound&&r.conditionalFloorReserveMm===null&&!r.conditionalFloorPass)))
 assert.equal(changed.previousEvidence.find(x=>x.stage==='sourceFloor').disposition,'withdrawn-stale')
 assert.equal(changed.previousEvidence.find(x=>x.stage==='unrelated').disposition,'preserved')
 assert.notEqual(changed.receipts.sourceFrame,base.receipts.sourceFrame)
})
