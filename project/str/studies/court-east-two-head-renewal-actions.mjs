/** Local same-phase west-guide/east-rail ledger. No actual combined state,
 * no old P30 force, no unrelated foundation extremes, no installed resistance. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readSplitInputs,compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'
import {readPinLoadedSource,railBudget,comparePinStock} from './court-east-pin-loaded.mjs'
import {coupleMastRows,headPairFlexibility} from './court-east-receiver-coupled-adverse.mjs'
import {recoverSplitFootForces} from './court-east-two-head-split-adverse.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const sha=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const zero=()=>[0,0,0],near=(a,b,e=1e-6)=>Math.abs(a-b)<e,finite=Number.isFinite
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,k)=>a.map(v=>v*k)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const trans=(p,f,origin)=>scale(cross(sub(p,origin),f),.001)
const sum=vectors=>vectors.reduce((a,b)=>add(a,b),zero())
const close0=v=>v.every(x=>near(x,0))
export function wrench(items,o){return {forceKn:sum(items.map(a=>a.forceKn)),momentKnm:sum(items.map(a=>add(trans(a.atMm,a.forceKn,o),a.momentKnm??zero())))}}

export function readRenewalActionInputs(){
 const split=readSplitInputs(),p=readPinLoadedSource(),pin=read('court-east-pin-loaded-replay.json'),restraint=read('court-east-restraint-replay.json')
 assert.equal(pin.sourceIdentity,p.identity,'Stale pin source')
 assert.equal(pin.sourceEvidence.loadedCollector,sha(split.loaded),'Changed loaded roof source')
 const demands=railBudget(p),prior=pin.comparisons.find(v=>v.choice.id===pin.selectedComparativeStockId)
 assert(prior,'No retained conditional fitted pin')
 const selected=comparePinStock(p,demands,prior.choice)
 assert.equal(sha(selected),sha(prior),'Stale fitted pin for selected trial')
 assert.equal(sha(demands),sha(pin.demands),'Stale conditional rail demands')
 assert.equal(sha(p.loadedCollector),sha(split.loaded),'Mismatched west/east authored source')
 const body={split,pinSourceIdentity:p.identity,pinReceipts:pin.receipts,demands,selected,host:p.host,restraint,
  lockedWitness:pin.lockedWitness,priorSignedHostControls:pin.signedHost.rows.map(r=>({signedControlId:r.signedControlId,controlIdentity:r.controlIdentity,conditionalAction:r.conditionalAction,head:r.head,directP36DownKn:r.directP36DownKn,transferredP37ProjectionDownKn:r.transferredP37ProjectionDownKn,unresolvedLocalGirderMomentKnm:r.unresolvedLocalGirderMomentKnm})),
  accessReceipt:read('court-east-two-head-access-replay.json').receipts}
 return {...body,identity:sha(body)}
}
export function sourceDemandStages(s){
 return [{name:'bare represented local rail',D:s.demands.localDeadComparison.leftDownKn,R2:s.demands.localDeadComparison.rightDownKn},
 ...s.demands.demandEnvelopes.map(r=>({name:r.stage,D:r.firstDownWithLocalBareRailKn,R2:r.secondDownWithLocalBareRailKn})),
 {name:'unit reverse geometry only',D:-1,R2:null}]
}
/** The first-span point + distributed bare rail reference closes at both
 * R1 and R2; R2 is a distinct station, not an upward R1 test. Its actual
 * support and lower path remain unknown. */
