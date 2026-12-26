/** G124 exact conditional assembly. Calculation never unlocks carrier. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'
import {compileRenewalCoupling,crossGridClosureBudget,renewalCapTrials} from './court-east-two-head-renewal-coupling.mjs'
import {readRenewalActionInputs,sourceDemandStages,jointFinitePhaseLedger} from './court-east-two-head-renewal-actions.mjs'
import {compileRenewalAxis,readRenewalAxisInputs,zeroDisturbanceComparison} from './court-east-two-head-renewal-axis.mjs'
import {compileRenewalAnchorage,renewalAnchorageChoice} from './court-east-two-head-renewal-anchorage.mjs'
import {compileRenewalR2} from './court-east-two-head-renewal-r2.mjs'
import {compileRenewalReciprocity} from './court-east-two-head-renewal-reciprocity.mjs'
import {compileRenewalWitness,readRenewalWitnessSource} from './court-east-two-head-renewal-witness.mjs'
const sha=v=>createHash('sha256').update(JSON.stringify(v??null)).digest('hex')
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'))
function canonical(v){return Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v}
const floorDigest=v=>sha(canonical(v))
function checkedFloor(e,saved,s){
 assert(e.schema===saved.schema,'Unrecognized native floor assembly')
 assert(floorDigest(e.geometry)===e.receipts.geometry&&floorDigest(e.duties)===e.receipts.newFloorActions,'Stale floor geometry/actions')
 const {invalidated,...body}=e,{invalidated:_,...reference}=saved
 return e.currentNativeBaseline&&e.nativeCaseDigest===s.split.native.basis.caseDigest&&e.nativeLedgerDigest===saved.nativeLedgerDigest&&floorDigest(body)===floorDigest(reference)
}
function shortPhase(v){
 return {id:v.id,roofSourceIdentity:v.roofSourceIdentity,roofControlIdentity:v.roofControlIdentity,railStage:v.railStage,
  westGuideForcesKn:v.westGuideForcesKn,westHeadDemands:v.west.headDemands,east:v.east,pinDirectional:v.pinDirectional,
  sourceEastRoofRootHeld:v.sourceEastRoofRootHeld,sourceUnresolvedLowerWrenchKnKnm:v.sourceUnresolvedLowerWrenchKnKnm,
  sourceNativeControlItemsNotAdded:v.sourceNativeControlItemsNotAdded,localJointWrench:v.localJointWrench,jointWithOpenR2:v.jointWithOpenR2,actualIntegratedHeadActions:null}
}
// A bounded trial may not be hidden by surplus in an unrelated witness term.
function declaredDisturbanceCovered(w,d,g){
 if(!w?.axis||!w?.closure)return false
 const a=w.axis,c=w.closure,ac=c.additionalClosingMm??{}
 const hi=k=>a[k]?.[1],lo=k=>a[k]?.[0],maxabs=v=>Array.isArray(v)&&v.length===2?Math.max(...v.map(Math.abs)):NaN
 const covered=(need,have)=>need===0||Number.isFinite(have)&&have>=need
 const differentialSpan=g.minimumCheekSpanMm
 return [[d.sameRelativeRotationRad,c.relativeSeatRotationRad?.[1]],
  [d.additionalLongitudinalTravelMm,hi('additionalLongitudinalTravelMm')],[d.additionalAxialYTravelMm,hi('additionalAxialYTravelMm')],
  [d.pinRadiusGrowthMm,hi('pinRadiusMm')-g.pinDiameterMm/2],[d.sleeveRadiusLossMm,g.sleeveInnerMm/2-lo('sleeveRadiusMm')],
  [d.sleeveLengthGrowthMm,hi('sleeveLengthMm')-g.sleeveLengthMm],[d.cheekSpanLossMm,hi('cheekSpanLossMm')],
  [d.slotRadiusLossMm,hi('slotRadiusLossMm')],[d.slotStraightHalfLossMm,hi('slotStraightHalfLossMm')],
  [d.pinAxialLengthChangeMagnitudeMm,hi('pinAxialLengthChangeMagnitudeMm')],
  [d.axisDifferentialXmm,maxabs(a.slopeXPerY)*differentialSpan],[d.additionalAxisDifferentialZmm,Math.max(0,maxabs(a.signedCheekDifferentialMm)-g.maximumMeasuredDifferentialMm)],
  [d.additionalRadialCentreOffsetMm,Math.hypot(maxabs(a.centreOffsetXmm),maxabs(a.centreOffsetZmm))-g.nominalCentreOffsetBoundMm],
  [d.thermalVerticalClosingMm,ac.thermal?.[1]],[d.contactWearAndUnknownElasticClosingMm,ac.renewalDisturbance?.[1]],[d.measurementUncertaintyMm,ac.measurementUncertainty?.[1]]].every(([need,have])=>covered(need,have))
}
/** R2-openZ is absolute trial displacement, not relative keeper/rail motion.
 * Require both motions in one authored-source datum; debit absolute
 * displacement against fixed obstacles and the relative differential,
 * plus explicit additional relative/obstacle/rotation/thermal/uncertainty.
 * No measurement or physical R2 support is authenticated. */
