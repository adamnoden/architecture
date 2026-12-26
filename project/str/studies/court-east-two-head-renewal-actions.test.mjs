import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readRenewalActionInputs,compileRenewalActions,sourceDemandStages,firstSpanConditionalWrench,eastProjection,directionalPin,jointSamePhaseLedger,jointFinitePhaseLedger} from './court-east-two-head-renewal-actions.mjs'
import {compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<t,a+' differs from '+b)
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const sha=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const s=readRenewalActionInputs(),r=compileRenewalActions(s),stages=sourceDemandStages(s),factored=stages[2],cases=r.conditionalLedger.cases
const selected=cases.filter(v=>v.railStage.name===factored.name),[p,n]=selected
test('matched same-phase west and east local wrench replays retain R2 and explicit missing concurrent state',()=>{
 assert.deepEqual(stages.map(c=>c.D),[.12229510828418137,6.603776589765662,9.887320618405866,-1])
 near(factored.R2,-2.132597378579672)
 const span=firstSpanConditionalWrench(s,factored)
 assert.equal(span.transfer[1].atMm[0],9300);near(span.conditionalR2UpwardDemandKn,2.132597378579672)
 assert(span.forceResidualKn.every(x=>Math.abs(x)<1e-6)&&span.momentResidualKnm.every(x=>Math.abs(x)<1e-6))
 assert.equal(span.actualR2CaptureAndLoadPath,null)
 assert.equal(firstSpanConditionalWrench(s,stages[3]).actualComplementaryReaction,null)
 assert.equal(cases.length,8)
 for(const c of cases){
  assert.equal(c.sourceNativeControlItemsNotAdded.every(a=>a.caseId===c.roofSourceId),true)
  for(const b of [c.west,c.east,c.localJointWrench])for(const k of ['forceResidualKn','momentResidualKnm'])assert(b[k].every(x=>Math.abs(x)<1e-6))
  assert.equal(c.actualSimultaneousRoofRailAction,null);assert.equal(c.actualIntegratedHeadActions,null)
  assert.equal(c.complementaryR2Xmm,9300);assert.equal(c.complementaryR2DownKn,c.railStage.R2)
  assert.deepEqual(c.west.headDemands.map(h=>h.id),['P28','P29'])
  assert(c.allOtherWallRoofFloorGridActionsAndMassHeld)
 }
 assert.equal(r.conditionalLedger.zeroCrossGridTrialOnly,true);assert.equal(r.conditionalLedger.actualCrossGridCompliance,null)
 near(p.westMastMovementMm,2.925356011096775);near(n.westMastMovementMm,2.68932924961289)
 near(p.west.headDemands[1].individualFootTensionKn,7.697294179836078)
 near(n.west.headDemands[0].individualFootTensionKn,5.1307378102002765)
 assert(p.west.headDemands[1].netDemand.forceKn[2]>0);assert(n.west.headDemands[0].netDemand.forceKn[2]>0)
 assert.equal(r.actualSameState,null);assert.equal(r.actualReleaseAuthority,false)
})
test('east R1 bears on actual P36 and candidate relocated common-cap projection; residual transverse couple and both signed contacts retained',()=>{
 const e=p.east
 assert.deepEqual(e.p36ActualDatum,[7950,6100]);assert.deepEqual(e.p37ExistingDatum,[7950,7700]);assert.deepEqual(e.p37RelocatedDatum,[8070,8050])
 near(e.projectedTransfers[0].forceKn[2],-3.929576143212588);near(e.projectedTransfers[1].forceKn[2],-5.9577444751932775)
 near(e.localCouple.momentKnm[1],-.7149293370231933);near(e.commonCapUnionAreaMm2,732000)
 near(e.anchorPartialContact.rowTensionKn,37.75158781573148);near(e.anchorPartialContact.eachRodTensionKn,18.87579390786574);near(e.anchorPartialContact.stripCompressionKn,27.864267197325614)
 const up=eastProjection(s,-1)
 near(up.projectedTransfers[0].forceKn[2],.39743589743589747);near(up.projectedTransfers[1].forceKn[2],.6025641025641025);near(up.localCouple.momentKnm[1],.0723076923076923)
 near(up.anchorPartialContact.rowTensionKn,2.545454545454545);near(up.anchorPartialContact.stripCompressionKn,3.545454545454545)
 assert.notEqual(up.anchorPartialContact.activeRodRowYmm,e.anchorPartialContact.activeRodRowYmm)
 assert.equal(e.actualEastHeadReaction,null);assert.equal(e.actualCapContinuityAccepted,false)
 assert.throws(()=>eastProjection(s,0),/signed nonzero/)
})
test('finite cheek support and strict residual differential budget; reverse or exact touch do not permit release',()=>{
 const b=p.pinDirectional
 near(b.rightCheekShareBounds[0],2/75);near(b.rightCheekShareBounds[1],73/75)
 near(b.eachCheekForceBoundsKn[0],.2636618831574898);near(b.eachCheekForceBoundsKn[1],9.623658735248377)
 near(b.strictBound.gapMm,.525546959957857);near(b.strictBound.oneAtATimeEastDifferentialStiffnessKnPerMm,18.813391327006663)
 near(b.strictBound.equalIndependentCoefficientBoundMmPerKn,.008794657895735521)
 assert.equal(b.actualReleaseAuthority,false);assert.equal(b.trialDifferential,null)
 const trial=(d,extra=0)=>directionalPin(s,factored.D,p.westGuideForcesKn,{mmPerKn:[d,d,d],otherMovementAndErrorMm:extra})
 assert(trial(.008).trialDifferential.strictComparisonPass)
 assert.equal(trial(.009).trialDifferential.strictComparisonPass,false)
 assert.equal(trial(0,b.strictBound.gapMm).trialDifferential.strictComparisonPass,false)
 assert.equal(trial(0,b.strictBound.gapMm-.000001).trialDifferential.strictComparisonPass,true)
 assert.equal(directionalPin(s,-1,p.westGuideForcesKn,{mmPerKn:[0,0,0],otherMovementAndErrorMm:0}).strictBound,null)
 assert.equal(directionalPin(s,-1,p.westGuideForcesKn).unqualifiedReversalTravelMm,4)
 assert.throws(()=>directionalPin(s,factored.D,p.westGuideForcesKn,{mmPerKn:[0,0],otherMovementAndErrorMm:0}))
})
test('source-bound phase and rail stage cannot be substituted while carrying previous ledger',()=>{
 const split=compileSplit(s.split,splitBoxChoice),paired=split.coupledCases[0].paired
 assert.throws(()=>jointSamePhaseLedger(s,split,{...paired,id:'unit-normal-suction'},factored),/Changed roof root/)
 assert.throws(()=>jointSamePhaseLedger(s,split,paired,{...factored,D:factored.D+1}),/Unknown rail demand/)
 const changed=structuredClone(s);changed.demands.rail.westerlyOverhangMm+=1
 assert.throws(()=>compileRenewalActions(changed),/Stale joint rail source identity/)
 const {identity,...body}=changed
 assert.throws(()=>compileRenewalActions({...body,identity:sha(body)}),/Unreviewed joint rail baseline override/)
})
test('candidate edit recomputes local action ledger; isolated extracted native mutation withdraws coupled credit but retains unrelated rail evidence',()=>{
 const after=compileRenewalActions(s,{choice:{...splitBoxChoice,memberWall:6},previous:r.receipts})
 assert.notEqual(after.receipts.jointActionLedger,r.receipts.jointActionLedger)
 assert.notDeepEqual(after.conditionalLedger.cases[4].westGuideForcesKn,p.westGuideForcesKn)
 assert.equal(after.receipts.railBudget,r.receipts.railBudget);assert.equal(after.receipts.pinElastic,r.receipts.pinElastic)
 assert.equal(after.receipts.unrelated,r.receipts.unrelated)
 const native=structuredClone(s.split.native);native.stock.units.find(v=>v.id==='over-loggia/P1').rect[0]+=1
 assert.throws(()=>compileRenewalActions(s,{native}),/Stale nested native stock identity/)
 // Isolated extracted fixture only; /10 actual compiler edit remains a separate native source proof.
 const {identity,...body}=native
 const stale=compileRenewalActions(s,{native:{...body,identity:sha(body)},previous:r.receipts})
 assert.equal(stale.conditionalLedger,null);assert.equal(stale.receipts.jointActionLedger,null)
 assert.equal(stale.receipts.westStructural,null)
 assert.equal(stale.receipts.railBudget,r.receipts.railBudget);assert.equal(stale.receipts.unrelated,r.receipts.unrelated)
 assert.equal(stale.previousEvidence.find(v=>v.stage==='jointActionLedger').state,'withdrawn')
 assert.equal(stale.previousEvidence.find(v=>v.stage==='protectedRelease').state,'withdrawn')
})