export function firstSpanConditionalWrench(s,stage){
 assert(sourceDemandStages(s).some(c=>sha(c)===sha(stage)),'Unknown rail demand state')
 if(stage.R2===null)return {actualComplementaryReaction:null,scope:'Signed unit R1 geometry test only, not a whole rail-span action.'}
 const {rail,localDeadComparison:dead}=s.demands,caseRow=s.demands.demandEnvelopes.find(v=>v.stage===stage.name)
 const [x0,x1]=rail.movementSupportStationsMm,A=s.host.railAt
 assert.equal(x0,A[0],'Changed first rail station')
 const at=x=>[x,A[1],A[2]+(x-x0)*rail.grade]
 const applied=[{id:'represented local bare rail steel',atMm:at(dead.centroidXmm),forceKn:[0,0,-dead.weightKn*(caseRow?.permanentFactor??1)]}]
 if(caseRow)applied.push({id:'conditional entire design-budget point',atMm:at(caseRow.westOverhang.atXmm),forceKn:[0,0,-caseRow.pointBudgetKn]})
 const transfer=[{id:'R1',atMm:A,forceKn:[0,0,-stage.D]},{id:'R2',atMm:at(x1),forceKn:[0,0,-stage.R2]}]
 const a=wrench(applied,A),b=wrench(transfer,A),forceResidualKn=sub(a.forceKn,b.forceKn),momentResidualKnm=sub(a.momentKnm,b.momentKnm)
 assert(close0(forceResidualKn)&&close0(momentResidualKnm),'Conditional first-span wrench not conserved')
 return {applied,transfer,forceResidualKn,momentResidualKnm,conditionalR2UpwardDemandKn:Math.max(0,-stage.R2),sourceGradeGravityAlongRailCharacteristicKn:rail.gradeGravityAlongRailKnAtPointBudget,
  actualR2CaptureAndLoadPath:null,actualLongitudinalDrawAndRestraint:null,actualRailContinuity:null}
}
/** Incremental R1, not reinstating any P30 or old entire lower-control
 * reaction. Relocated P37 node lies on a proposed common cap, never a
 * verified isolated P37 shaft reaction. */
export function eastProjection(s,D){
 assert(finite(D)&&D!==0,'Need signed nonzero rail demand')
 const h=s.host,g=s.split.grid.heads.find(x=>x.id==='P36'),old=s.split.grid.heads.find(x=>x.id==='P37'),r=s.restraint
 const p37=r.candidate.receiver.headCentreXYMm,z=g.capZ[1],A=h.railAt,origin=[...g.xy,z]
 assert(g.siteResistance===null&&old.siteResistance===null&&r.candidate.receiver.commonCapUnion===true,'Changed candidate foundation')
 const B=(A[1]-g.xy[1])/(p37[1]-g.xy[1]);assert(B>0&&B<1)
 const applied=[{id:'north-rail-R1',atMm:A,forceKn:[0,0,-D]}]
 const transfer=[{id:'P36',atMm:[...g.xy,z],forceKn:[0,0,-D*(1-B)]},
  {id:'P37-relocated projection',atMm:[...p37,z],forceKn:[0,0,-D*B]}]
 const wa=wrench(applied,origin),wt=wrench(transfer,origin),residualCoupleKnm=sub(wa.momentKnm,wt.momentKnm)
 const capCouple={id:'unresolved transverse local girder/cap couple',atMm:[...p37,z],forceKn:zero(),momentKnm:residualCoupleKnm}
 const now=wrench([...transfer,capCouple],origin)
 assert(close0(sub(wa.forceKn,now.forceKn))&&close0(sub(wa.momentKnm,now.momentKnm)),'East incremental wrench fails')
 const reference=h.contactChecks.find(x=>x.railDownKn===Math.sign(D));assert(reference,'No active direction')
 const Y=h.candidate.centre[1],rodY=(reference.activeRodRowYmm-Y)/1000,patchY=(reference.activeStripXYZXYZMm[1]+reference.activeStripXYZXYZMm[4]-2*Y)/2000
 const F=-D,M=(A[1]-Y)*F/1000,T=(-M+patchY*F)/(rodY-patchY),C=T+F
 assert(T>0&&C>0&&near(F+T-C,0)&&near(M+rodY*T-patchY*C,0),'East anchored partial contact lost')
 const contact={forceOnRailHostKn:F,eccentricMomentXKnm:M,activeRodRowYmm:reference.activeRodRowYmm,activeStripXYZXYZMm:reference.activeStripXYZXYZMm,rowTensionKn:T,eachRodTensionKn:T/2,
  stripCompressionKn:C,stripPressureComparisonMpa:1000*C/reference.nominalStripAreaMm2,forceResidualKn:F+T-C,momentResidualKnm:M+rodY*T-patchY*C,actualAnchorWeldAndGirderResistance:null}
 return {downKn:D,railAtMm:A,p36ActualDatum:g.xy,p37ExistingDatum:old.xy,p37RelocatedDatum:p37,p37RelocatedNotAdopted:true,
  fractionToP36:1-B,fractionToRelocatedNode:B,projectedTransfers:transfer,localCouple:capCouple,commonCapUnionRequired:true,
  commonCapUnionAreaMm2:r.checks.receiver.capUnionAreaMm2,actualCapContinuityAccepted:false,forceResidualKn:sub(wa.forceKn,now.forceKn),momentResidualKnm:sub(wa.momentKnm,now.momentKnm),
  anchorPartialContact:contact,actualEastHeadReaction:null,actualTransverseMomentDistribution:null,siteResistance:null}
}

