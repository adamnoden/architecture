/** Conditional 17-port reciprocal compliance trial for the source-bound
 * simultaneous west receiver and east local rail first-span action. Each
 * generalized displacement is mm; rotation coordinates are 1000 theta,
 * with paired generalized force numerically equal to moment in kNm.
 * No actual cross-grid law, R2 support or foundation capability is inferred. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {compileRenewalCoupling} from './court-east-two-head-renewal-coupling.mjs'
import {readRenewalActionInputs,sourceDemandStages,eastProjection,jointFinitePhaseLedger} from './court-east-two-head-renewal-actions.mjs'
import {compileSplit,splitBoxChoice} from './court-east-two-head-split.mjs'

export const renewalReciprocalPorts=Object.freeze([
 ...['P28','P29'].flatMap(id=>['X','Y','Z','Rx','Ry','Rz'].map(mode=>id+mode)),
 'P36Z','P37-relocatedZ','P37-relocatedMy','R2-openZ','rail-seat-relative-closing'
])
const N=17,W=12
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const mul=(m,v)=>m.map(r=>dot(r,v))
const sum=(a,b)=>a.map((v,i)=>v+b[i])
const maxabs=a=>Math.max(...a.map(Math.abs))
const finite=Number.isFinite
const vec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(finite)
const positive=v=>finite(v)&&v>0
function trialDiagonal(trial){
 assert(trial&&typeof trial.id==='string'&&trial.id.length&&[trial.translationKnPerMm,trial.rotationKnmPerRad].every(v=>vec(v,3)&&v.every(positive)),'A finite six-mode trial is required')
 // Moment [kNm] is generalized kN at rotational displacement 1000 theta [mm].
 return Array.from({length:2},()=>[...trial.translationKnPerMm.map(k=>1/k),...trial.rotationKnmPerRad.map(r=>1000/r)]).flat()
}
export function validateRenewalReciprocity(trial,C){
 const diagonal=trialDiagonal(trial)
 assert(Array.isArray(C)&&C.length===N&&C.every(r=>vec(r,N)),'Need explicit finite 17×17 compliance')
 assert(C.every((row,i)=>row[i]>0&&row.every((v,j)=>v===C[j][i])),'Nonreciprocal or nonpositive compliance')
 // This FE has independent springs; a general west-west off-diagonal law
 // is a separate required solver extension, not a silently diagonalised Cww.
 for(let i=0;i<W;i++)for(let j=0;j<W;j++)
  assert(i===j?Math.abs(C[i][i]-diagonal[i])<=1e-12*diagonal[i]:C[i][j]===0,'West-west block differs from represented independent spring law')
 // Dimensionless correlation Cholesky tests every port, including the
 // zero-force observation port. A marginal/numerically singular trial is
 // rejected rather than extrapolating unbounded support flexibility.
 const A=C.map((r,i)=>r.map((v,j)=>v/Math.sqrt(C[i][i])/Math.sqrt(C[j][j])))
 const L=Array.from({length:N},()=>Array(N).fill(0))
 const pivots=[]
 for(let i=0;i<N;i++)for(let j=0;j<=i;j++){
  let t=A[i][j]
  for(let k=0;k<j;k++)t-=L[i][k]*L[j][k]
  if(i===j){assert(t>1e-12,'Compliance is indefinite or numerically singular');pivots.push(t);L[i][j]=Math.sqrt(t)}
  else L[i][j]=t/L[j][j]
 }
 return {normalizedCholeskyMinimumPivot:Math.min(...pivots),westDiagonalMmPerKn:diagonal,westWestOffDiagonalRepresented:false}
}
export function compileRenewalReciprocity({trial,compliance:C,offsetByState,otherClosingMm}={}){
 const validation=validateRenewalReciprocity(trial,C)
 assert(finite(otherClosingMm)&&otherClosingMm>=0,'Need explicit nonnegative additional closing/error budget')
 const s=readRenewalActionInputs(),split=compileSplit(s.split,splitBoxChoice),ids=s.split.loaded.cases.map(c=>c.id)
 assert(split.nativeCurrent&&split.receipts.structural&&JSON.stringify(split.headIds)===JSON.stringify(['P28','P29']),'Changed receiver source')
 assert(offsetByState&&Object.keys(offsetByState).length===ids.length&&ids.every(id=>Object.hasOwn(offsetByState,id)&&vec(offsetByState[id],N)),'Provide explicit normalized offsets in both source states')
 const stage=sourceDemandStages(s).filter(v=>v.R2!==null).sort((a,b)=>a.D-b.D).at(-1)
 const east=eastProjection(s,stage.D)
 assert(east.projectedTransfers.length===2&&east.projectedTransfers[0].id==='P36'&&east.projectedTransfers[1].id==='P37-relocated projection','Changed east source')
 assert(east.projectedTransfers.every(v=>v.forceKn.slice(0,2).every(x=>x===0))&&east.localCouple.momentKnm[0]===0&&east.localCouple.momentKnm[2]===0,'Additional east mode required')
 const eastForce=[...east.projectedTransfers.map(v=>v.forceKn[2]),east.localCouple.momentKnm[1],-stage.R2,0]
 // East forces are fixed source comparison demands, not a solved actual
 // east stiffness/contact or R2 continuity. Reciprocal Cwe applies their
 // offsets simultaneously to both independent west cap ports.
 const eastMoves=C.slice(0,W).map(r=>dot(r.slice(W),eastForce))
 assert(vec(eastMoves,W),'Nonfinite east-induced west movement')
 const westMotionByState=Object.fromEntries(ids.map(id=>{
  const u=sum(offsetByState[id].slice(0,W),eastMoves)
  return [id,[u.slice(0,6),u.slice(6)]]
 }))
 const coupling=compileRenewalCoupling({trialList:[trial],motionByState:westMotionByState})
 const gap=coupling.gapFactoredConditionalMm
 const rows=coupling.models[0].rows.map(r=>{
  const phase=jointFinitePhaseLedger(s,split,r.paired,r.frame,stage)
  const westForce=r.frame.heads.flatMap(h=>[...h.reactionOnFrameKn,...h.momentAtShaftKnm].map(v=>-v))
  const force=[...westForce,...eastForce]
  const generalizedMotion=sum(mul(C,force),offsetByState[r.id])
  assert(vec(force,N)&&vec(generalizedMotion,N),'Nonfinite reciprocal response')
  const recoveredCap=r.frame.heads.flatMap(h=>h.capMotionGeneralizedMm)
  const residual=recoveredCap.map((v,i)=>v-generalizedMotion[i])
  assert(maxabs(residual)<1e-6,'Reciprocal compliance does not reproduce actual finite frame spring motion')
  const contributions=C[N-1].map((v,i)=>v*force[i]),offset=offsetByState[r.id][N-1]
  const signedClosingMm=generalizedMotion[N-1]
  const westClosing=contributions.slice(0,W).reduce((a,b)=>a+b,0)
  const eastClosing=contributions.slice(W,N-1).reduce((a,b)=>a+b,0)
  const absolutePortClosingMm=contributions.reduce((a,b)=>a+Math.abs(b),0)+Math.abs(offset)
  const absoluteClosingBudgetMm=absolutePortClosingMm+otherClosingMm
  assert(finite(absoluteClosingBudgetMm),'Nonfinite closing/error budget')
  const remainingGapMm=gap-absoluteClosingBudgetMm
  return {id:r.id,forceKnNormalized:force,capShaftForcesKnNormalized:westForce,eastForceKnNormalized:eastForce,
   eastInducedWestOffsetMm:eastMoves,imposedWestCapMotionMm:westMotionByState[r.id].flat(),
   reciprocalGeneralizedMotionMm:generalizedMotion,finiteFrameCapMotionMm:recoveredCap,capMotionResidualMm:residual,
   capShaftDemands:phase.west.headDemands,westMastGuideForcesKn:r.paired.forceOnReceiverKn,
   westMastMovementMm:r.paired.wholeMastBowPlusTwistMm,westMastReserveMm:r.conditionalMovementReserveMm,
   northCrossingReserveMm:r.conditionalFloorReserveMm,conditionalMastAndCrossingPass:r.paired.movementScreenPass&&r.conditionalFloorPass,
   jointWrenchResidual:{forceKn:phase.jointWithOpenR2.forceResidualKn,momentKnm:phase.jointWithOpenR2.momentResidualKnm},
   closing:{positiveMeansClosure:true,signedClosingMm,westClosingMm:westClosing,eastClosingMm:eastClosing,offsetClosingMm:offset,independentPortContributionsMm:contributions,
    otherClosingMm,absolutePortClosingMm,absoluteClosingBudgetMm,availableStandbyGapMm:gap,remainingGapMm,strictConditionalPass:remainingGapMm>0,actualMeasuredGap:null},
   actualCapResistance:null,actualR2Support:null,actualWholeHouseResponse:null,actualRailIndependentlySupported:false,actualReleaseAuthority:false}
 })
 return {schema:'str-court-east-two-head-renewal-reciprocity/1',ports:renewalReciprocalPorts,sourceIdentity:s.identity,trial,
  complianceMmPerKnNormalized:C,offsetByStateMmNormalized:offsetByState,validation,eastFactoredSourceStage:stage,rows,
  conditionalEnvelopePass:rows.every(r=>r.conditionalMastAndCrossingPass&&r.closing.strictConditionalPass),
  receipt:sha([s.identity,split.receipts.structural,coupling.receipts.capModes,trial,C,offsetByState,otherClosingMm,rows]),
  scope:'Explicit conditional SPD 17-mode linear compliance with represented independent west-west block. Prescribed factored east first-span force vector; relative observation port force zero. Absolute component closure budget includes additional closing/error once; no unknown cancellation.',
  actualCompliance:null,actualOffsets:null,actualThermalAndWallRoofGridMotion:null,actualR2Support:null,actualCapAndFoundationResistance:null,
  actualRailIndependentlySupported:false,actualFittedRenewalAccepted:false,actualReleaseAuthority:false,carrierLockEngaged:true,physicalAcceptance:false}
}
