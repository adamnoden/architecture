/** G124 actual retained rail-axis / release-envelope comparison.
 * The separate west two-head receiver cannot qualify the east pin. This
 * computes finite 3D geometry and one combined conditional disturbance
 * budget; no guessed thermal coefficient, measured witness, or site spring.
 */
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {readPinLoadedSource,railBudget,comparePinStock,pinChoices} from './court-east-pin-loaded.mjs'
import {readRailRenewalSources,compileRailRenewal} from './court-east-rail-renewal.mjs'
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const near=(a,b)=>Math.abs(a-b)<1e-7
const finite=v=>typeof v==='number'&&Number.isFinite(v)
const pos=v=>finite(v)&&v>0
const allPositive=a=>a.every(pos)
const bound=(fn,hi)=>{
 if(!fn(0))return 0
 if(fn(hi))return hi
 let lo=0
 for(let i=0;i<75;i++){const m=(lo+hi)/2;if(fn(m))lo=m;else hi=m}
 return lo
}
export function readRenewalAxisInputs(){
 const source=readPinLoadedSource(),stored=read('court-east-pin-loaded-replay.json')
 assert.equal(source.identity,stored.sourceIdentity,'Unbound pin source')
 const selectedChoice=pinChoices.find(v=>v.id===stored.selectedComparativeStockId)
 assert(selectedChoice,'Missing source-selected retained stock')
 const selected=comparePinStock(source,railBudget(source),selectedChoice)
 assert.deepEqual(selected,stored.comparisons.find(v=>v.choice.id===selectedChoice.id),'Stale selected pin comparison')
 const authoredRenewal={...source.renewal.candidate,pin:selected.compiledCandidate}
 const records=readRailRenewalSources()
 const rebound=compileRailRenewal(records,authoredRenewal,source.renewal)
 assert.deepEqual(rebound.pin,selected.geometry.pin,'Unbound retained pin geometry')
 return {source,stored,selected,records,authoredRenewal,baselineAuthoredDigest:digest(authoredRenewal)}
}
export const zeroDisturbanceComparison=Object.freeze({
 axisDifferentialXmm:0,additionalAxisDifferentialZmm:0,additionalRadialCentreOffsetMm:0,
 pinRadiusGrowthMm:0,sleeveRadiusLossMm:0,sleeveLengthGrowthMm:0,cheekSpanLossMm:0,slotRadiusLossMm:0,slotStraightHalfLossMm:0,additionalAxialYTravelMm:0,pinAxialLengthChangeMagnitudeMm:0,
 sameRelativeRotationRad:0,additionalLongitudinalTravelMm:0,sharedGridVerticalClosingMm:0,thermalVerticalClosingMm:0,contactWearAndUnknownElasticClosingMm:0,measurementUncertaintyMm:0
})
function validateDisturbance(d){
 assert(Object.keys(d).length===Object.keys(zeroDisturbanceComparison).length&&Object.keys(zeroDisturbanceComparison).every(k=>finite(d[k])&&d[k]>=0),'Every unknown needs an explicit nonnegative trial bound')
 assert(d.sameRelativeRotationRad<Math.PI/4,'Rotation bound outside comparison scope')
 return d
}
/** Worst orientation exact finite cylindrical envelope when independent radial
 * offset and arbitrary rotation are bounded. Support in radial unit u is
 * r sqrt(1+(u.slope)^2)+L/2 |u.slope|+u.offset. All terms can align.
 */
export function finiteCylinderRadialLoss(radius,length,theta){
 assert(pos(radius)&&pos(length)&&finite(theta)&&theta>=0&&theta<Math.PI/2,'Invalid finite cylinder')
 return radius*(1/Math.cos(theta)-1)+length/2*Math.tan(theta)
}
/** Exact upward closure supremum per given relief corner for rotations about
 * any horizontal axis through pin centre, where corner z is below the pin.
 * Use actual plan/vertical relief vertices; grade travel is separate.
 */