export function westActions(s,split,paired){
 const recovered=recoverSplitFootForces(split,paired.forceOnReceiverKn)
 return footDemandLedger(s,split,paired,recovered.headForces,'fixed-foot elastic recovery only')
}
function footDemandLedger(s,split,paired,headForces,sourceMode){
 const foundation=s.split.grid.heads
 assert.deepEqual(headForces.map(h=>h.id),split.headIds,'Changed two-head source')
 const fixed=split.nodes.filter(n=>n.fixed)
 assert.equal(headForces.flatMap(h=>h.footReactions).length,fixed.length,'Changed number of retained feet')
 for(const h of headForces){
  const g=foundation.find(v=>v.id===h.id),expected=fixed.filter(n=>n.point[1]===g.xy[1])
  assert.deepEqual(h.footReactions.map(f=>f.at),expected.map(n=>n.point),'Changed exact foot coordinates')
  assert(close0(sub(sum(h.footReactions.map(f=>f.reactionKn)),h.reactionKn)),'Inconsistent cap force')
 }
 const feet=headForces.flatMap(h=>h.footReactions.map(f=>({id:h.id,atMm:f.at,forceKn:scale(f.reactionKn,-1)})))
 const origin=[...foundation.find(h=>h.id===split.headIds[0]).xy,s.split.guide.baseZ]
 const sourceRows=split.guideLoads.map((p,i)=>({id:'guide-'+i,atMm:[...split.loadPointXyMm,p.positions[0][2]],forceKn:[0,paired.forceOnReceiverKn[i],0]}))
 const gravity=split.weights.map(w=>({id:'bare-steel',atMm:[...w.pointMm,origin[2]],forceKn:[0,0,-w.weightKn]}))
 const applied=wrench([...sourceRows,...gravity],origin),supported=wrench(feet,origin)
 assert(close0(sub(applied.forceKn,supported.forceKn))&&close0(sub(applied.momentKnm,supported.momentKnm)),'West fixed foot demand wrench fails')
 const heads=headForces.map(h=>{
  const g=foundation.find(v=>v.id===h.id),onCap=feet.filter(f=>f.id===h.id)
  return {id:h.id,capAxisMm:[...g.xy,g.capZ[1]],shaftAxisMm:[...g.xy,g.capZ[0]],netDemand:wrench(onCap,[...g.xy,g.capZ[1]]),
   shaftDemand:wrench(onCap,[...g.xy,g.capZ[0]]),individualFootTensionKn:onCap.reduce((v,f)=>v+Math.max(0,f.forceKn[2]),0),netTensionKn:Math.max(0,-h.reactionKn[2]),actualFootAnchorAndCapResistance:null,siteResistance:null}
 })
 return {sourceMode,headDemands:heads,transferFeet:feet,appliedLocalForces:[...sourceRows,...gravity],forceResidualKn:sub(applied.forceKn,supported.forceKn),
  momentResidualKnm:sub(applied.momentKnm,supported.momentKnm),actualLocalCapRotationAndShearAccepted:false}
}
/** Signed translated and rotated cap FE response. Accept only its exact
 * foot positions and reaction-on-frame convention; audit net force, top and
 * shaft moments and whole west-frame external wrench independently. No
 * superposition of the old fixed-foot reaction map into these finite trials. */