export function compileR2MovementBinding({reciprocity,r2,claim=null,explicitMovementMm=null}={}){
 const finite=Number.isFinite,vec=v=>Array.isArray(v)&&v.length===3&&v.every(finite),nonnegative=v=>vec(v)&&v.every(x=>x>=0)
 const held=(reason,rows=[])=>({conditionalComparisonCovered:false,reason,rows,receipt:null,actualCorrelatedR2Movement:null,actualFittedR2Accepted:false})
 if(!reciprocity)return held('No reciprocal R2-displacement trial')
 if(!r2?.sourceCurrent)return held('R2 source is not current')
 if(!nonnegative(explicitMovementMm)||sha(explicitMovementMm)!==sha(r2.movementTrial.additionalXYZMm))return held('Explicit R2 XYZ movement bound is absent or differs from the geometry comparison')
 if(claim?.scope!=='supplied-common-datum-conditional-trial-not-authenticated-measurement'||claim.axes!=='global-XYZ-mm'||claim.datumSource!=='authored-source-geometry-global-reference'||typeof claim.datumReference!=='string'||!claim.datumReference.trim())return held('Explicit common authored-source-datum R2 movement trial is absent')
 if(claim.protectedOperationScope!=='supplied-conservative-full-forward-and-reverse-operation-not-interpolated'||!nonnegative(claim.protectedOperationMovementBoundMm)||claim.protectedOperationMovementBoundMm.some((x,i)=>x>explicitMovementMm[i]))return held('Explicit full protected forward/reverse operation XYZ bound is absent or exceeds the geometry allowance')
 const ids=reciprocity.rows.map(r=>r.id),states=claim.statesById
 if(!states||Object.keys(states).length!==ids.length||!ids.every(id=>Object.hasOwn(states,id)))return held('Both exact reciprocal source states require R2 motion records')
 const port=reciprocity.ports.indexOf('R2-openZ')
 if(port<0)return held('Reciprocal R2 port absent')
 const rows=[],allowanceKeys=['additionalRelativeMovementMm','relativeUncertaintyMm','obstacleMovementAllowanceMm','rotationSweepAllowanceMm','thermalMovementAllowanceMm']
 for(const r of reciprocity.rows){
  const v=states[r.id]
  if(!v||v.receiverDatumReference!==claim.datumReference||v.railDatumReference!==claim.datumReference||!vec(v.receiverDisplacementMm)||!vec(v.railDisplacementMm)||!allowanceKeys.every(k=>nonnegative(v[k])))return held('Missing or mixed common-datum R2 receiver/rail XYZ and complete additional movement/uncertainty records',rows)
  const openPortMm=r.reciprocalGeneralizedMotionMm[port],portResidualMm=v.receiverDisplacementMm[2]-openPortMm
  if(!finite(openPortMm)||!finite(portResidualMm)||Math.abs(portResidualMm)>1e-8)return held('R2 receiver Z does not match exact same-state reciprocal open port',rows)
  const relativeNominalMm=v.receiverDisplacementMm.map((x,i)=>x-v.railDisplacementMm[i])
  const absoluteAndRelativeNominalBoundMm=relativeNominalMm.map((x,i)=>Math.max(Math.abs(x),Math.abs(v.receiverDisplacementMm[i]),Math.abs(v.railDisplacementMm[i])))
  const requiredBoundMm=absoluteAndRelativeNominalBoundMm.map((x,i)=>allowanceKeys.reduce((q,k)=>q+v[k][i],x))
  const boundReserveMm=explicitMovementMm.map((x,i)=>x-requiredBoundMm[i])
  if(!vec(relativeNominalMm)||!nonnegative(requiredBoundMm)||!vec(boundReserveMm))return held('Nonfinite R2 relative movement response',rows)
  rows.push({id:r.id,datumReference:claim.datumReference,reciprocalR2OpenZmm:openPortMm,receiverDisplacementMm:v.receiverDisplacementMm,railDisplacementMm:v.railDisplacementMm,portResidualMm,relativeNominalMm,absoluteAndRelativeNominalBoundMm,additionalAllowancesMm:Object.fromEntries(allowanceKeys.map(k=>[k,v[k]])),requiredBoundMm,geometryMovementBoundMm:explicitMovementMm,protectedOperationMovementBoundMm:claim.protectedOperationMovementBoundMm,boundReserveMm,conditionalCovered:boundReserveMm.every(x=>x>=0)})
 }
 if(!rows.every(r=>r.conditionalCovered))return held('R2 gross geometry XYZ movement allowance does not cover same-state absolute/differential displacement and all additional allowances',rows)
 if(!rows.every(r=>r.requiredBoundMm.every((x,i)=>x<=claim.protectedOperationMovementBoundMm[i])))return held('Declared full protected forward/reverse operation XYZ bound does not cover every source state and its allowances',rows)
 return {conditionalComparisonCovered:true,reason:null,rows,receipt:sha([reciprocity.receipt,r2.receipts.localGeometryComparison,claim,explicitMovementMm,rows]),actualCorrelatedR2Movement:null,actualFittedR2Accepted:false}
}
export function compileRenewalAssembly({choice=splitBoxChoice,trialList=renewalCapTrials,selectedTrialId='k150-r10000',motionByState={},floorEvidence=null,authoredRenewal=null,disturbance=zeroDisturbanceComparison,eastDifferentialFlexibilityMmPerKn=null,witness=null,capAttachmentChoice={...renewalAnchorageChoice,plateX:[4245,4565]},reciprocalGrid=null,r2Options={},r2MovementBinding=null,previous=null}={}){
 const s=readRenewalActionInputs(),savedFloor=read('court-east-two-head-floor-replay.json'),floor=floorEvidence??savedFloor
 const split=compileSplit(s.split,choice),r2=compileRenewalR2(r2Options)
 const axisSource=readRenewalAxisInputs(),axis=compileRenewalAxis(axisSource,{authoredRenewal:authoredRenewal??axisSource.authoredRenewal,disturbance})
 const measured=axis.measuredCojigSensitivity,otherClosing=measured.gap.additionalCombinedClosingMm
 let reciprocity=null
 if(reciprocalGrid!==null){
  assert(trialList.length===1&&sha(choice)===sha(splitBoxChoice)&&Object.keys(motionByState).length===0,'Reciprocal grid trial requires one exact source frame and its own correlated motions')
  assert(eastDifferentialFlexibilityMmPerKn===null&&disturbance.sharedGridVerticalClosingMm===0,'Do not count grid differential twice')
  reciprocity=compileRenewalReciprocity({trial:trialList[0],compliance:reciprocalGrid.compliance,offsetByState:reciprocalGrid.offsetByState,otherClosingMm:otherClosing})
  motionByState=Object.fromEntries(reciprocity.rows.map(r=>[r.id,[r.imposedWestCapMotionMm.slice(0,6),r.imposedWestCapMotionMm.slice(6)]]))
 }
 const r2Motion=compileR2MovementBinding({reciprocity,r2,claim:r2MovementBinding,explicitMovementMm:r2Options.movementMm??null})
 const coupling=compileRenewalCoupling({choice,trialList,motionByState})
 const floorEvidenceCurrent=checkedFloor(floor,savedFloor,s)&&coupling.models.every(m=>m.rows.every(r=>r.sourceFloorReceiptBound))
 const completeSourceCurrent=floorEvidenceCurrent&&axis.exactSelectedPinGeometryCurrent&&split.nativeCurrent&&r2.sourceCurrent
 const stages=sourceDemandStages(s),designStage=stages.filter(v=>v.R2!==null).sort((a,b)=>a.D-b.D).at(-1)
 const factoredR2=r2.actions.find(v=>v.id===designStage.name+' / west-overhang')
 if(r2.sourceCurrent)assert(factoredR2&&Math.abs(factoredR2.railTransferKn+designStage.R2)<1e-8&&Math.abs(factoredR2.simultaneousR1DownKn-designStage.D)<1e-8,'R2 source stage mismatch')
 const fullTrialId=coupling.models.some(m=>m.trial.id===selectedTrialId)?selectedTrialId:coupling.models[0].trial.id
 const trialRows=coupling.models.map(m=>({id:m.trial.id,trial:m.trial,rows:m.rows.map(r=>{
  const allStages=(reciprocity?[designStage]:stages).map(stage=>jointFinitePhaseLedger(s,split,r.paired,r.frame,stage))
  const design=allStages.find(v=>v.railStage.name===designStage.name)
  const anchorage=compileRenewalAnchorage(r.frame,capAttachmentChoice,s.split,split)
  const work=r.frame.heads.reduce((p,h)=>p+(h.signedSpringWorkKnMm??0),0)
  const budget=work>0&&axis.exactSelectedPinGeometryCurrent?crossGridClosureBudget(coupling.gapFactoredConditionalMm,work,otherClosing,eastDifferentialFlexibilityMmPerKn):null
  return {id:r.id,west:{forcesKn:r.paired.forceOnReceiverKn,conditionalMastMovementMm:r.paired.wholeMastBowPlusTwistMm,movementReserveMm:r.conditionalMovementReserveMm,
    imposedMotionSpecified:r.sourceStateCapMotionSpecified,conditionalNorthFloorReserveMm:r.conditionalFloorReserveMm,centrelineOnlyFloorReserveMm:r.centrelineOnlyFloorReserveMm,sectionSweepMm:r.sectionSweepMm,minimumStemVerticalReserveMm:r.conditionalMinimumStemVerticalReserveMm,southFloorReserveMm:r.conditionalSouthFloorReserveMm,capHeads:r.frame.heads,mastBaseRestraint:r.paired.fixedMastBaseReaction},
   allStages:allStages.map(v=>m.trial.id===fullTrialId?{id:v.id,railStage:v.railStage,localJointWrench:v.localJointWrench,jointWithOpenR2:v.jointWithOpenR2,actualIntegratedHeadActions:null}:{id:v.id,railStage:v.railStage,forceResidualKn:v.localJointWrench.forceResidualKn,momentResidualKnm:v.localJointWrench.momentResidualKnm,openR2:v.jointWithOpenR2?.openR2??null,openR2ResidualKn:v.jointWithOpenR2?.forceResidualKn??null,openR2MomentResidualKnm:v.jointWithOpenR2?.momentResidualKnm??null}),
   factoredStage:m.trial.id===fullTrialId?shortPhase(design):{id:design.id,roofControlIdentity:design.roofControlIdentity,westHeadDemands:design.west.headDemands,eastProjection:design.east.projectedTransfers,localCouple:design.east.localCouple,pinDirectional:design.pinDirectional},
   anchorage:m.trial.id===fullTrialId?anchorage:{receipts:anchorage.receipts,heads:anchorage.heads.map(h=>({id:h.id,totalRodTensionKn:h.centralContactTrial.verticalContact.totalRodTensionKn,totalStripCompressionKn:h.centralContactTrial.verticalContact.totalStripCompressionKn,residualAtCapTop:h.centralContactTrial.residualAtCapTop,residualAtShaft:h.centralContactTrial.residualAtShaft,actualPhysicalFit:false}))},conditionalCrossGridBudget:budget,conditionalMastAndNorthCrossingPositive:r.paired.movementScreenPass&&r.conditionalFloorPass,actualSameStateJointMotion:null,actualRailIndependentlySupported:false}
 })}))
 const selected=trialRows.find(m=>m.id===selectedTrialId)??trialRows[0]
 const receipts={pinElastic:axis.receipts.conditionalElastic,railBudget:axis.receipts.retainedRailBudget,retainedShoeTool:axis.receipts.retainedShoeTool,
  floorGeometry:floor.receipts.geometry,floorLoads:floor.receipts.newFloorActions,r2Boundary:r2.receipts.localGeometryComparison,r2SignedActions:r2.receipts.localSignedActions,capAttachmentGeometry:sha(trialRows[0].rows[0].anchorage.receipts.geometry),capAttachmentWrench:completeSourceCurrent?sha(trialRows.map(m=>m.rows.map(r=>r.anchorage.receipts.conditionalWrench))):null,sourceFrame:coupling.receipts.sourceFrame,
  capModes:completeSourceCurrent?coupling.receipts.capModes:null,axis:axis.receipts.combinedDisturbance,
  jointActionLedger:completeSourceCurrent?sha([s.identity,split.receipts.structural,coupling.receipts.capModes,floor.receipts,r2.receipts,trialRows]):null,
  reciprocalGrid:completeSourceCurrent?reciprocity?.receipt??null:null,r2MovementBinding:completeSourceCurrent?r2Motion.receipt:null,protectedWitnessInput:null,conditionalWitness:null,unrelated:axis.receipts.unrelatedHaunch,actualRenewal:null}
 const external=completeSourceCurrent?{jointActionLedger:receipts.jointActionLedger,coupling:receipts.capModes,axis:receipts.axis,sourceFloor:floor.receipts.geometry,floorLoads:floor.receipts.newFloorActions,r2Boundary:receipts.r2Boundary,r2SignedActions:receipts.r2SignedActions,selectedTrial:sha(selected),...(reciprocity?{reciprocalGrid:reciprocity.receipt}:{}),...(r2Motion.receipt?{r2MovementBinding:r2Motion.receipt}:{})}:null
 const eligible=completeSourceCurrent&&selected.rows.every(v=>v.conditionalMastAndNorthCrossingPositive)&&measured.allConditionalGeometryPositive&&r2.receipts.conditionalEnvelope!==null&&r2Motion.conditionalComparisonCovered&&reciprocity?.conditionalEnvelopePass===true&&selected.rows.every(r=>r.anchorage.heads.every(h=>h.geometry?.nominalFinitePlateAndLocalCoformComparison===true))
 const witnessGeometry=readRenewalWitnessSource().geometry
 const sameFactoredDemandAndClosure=eligible&&witness!==null&&Array.isArray(witness.states)&&reciprocity.rows.every(r=>{
  const w=witness.states.find(v=>v.id===r.id),d=w?.contacts?.railDemandKn,c=w?.closure?.additionalClosingMm
  const west=r.closing.independentPortContributionsMm.slice(0,12).reduce((a,v)=>a+Math.abs(v),0)
  const east=r.closing.independentPortContributionsMm.slice(12,16).reduce((a,v)=>a+Math.abs(v),0)
  return d?.[0]<=designStage.D&&d?.[1]>=designStage.D&&c?.westCapGridCrossCoupling?.[1]>=west&&c?.eastHeadGirderLocal?.[1]>=east&&declaredDisturbanceCovered(w,disturbance,witnessGeometry)
 })
 const checkedWitness=compileRenewalWitness({witness:sameFactoredDemandAndClosure?witness:null,externalReceipts:external})
 const factoredCommon=checkedWitness.states?.every(v=>v.contact?.signedCommonIntervalKn?.[0]<=designStage.D&&v.contact?.signedCommonIntervalKn?.[1]>=designStage.D)
 const totalClosureBound=!!(sameFactoredDemandAndClosure&&factoredCommon&&checkedWitness.conditionalWitnessConsistent&&checkedWitness.states?.slice(0,2).every((v,i)=>v.closure?.totalAdditionalAdverseClosingMm>=reciprocity.rows[i].closing.absoluteClosingBudgetMm))
 const witnessInputsCurrent=completeSourceCurrent&&(!reciprocity||(r2Motion.conditionalComparisonCovered&&r2.receipts.conditionalEnvelope!==null))
 const assemblyWitness=totalClosureBound?checkedWitness:{...checkedWitness,conditionalWitnessConsistent:false,receipts:{...checkedWitness.receipts,protectedWitnessInput:witnessInputsCurrent?checkedWitness.receipts.protectedWitnessInput:null,conditionalWitness:null},reason:reciprocity&&!r2Motion.conditionalComparisonCovered?r2Motion.reason:checkedWitness.reason??'Common signed contact or total closure is not bound to the exact factored reciprocal source stage'}

 receipts.protectedWitnessInput=witnessInputsCurrent?checkedWitness.inputIdentity:null
 receipts.conditionalWitness=totalClosureBound?checkedWitness.receipts.conditionalWitness:null
 return {schema:'str-court-east-two-head-renewal-assembly/1',sourceIdentity:s.identity,floorEvidenceCurrent,completeSourceCurrent,
  sourceFloor:{nativeCaseDigest:floor.nativeCaseDigest,nativeLedgerDigest:floor.nativeLedgerDigest,geometry:floorsummary(floor),duties:floor.duties},
  sourceStandbyGapMm:coupling.gapFactoredConditionalMm,stages,reciprocalFactoredStageOnly:reciprocity!==null,selectedTrialId:selected.id,trialRows,axis,reciprocity,r2,r2MovementBinding:r2Motion,
  crossGridClosureScope:'PSD bound applies to one specified west wrench and conjugate east rail-to-shoe differential compliance (equal/opposite unit-force port), not absolute settlement. All other closing terms jointly debit SAME residual gap, no cancellation. Actual coupled grid and wall/roof/thermal field are missing.',
  conditionalSelectedStateEnvelopeEligible:eligible,conditionalWitnessBoundToSameFactoredActions:!!totalClosureBound,trialRowsAreCurrentLocalSourceComparisons:completeSourceCurrent,trialRowsAreNotChangedFloorTransfer:!completeSourceCurrent,conditionalWitness:assemblyWitness,receipts,
  previousEvidence:previous?Object.entries(receipts).map(([stage,v])=>({stage,disposition:v===null&&previous[stage]===null?'never-credited':sha(v)===sha(previous[stage])?'preserved':'withdrawn-stale'})):[],
  actualFullHouseRerunForReauthoredFloor:false,actualWallDiaphragmAndGravityState:null,actualThermalField:null,actualEastR2Continuity:null,
  actualCapAndFoundationResistance:null,actualCapRodCoJigAndInstallation:null,actualRailIndependentSupport:false,actualFittedRenewalAccepted:false,actualReleaseAuthority:false,carrierLockEngaged:true,pinReleaseAllowed:false,physicalAcceptance:false}
}
function floorsummary(floor){const g=floor.geometry;return {newGapMm:g.newGapMm,neck:g.neck,panels:g.panels,closure:g.closure,newStrip:g.newStrip,nativeSettingReserveMm:g.reserve.neckFloorMm}}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=compileRenewalAssembly(),out=JSON.stringify(result,null,2)+'\n',target=new URL('court-east-two-head-renewal-assembly-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(target,out)
 else if(process.argv.includes('--check'))assert.equal(readFileSync(target,'utf8'),out,'Stale renewal assembly')
 else console.log(out)
}