function cornerRotationClosure(corners,centre,theta){
 return Math.max(...corners.map(p=>{
  const [dx,dy,dz]=p.map((v,i)=>v-centre[i])
  assert(dz<=0,'Expected standby relief below pin')
  return Math.hypot(dx,dy)*Math.sin(theta)-dz*(1-Math.cos(theta))
 }))
}
function evaluate(q,p,relief,corners,centre,grade,baseDiff,d,elasticRemaining,shopRelative){
 const rho=q.diameterMm/2+d.pinRadiusGrowthMm,R=q.sleeveInnerMm/2-d.sleeveRadiusLossMm,
  L=p.railY[1]-p.railY[0]+2*q.sideSpacerMm+d.sleeveLengthGrowthMm
 const W=p.cheekY[1][0]-p.cheekY[0][1]-d.cheekSpanLossMm
 assert(allPositive([rho,R,L,W]),'Thermal or grid trial erased finite stock')
 const vector=[d.axisDifferentialXmm,baseDiff+d.additionalAxisDifferentialZmm],
  thetaInitial=Math.atan(Math.hypot(...vector)/W),theta=thetaInitial+d.sameRelativeRotationRad
 assert(theta<Math.PI/2,'Relative fitted axis invalid')
 const axisCentreClear=R-rho-Math.abs(p.pinZ-p.sleeveZ)-q.commonMeasuredPinSlotJigMm-d.additionalRadialCentreOffsetMm
 const sleeveLoss=finiteCylinderRadialLoss(rho,L,theta),axisReserve=axisCentreClear-sleeveLoss
 const criticalTheta=bound(t=>axisCentreClear>finiteCylinderRadialLoss(rho,L,t),Math.PI/3)
 const maxDiff=W*Math.tan(Math.max(0,criticalTheta-d.sameRelativeRotationRad)),currentDiff=Math.hypot(...vector)
 const slotRad=q.slotHeightMm/2-d.slotRadiusLossMm
 const slotCentreClear=slotRad-rho-Math.abs(p.slotZ-p.pinZ)-q.commonMeasuredPinSlotJigMm-d.additionalRadialCentreOffsetMm
 const cheekFiniteLoss=finiteCylinderRadialLoss(rho,q.cheekThicknessMm,theta)
 // A loaded flat-face contact point must remain in the straight portion of
 // the racetrack slot. The legacy total-length reserve allows rounded-end
 // travel and therefore does not demonstrate vertical bearing.
 const straightHalf=(q.slotLengthMm-q.slotHeightMm)/2-d.slotStraightHalfLossMm
 const existingTravel=q.movementMm+q.longitudinalSettingMm
 const X=existingTravel+d.additionalLongitudinalTravelMm+d.additionalRadialCentreOffsetMm
 const allSlope=Math.tan(theta)
 // Explicitly conservative components for arbitrary additional rotation;
 // when rotation is zero the differential vector gives exact slopes.
 const sx=d.sameRelativeRotationRad===0?vector[0]/W:allSlope
 const sz=d.sameRelativeRotationRad===0?vector[1]/W:allSlope
 const endY=Math.max(...p.cheekY.flat().map(y=>Math.abs(y-centre[1])))
 // Ellipse support point at vertical face has x offset r*sx*sz/sqrt(1+sz^2).
 const contactOffset=rho*Math.abs(sx*sz)/Math.sqrt(1+sz**2)
 const flatReserve=straightHalf-X-endY*Math.abs(sx)-contactOffset
 const legacyGrossSlotReserve=q.slotLengthMm/2-d.slotStraightHalfLossMm-d.slotRadiusLossMm-rho-X
 const sleeveAxialGap=Math.min(p.railY[0]-q.sideSpacerMm-p.cheekY[0][1],p.cheekY[1][0]-p.railY[1]-q.sideSpacerMm)-shopRelative
 // Unknown length/cheek positioning is not assumed symmetrically shared.
 const axialSideReserve=sleeveAxialGap-d.additionalAxialYTravelMm-d.sleeveLengthGrowthMm-d.cheekSpanLossMm
 const retainerTiltLoss=q.retainerDiameterMm/2*Math.sin(theta)+(p.pinAxialY[1]-p.pinAxialY[0])/2*(1-Math.cos(theta))
 const retainingEndAxialReserve=p.retainerCheekAxialGapMm-shopRelative-d.additionalAxialYTravelMm-d.pinAxialLengthChangeMagnitudeMm-retainerTiltLoss
 const minRelief=relief.candidate.reliefDepthMm-relief.candidate.seatRelativeVerticalSettingMm
 const downGap=p.downGapMm+q.commonMeasuredPinSlotJigMm+p.cheekDownGapMm+q.commonMeasuredPinSlotJigMm
 const upGap=p.upGapMm+q.commonMeasuredPinSlotJigMm+p.cheekUpGapMm+q.commonMeasuredPinSlotJigMm
 const slopeLoss=grade*existingTravel
 const geometric=minRelief-downGap-slopeLoss
 const rotation=cornerRotationClosure(corners,centre,d.sameRelativeRotationRad)
 // Absolute radial thermal bounds have opposite adverse signs for free
 // fit and downward take-up. Do not credit expansion/contraction that
 // benefits one constraint; robustly bound additional take-up too.
 const thermalAndPreseatAdditionalTakeupMm=2*d.pinRadiusGrowthMm+d.sleeveRadiusLossMm+d.slotRadiusLossMm+2*d.additionalRadialCentreOffsetMm
 const extraClosing=d.sharedGridVerticalClosingMm+d.thermalVerticalClosingMm+d.contactWearAndUnknownElasticClosingMm+d.measurementUncertaintyMm+grade*d.additionalLongitudinalTravelMm+rotation+thermalAndPreseatAdditionalTakeupMm
 return {axis:{vectorDifferentialMm:vector,minimumCheekSpanMm:W,finiteSleeveLengthMm:L,initialThetaRad:thetaInitial,worstThetaRad:theta,
  initialEffectiveCentreRadialClearanceMm:axisCentreClear,additionalFiniteEnvelopeLossMm:sleeveLoss,reserveMm:axisReserve,
  strictMaxDifferentialMm:maxDiff,maxAdditionalCollinearDifferentialMm:Math.max(0,maxDiff-currentDiff),
  maxAdditionalOrthogonalDifferentialMm:Math.sqrt(Math.max(0,maxDiff**2-currentDiff**2)),remainingRelativeRotationRad:Math.max(0,criticalTheta-theta)},
  slot:{straightHalfLengthMm:straightHalf,nominalLongitudinalBudgetMm:existingTravel,totalLongitudinalTrialMm:X,
   grossLengthReserveMm:legacyGrossSlotReserve,flatFaceContactReserveMm:flatReserve,freeAssemblyCheekRadialReserveMm:slotCentreClear-cheekFiniteLoss,
   worstCheekEndAbscissaMm:endY,contactEllipseHorizontalOffsetMm:contactOffset,axisXShiftAtCheekEndMm:endY*Math.abs(sx),
   curvedEndOrFrictionIsNotPositiveLongitudinalRestraint:true,actualFullLoadedContactAreaAccepted:false},
  axialY:{minimumIntegralSleeveSideGapAfterShopMm:sleeveAxialGap,integralSleeveSideGapAfterDisturbanceMm:axialSideReserve,
  retainerTiltAxialLossMm:retainerTiltLoss,retainerCheekGapAfterDisturbanceMm:retainingEndAxialReserve,actualAxialSideRestraintAccepted:false},
  gap:{minReliefAfterIndependentSeatSettingMm:minRelief,worstDownTakeupMm:downGap,worstUpTakeupMm:upGap,
   fullSignedReversalFreeTravelMm:(q.sleeveInnerMm-q.diameterMm)+(q.slotHeightMm-q.diameterMm),existingSlopeLossMm:slopeLoss,
   geometricAfterTakeupSlopeMm:geometric,priorConditionalFactoredRemainingAfterKnownElasticMm:elasticRemaining,
   rotationClosureMm:rotation,thermalAndPreseatAdditionalTakeupMm,additionalGradeClosureMm:grade*d.additionalLongitudinalTravelMm,additionalCombinedClosingMm:extraClosing,
   factoredRemainingMm:elasticRemaining===null?null:elasticRemaining-extraClosing,
   actualSharedGridAndThermalTransferKnown:false},
  rigidPreSeatAxisComparisonPass:axisReserve>0&&slotCentreClear-cheekFiniteLoss>0,
  flatVerticalContactTravelComparisonPass:flatReserve>0,
  allConditionalGeometryPositive:allPositive([axisReserve,slotCentreClear-cheekFiniteLoss,flatReserve,axialSideReserve,retainingEndAxialReserve])&&elasticRemaining!==null&&elasticRemaining-extraClosing>0,
  actualLoadedFitAndIndependentSupportVerified:false
 }
}
export function compileRenewalAxis(s=readRenewalAxisInputs(),{authoredRenewal=s.authoredRenewal,disturbance=zeroDisturbanceComparison,prior=null}={}){
 const d=validateDisturbance(disturbance),r=compileRailRenewal(s.records,authoredRenewal,s.source.renewal),q=authoredRenewal.pin,p=r.pin,relief=s.source.pin,old=s.selected
 const current=digest(authoredRenewal)===s.baselineAuthoredDigest
 const sameRailRoute=digest(r.transport)===digest(s.source.renewal.transport)
 const sameShoeAndTool=sameRailRoute&&digest(r.seat)===digest(s.source.renewal.seat)&&digest(r.toolStock)===digest(s.source.renewal.toolStock)
 const centre=[r.seat.pickupXY[0],(p.railY[0]+p.railY[1])/2,p.pinZ]
 const b=relief.seat.cutPlanMm,z=relief.seat.cutTopZByX
 const corners=[b[0],b[2]].flatMap((x,i)=>[b[1],b[3]].map(y=>[x,y,z[i]]))
 const grade=Math.abs(s.stored.demands.rail.grade)
 const independentDiff=2*q.commonMeasuredPinSlotJigMm
 const measuredTrialDiff=old.fitAxis.maximumMeasuredTrialDifferenceMm
 const elastic=current?old.rows.map(v=>({name:v.name,loadKn:v.loadKn,remainingMm:v.limits.remainingAfterNarrowStripSensitivityMm})):null
 const factored=elastic?.at(-1).remainingMm??null
 const independent=evaluate(q,p,relief,corners,centre,grade,independentDiff,d,factored,authoredRenewal.shopRelativeMm)
 const measured=evaluate(q,p,relief,corners,centre,grade,measuredTrialDiff,d,factored,authoredRenewal.shopRelativeMm)
 const rotationBudget=current?bound(theta=>evaluate(q,p,relief,corners,centre,grade,measuredTrialDiff,{...d,sameRelativeRotationRad:theta},factored,authoredRenewal.shopRelativeMm).allConditionalGeometryPositive,Math.PI/5):null
 const data={
  pinCentreMm:centre,pinDiameterMm:q.diameterMm,pinYmm:p.pinAxialY,retainerBoxes:p.retainerBoxes,initialPinInsertionY:p.initialPinInsertionY,
  sleeveCentreMm:[centre[0],centre[1],p.sleeveZ],sleeveBoreMm:q.sleeveInnerMm,sleeveOuterMm:q.sleeveOuterMm,
  sleeveYmm:[p.railY[0]-q.sideSpacerMm,p.railY[1]+q.sideSpacerMm],railYmm:p.railY,
  slotCentreMm:[centre[0],centre[1],p.slotZ],slotWidthXmm:q.slotLengthMm,slotHeightZmm:q.slotHeightMm,
  cheekBoxes:r.fork.cheeks,cheekYmm:p.cheekY,cheekZmm:p.cheekZ,returnBox:r.fork.returnBox,permanentDropBox:r.fork.retainedDropBox,
  shoeReliefPlanMm:b,shoeReliefCornersMm:corners,oldSeatBodyBox:r.seat.bodyBox,
  fittedThroatMm:r.transport.adverseThroatMm,fittedTransportGaugeMm:r.transport.fittedGaugeMm
 }
 const receipts={
  geometry:digest([authoredRenewal,r.receipts.filter(x=>['retained-pin','withdrawable-seat','fitted-renewal'].includes(x.stage)),data]),
  combinedDisturbance:digest([authoredRenewal,d,independent,measured]),conditionalElastic:current?digest([s.stored.receipts.pinElastic,elastic]):null,
  retainedShoeTool:sameShoeAndTool?s.stored.receipts.retainedShoeAndTool:null,
  retainedRailBudget:s.stored.receipts.railBudget,independentPinWitness:null,unrelatedHaunch:s.stored.receipts.unrelatedHaunch
 }
 const oldWitness=s.stored.lockedWitness
 const retainerRadius=q.retainerDiameterMm/2,retainerSweep=[centre[0]-retainerRadius,p.initialPinInsertionY[0],centre[2]-retainerRadius,centre[0]+retainerRadius,p.initialPinInsertionY[1],centre[2]+retainerRadius]
 const retainerRiserGap=Math.min(...r.fork.risers.map(v=>Math.max(v[0]-retainerSweep[3],retainerSweep[0]-v[3])))
 const northRetainerToolNominalAxialMm=r.fork.retainedDropBox[1]-p.pinAxialY[1],opposingClearance=r.candidate.settingEachMm*2+r.candidate.clearanceReserveMm
 const installation={sourceRouteGeometryChecks:r.geometryChecks,initialSweptPinYmm:p.initialPinInsertionY,rigidPinBareDiameterMm:q.diameterMm,retainerDiameterMm:q.retainerDiameterMm,
  preassembledLeadingRetainerThroughSleeveRadialReserveMm:(q.sleeveInnerMm-q.retainerDiameterMm)/2,preassembledLeadingRetainerThroughCheekRadialReserveMm:(q.slotHeightMm-q.retainerDiameterMm)/2,
  leadingRetainerMustBeInstalledAfterInsertion:true,trailingRetainerDoesNotEnterCheek:p.retainerBoxes[0][4]<p.cheekY[0][0],
  retainedEndOverlapAfterShopMm:p.retainerShoulderReserveMm,retainerToCheekAxialGapMm:p.retainerCheekAxialGapMm,retainerSweepToFlankingRiserXGapMm:retainerRiserGap,
  northRetainerEndToDropNominalAxialMm:northRetainerToolNominalAxialMm,northRetainerEndToDropAfterOpposingClearanceMm:northRetainerToolNominalAxialMm-opposingClearance,
  actualRetentionFastenerAndInstallationToolSpecified:false,fullInsertionAndBothPositiveEndCapturesVerified:false,
  rule:'No assembled Ø29 leading retainer can cross Ø23 stock. The bare leading pin must pass before positive end capture; the source 93mm nominal space before the permanent drop bounds the unspecified end-capture tool. E body must remain absent until both ends verified. Do not invent a field attachment or release with either end uncaptured.'}
 return {schema:'str-court-east-two-head-renewal-axis/1',sourceIdentity:s.source.identity,choiceIdentity:digest(authoredRenewal),exactSelectedPinGeometryCurrent:current,
  selectedPin:s.stored.selectedComparativeStockId,detail:data,installation,disturbanceTrial:d,
  independentSetting:independent,measuredCojigSensitivity:measured,conditionalElasticComparisons:elastic,combinedMaximumSameRelativeRotationRad:rotationBudget,
  conditionalFactoredMovingProfileReentryReserveMm:current?old.rows.at(-1).limits.remainingMovingProfileAfterTakeupSlopeAndIdealLocalComponentsMm-measured.gap.additionalCombinedClosingMm:null,actualMovingProfileReentryAccepted:false,
  combinedBudgetScope:'All unknown movement magnitudes are independently bounded with worst orientation and adverse sign. Absolute radial thermal bounds are checked in both adverse signs (fit and take-up); no benefit assumed. Preseat radial offset is distinct from post-seating grid/seat closure. The same rotation affects finite sleeve fit and standby contact closure. Zero is a sensitivity, never the actual unknown shared-grid/thermal state. Flat-face travel is a necessary contact geometry; actual loaded contact/curvature and resistance held.',
  signedSequence:[
   {state:'install-before-E',direction:'none',contacts:'unloaded, captured pin with both retained ends; full axis gauge needed',release:false},
   {state:'locked-shoe-settle-down',direction:'down',sleeveFace:'upper bore',cheekFaces:'lower slot faces at both cheeks',rule:'settle sleeve AND both cheek faces, measured reactions/pose before lock release',release:false},
   {state:'locked-shoe-settle-up',direction:'up',sleeveFace:'lower bore',cheekFaces:'upper slot faces at both cheeks',rule:'opposite contact is possible only after open travel; do not switch sign with shoe withdrawn',release:false},
   {state:'protected-renewal',direction:'strict positive down only',rule:'measured R1 > 0 and both same-direction contacts and positive complete residual gap required throughout; no sign reversal or unseating',release:false},
   {state:'return',direction:'same strict positive state',rule:'shoe restored and positively locked before ending protected state',release:false}
  ],
  fullAxisMeasured:old.fitAxis.fullAxisGaugeMeasured,priorWitness:oldWitness,priorSignedHostAuthorityWithdrawn:true,
  westP28P29ToEastP36P37SharedGridDeformationKnown:false,actualDirectionalContactAndLoadedFitAccepted:false,actualIndependentSupportVerified:false,releaseAuthority:false,
  actualThermalCoefficientsOrTemperaturesAssumed:false,actualStructuralResistanceAccepted:false,actualSiteResistanceAccepted:false,priorUnrelatedHaunchRetained:true,
  receipts,previousEvidence:prior?Object.entries(prior.receipts).map(([k,v])=>({stage:k,disposition:v===null&&receipts[k]===null?'never-credited':v===receipts[k]?'preserved':'withdrawn-stale'})):[]
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(compileRenewalAxis(),null,2))