export function finiteWestActions(s,split,paired,frame){
 assert(frame?.heads?.length===2&&close0(frame.forceResidualKn)&&frame.momentResidualKnm.every(v=>near(v,0,1e-5)),'Missing balanced transformed frame')
 const heads=frame.heads.map(h=>({id:h.id,reactionKn:h.reactionOnFrameKn,footReactions:h.feet.map(f=>({at:f.at,reactionKn:f.reactionKn}))}))
 const r=footDemandLedger(s,split,paired,heads,'transformed finite cap trial, exact spatial foot force recovery')
 for(const [i,h] of frame.heads.entries()){
  const d=r.headDemands[i]
  assert.deepEqual(h.shaftOriginMm,d.shaftAxisMm,'Changed shaft datum')
  assert(close0(add(h.momentAtCapTopKnm,d.netDemand.momentKnm))&&close0(add(h.momentAtShaftKnm,d.shaftDemand.momentKnm)),'Transformed cap moment mismatch')
  d.transformedCapMotionGeneralizedMm=h.capMotionGeneralizedMm
  d.transformedImposedGridMotionGeneralizedMm=h.imposedGridMotionGeneralizedMm
  d.transformedRelativeSpringMotionMm=h.relativeSpringMotionMm
  d.transformedSpringWorkKnMm=h.signedSpringWorkKnMm
 }
 return r
}
/** Actual gap is not absolute settlement. Derive per-axis strict sensitivity
 * bounds, never credit unknown cancellation or infer measured head stiffness.
 * Optional trial is a bounded, independent absolute sensitivity comparison. */
export function directionalPin(s,D,Q,differential=null){
 assert(finite(D)&&D!==0&&Q?.length===2&&Q.every(finite),'Missing signed load vector')
 const c=s.selected,[L,R]=c.spacerGeometry.cheekYmm,Y=c.spacerGeometry.sleeveYmm
 const tMin=(Y[0]-L[1])/(R[1]-L[1]),tMax=(Y[1]-L[0])/(R[0]-L[0])
 assert(tMin>0&&tMax<1&&tMin<tMax,'No two-cheek finite direction contact')
 const f=Math.abs(D),range=[tMin*f,tMax*f],bearingY=[...c.bearingPlaneBounds.nominalCentres]
 const y=(Y[0]+Y[1])/2,share=(y-bearingY[0])/(bearingY[1]-bearingY[0]),left=f*(1-share),right=f*share
 const balance={railMagnitudeKn:f,cheekMagnitudesKn:[left,right],reactionDirection:D>0?'lower cheek/upper sleeve contact':'upper cheek/lower sleeve contact',
  sleeveYmm:y,cheekYmm:bearingY,forceResidualKn:f-left-right,momentResidualKnm:(f*y-left*bearingY[0]-right*bearingY[1])/1000}
 assert(near(balance.forceResidualKn,0)&&near(balance.momentResidualKnm,0),'Pin directional balance fails')
 const local=c.rows.find(r=>near(r.loadKn,D)),g=local?.limits.remainingAfterNarrowStripSensitivityMm??null
 const coefficients=[...Q,D].map(Math.abs),strictBound=g===null?null:{gapMm:g,oneAtATimeMmPerKn:coefficients.map(v=>v?g/v:null),
  equalIndependentCoefficientBoundMmPerKn:g/coefficients.reduce((x,v)=>x+v,0),oneAtATimeEastDifferentialStiffnessKnPerMm:D/g,conditionalOnly:true}
 let gapTrial=null
 if(differential!==null){
  const {mmPerKn,otherMovementAndErrorMm}=differential
  assert(mmPerKn?.length===3&&mmPerKn.every(finite)&&finite(otherMovementAndErrorMm)&&otherMovementAndErrorMm>=0,'Incomplete differential uncertainty trial')
  if(g!==null){
   const budget=coefficients.reduce((v,a,i)=>v+a*Math.abs(mmPerKn[i]),otherMovementAndErrorMm)
   gapTrial={budgetMm:budget,strictRemainingMm:g-budget,strictComparisonPass:budget<g}
  }
 }
 return {direction:D>0?'positive downward conditional':'unit reverse geometry only',rightCheekShareBounds:[tMin,tMax],eachCheekForceBoundsKn:range,
  constructiveNominalBalance:balance,unqualifiedReversalTravelMm:c.assemblyMotion.freeFullSignedReversalMm,measuredAxisDifferenceTrialMm:c.fitAxis.maximumMeasuredTrialDifferenceMm,
  remainingAxisTrialReserveMm:c.fitAxis.measuredTrialEdgeReserveMm,strictBound,trialDifferential:gapTrial,actualRailContactAndMomentWitness:null,actualDifferentialResponse:null,actualReleaseAuthority:false}
}
/** Recompute fixed-foot action recovery for new Q only; generalized local
 * cap-mode effects on Q can be supplied by the caller. Actual local foot
 * redistribution caused by flexible individual feet is not represented. */