test('transformed finite mode ledger uses exact moving cap feet and independently closes span with open R2',async()=>{
 // The source coupling compiler depends on no action test. Feed its exact
 // finite transformed FE result back into this separate audit, not old Q map.
 const {compileRenewalCoupling,renewalCapTrials}=await import('./court-east-two-head-renewal-coupling.mjs')
 const modes=compileRenewalCoupling({trialList:renewalCapTrials.filter(t=>['k100-r10000','k150-r10000'].includes(t.id))}).models
 const split=compileSplit(s.split,splitBoxChoice)
 const expected=[[8.667630588243558,5.801124547688426],[8.725323642765366,5.836257696345612]]
 for(const [i,m] of modes.entries())for(const [j,c] of m.rows.entries()){
  const a=jointFinitePhaseLedger(s,split,c.paired,c.frame,factored),h=a.west.headDemands[j===0?1:0]
  assert.match(a.west.sourceMode,/transformed finite cap/)
  near(h.individualFootTensionKn,expected[i][j])
  assert.deepEqual(h.transformedCapMotionGeneralizedMm,c.frame.heads[j===0?1:0].capMotionGeneralizedMm)
  assert(a.localJointWrench.forceResidualKn.every(v=>Math.abs(v)<1e-6))
  assert(a.localJointWrench.momentResidualKnm.every(v=>Math.abs(v)<1e-6))
  assert(a.jointWithOpenR2.forceResidualKn.every(v=>Math.abs(v)<1e-6))
  assert(a.jointWithOpenR2.momentResidualKnm.every(v=>Math.abs(v)<1e-6))
  near(a.jointWithOpenR2.openR2.forceKn[2],2.132597378579672)
  assert.equal(a.jointWithOpenR2.actualR2SupportAndGroundPath,null)
  const old=jointSamePhaseLedger(s,split,c.paired,factored)
  assert(Math.abs(h.individualFootTensionKn-old.west.headDemands[j===0?1:0].individualFootTensionKn)>.1,'Fixed-foot forces were improperly reused')
  assert.equal(a.actualIntegratedHeadActions,null)
 }
 assert.equal(modes[0].allConditionalMovementPass,false);assert.equal(modes[1].allConditionalMovementPass,true)
 const c=modes[0].rows[0],bad=structuredClone(c.frame)
 bad.heads[0].feet[0].reactionKn[2]+=.1
 assert.throws(()=>jointFinitePhaseLedger(s,split,c.paired,bad,factored),/Inconsistent cap force/)
 const wrong=structuredClone(c.frame);wrong.heads[1].momentAtShaftKnm[1]+=.1
 assert.throws(()=>jointFinitePhaseLedger(s,split,c.paired,wrong,factored),/Transformed cap moment mismatch/)
 const reversed=jointFinitePhaseLedger(s,split,c.paired,c.frame,stages[3]);assert.equal(reversed.jointWithOpenR2,null)
})