export function jointSamePhaseLedger(s,split,paired,stage,differential=null){
 return joinPhase(s,split,paired,stage,differential,westActions(s,split,paired))
}
export function jointFinitePhaseLedger(s,split,paired,frame,stage,differential=null){
 return joinPhase(s,split,paired,stage,differential,finiteWestActions(s,split,paired,frame))
}
function joinPhase(s,split,paired,stage,differential,w){
 const l=s.split.loaded.cases.find(c=>c.id===paired.id),control=l?.control
 assert(control&&control.id===paired.id+'-strict-interior','Mismatch in signed roof source phase')
 assert.deepEqual(l.header.find(v=>v.id==='portal-court/west').root,paired.rootLoad,'Changed roof root')
 assert(sourceDemandStages(s).some(c=>sha(c)===sha(stage)),'Unknown rail demand state')
 const ledger=eastProjection(s,stage.D)
 const old=s.priorSignedHostControls.find(c=>c.signedControlId===control.id&&near(c.conditionalAction.downKn,stage.D))
 if(old){
  assert.equal(old.controlIdentity,sha(control),'Changed rail roof case identity')
  assert(near(old.directP36DownKn,-ledger.projectedTransfers[0].forceKn[2])&&near(old.transferredP37ProjectionDownKn,-ledger.projectedTransfers[1].forceKn[2]))
  assert(close0(sub(old.unresolvedLocalGirderMomentKnm,ledger.localCouple.momentKnm)),'Changed incremental girder moment')
 }
 const origin=ledger.projectedTransfers[0].atMm,railForce={id:'rail R1',atMm:ledger.railAtMm,forceKn:[0,0,-stage.D]}
 const applied=wrench([...w.appliedLocalForces,railForce],origin),transferred=wrench([...w.transferFeet,...ledger.projectedTransfers,ledger.localCouple],origin)
 assert(close0(sub(applied.forceKn,transferred.forceKn))&&close0(sub(applied.momentKnm,transferred.momentKnm)),'Local joint force/moment not conserved')
 const span=firstSpanConditionalWrench(s,stage)
 let jointWithOpenR2=null
 if(stage.R2!==null){
  // At the R2 rail point the remaining support path is an explicitly open
  // boundary. Its correctly signed force closes this local first-span ledger,
  // without assigning it to a cap or borrowing its resistance.
  const a=wrench([...w.appliedLocalForces,...span.applied],origin),
   b=wrench([...w.transferFeet,...ledger.projectedTransfers,ledger.localCouple,span.transfer[1]],origin)
  const forceResidualKn=sub(a.forceKn,b.forceKn),momentResidualKnm=sub(a.momentKnm,b.momentKnm)
  assert(close0(forceResidualKn)&&close0(momentResidualKnm),'Joint including open R2 span balance fails')
  jointWithOpenR2={originMm:origin,applied:a,transferred:b,forceResidualKn,momentResidualKnm,openR2:span.transfer[1],
   actualR2SupportAndGroundPath:null,actualWholeHouseWrenchAccepted:false}
 }
 return {id:control.id+'/'+stage.name,roofSourceId:control.id,roofSourceIdentity:control.sourceIdentity,roofControlIdentity:sha(control),
  railStage:stage,westGuideForcesKn:paired.forceOnReceiverKn,westMastMovementMm:paired.wholeMastBowPlusTwistMm,westMastMovementScreen:paired.movementScreenPass,
  west:w,east:ledger,pinDirectional:directionalPin(s,stage.D,paired.forceOnReceiverKn,differential),
  actualSimultaneousRoofRailAction:null,sourceEastRoofRootHeld:l.header.find(v=>v.id==='portal-court/east').root,
  sourceNativeControlItemsNotAdded:control.actions,sourceUnresolvedLowerWrenchKnKnm:l.physicalResidualAtLowerGridKnKnm,
  complementaryR2Xmm:s.demands.rail.movementSupportStationsMm[1],complementaryR2DownKn:stage.R2,firstSpanConditionalWrench:span,jointWithOpenR2,
  localJointWrench:{originMm:origin,applied,transferred,forceResidualKn:sub(applied.forceKn,transferred.forceKn),momentResidualKnm:sub(applied.momentKnm,transferred.momentKnm)},
  allOtherWallRoofFloorGridActionsAndMassHeld:true,actualIntegratedHeadActions:null}
}

export const defaultRenewalTrial={headStiffnessKnPerMm:100,differential:null}
export function compileRenewalActions(source=null,options={}){
 const current=readRenewalActionInputs()
 if(source!==null){
  const {identity,...body}=source;assert.equal(identity,sha(body),'Stale joint rail source identity')
  assert.equal(identity,current.identity,'Unreviewed joint rail baseline override')
 }else source=current
 const {identity}=source
 const {native=source.split.native,choice=splitBoxChoice,trial=defaultRenewalTrial,previous=null}=options
 const s=source,split=compileSplit(s.split,choice,native),k=trial.headStiffnessKnPerMm
 assert(k===null||finite(k)&&k>0,'Invalid optional finite head trial')
 const prior=s.split.guide,loaded=s.split.loaded,grid=s.split.grid,foundation=s.split.foundation,rowsZ=prior.rows[0].rowZMm
 const receipts={railBudget:s.pinReceipts.railBudget,pinElastic:s.pinReceipts.pinElastic,unrelated:split.receipts.unrelated,
  westGeometry:split.receipts.geometry,westStructural:split.receipts.structural,jointActionLedger:null,protectedRelease:null}
 let result=null
 if(split.nativeCurrent){
  const pitch=grid.heads.find(x=>x.id==='P29').xy[1]-grid.heads.find(x=>x.id==='P28').xy[1],G=split.gravity.heads.map(h=>h.reactionKn[2])
  const bias=k===null?0:(G[1]-G[0])/(k*pitch),base=headPairFlexibility(rowsZ,prior.baseZ,pitch,[k,k],k===null?null:2*k)
  const baseline=add(split.gravity.guideDisplacementMm,rowsZ.map(z=>(z-prior.baseZ)*bias))
  const coupled=coupleMastRows({prior,loaded,grid,foundation,nativeStock:s.split.native.stock},{
    receiverComplianceMmPerKn:split.receiverComplianceMmPerKn,linkComplianceMmPerKn:split.link.lateralComplianceMmPerKn,baseComplianceMmPerKn:base,
    receiverFreeDisplacementMm:baseline,headIds:split.headIds,weights:split.weights,loadPointXyMm:split.loadPointXyMm})
  const cases=sourceDemandStages(s).flatMap(stage=>coupled.rows.map(paired=>jointSamePhaseLedger(s,split,paired,stage,trial.differential)))
  result={headBaseComparisonMmPerKn:base,cases,zeroCrossGridTrialOnly:true,actualCrossGridCompliance:null,actualShoeDifferentialCompliance:null,
   scope:'Local conditional overlay uses the matched signed roof phase and a separate rail budget parameter. Cross-grid flexibility is UNKNOWN, not measured zero; this is the decoupled comparison only. Generalized cap-mode solver may call jointSamePhaseLedger for its newly coupled Q.'}
  receipts.jointActionLedger=sha([identity,split.receipts.structural,trial,result])
 }
 return {schema:'str-court-east-two-head-renewal-actions/1',sourceIdentity:identity,nativeCurrent:split.nativeCurrent,trial,conditionalLedger:result,receipts,
  previousEvidence:previous?Object.keys(receipts).map(stage=>({stage,state:receipts[stage]!==null&&receipts[stage]===previous[stage]?'retained':'withdrawn'})):null,
  requiredActualSameState:['Bind concurrent actual roof / wall / floor and signed rail force, longitudinal draw, restraint and wet/empty takeoff, plus R2 and all other support reactions.',
   'Measure actual coupled support flexibility and differential rail/standby shoe closure, including connecting grid, cap/shaft slip and rotation, return/ledge and thermal/setting/error. Common settlement alone is not gap closure.',
   'Resolve relocated P37 common cap and coordinate real developed footing/anchor/shear/moment path, with P36 and all surrounding floor/grid actions.',
   'Prove both cheek contacts and sleeve carry same resultant and moments, complete standby gap positive over entire locked state, no reversal through free play.'],
  lockedSourceWitness:s.lockedWitness,actualSameState:null,actualFoundationResistance:null,actualRailIndependentSupport:false,actualReleaseAuthority:false,physicalAcceptance:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(compileRenewalActions(),null,2))
