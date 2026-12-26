/** G124 independent east rail/seat witness. A supplied interval example may
 * be mechanically consistent; it is not authenticated measurement, a force
 * rating, a protected-state proof, or release authority. No pin redesign. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const pins={
 'court-east-pin-loaded-replay.json':'428aea70a13fb3c680fcf2efadedf7b8459f9e9634a031b28f8d574a4ec555c1',
 'court-east-positive-pin-first-replay.json':'8cd0805b64f0d48e265cf76846cf48aa8ad62f479bc272b249ca58140ac6f184',
 'court-east-positive-rail-host-replay.json':'496806f2d5b5a2525838ad131e5fa4fa8453ce5fedaee965a2ea1742b253fa59',
 'court-east-rail-renewal-replay.json':'459ea8be2ce8a2e376d7bb1c0572b376ceed64d9790b32b003841401254c1606',
 'court-east-two-head-access-replay.json':'b6c50ef3fd16e1cc92622245017da6a03ed92c55936e29eab476638451f2413a',
 'court-east-two-head-split-adverse-replay.json':'113ac6452a6c9607b61719d5434ed5d76034b0649e45ee39a44fd952bc847d6d'
}
const canonical=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))
const hash=x=>createHash('sha256').update(x).digest('hex'),digest=x=>hash(JSON.stringify(canonical(x)))
const interval=x=>Array.isArray(x)&&x.length===2&&x.every(Number.isFinite)&&x[0]<=x[1]
const ordered=x=>{if(!interval(x))throw Error('Invalid finite interval');return x}
const near=(a,b,t=1e-7)=>Math.abs(a-b)<t,contains=(outer,inner)=>outer[0]<=inner[0]&&outer[1]>=inner[1]
const sum=(a,b)=>[a[0]+b[0],a[1]+b[1]],minus=(a,b)=>[a[0]-b[1],a[1]-b[0]],zero=a=>a[0]<=0&&a[1]>=0
const positiveInterval=a=>interval(a)&&a[0]>0
const opposite=a=>[-a[1],-a[0]]
const nonnegativeInterval=a=>interval(a)&&a[0]>=0
const maxAdverse=a=>Math.max(0,ordered(a)[1])
const reject=reason=>({consistent:false,reason,actualReleaseAuthority:false})
export const protectedStateIds=['unit-normal-pressure','unit-normal-suction','continuous-protected-envelope']
export const closureTerms=['localPinSleeveReturnHost','eastHeadGirderLocal','westCapGridCrossCoupling','wallDiaphragmTransfer','roofSignedMovement','thermal','renewalDisturbance','measurementUncertainty']
export const extraWrenchComponents=['FxKn','FyKn','extraMxKnm','MyKnm','MzKnm']

export function readRenewalWitnessSource(){
 const raw=Object.keys(pins).map(n=>readFileSync(new URL(n,import.meta.url)))
 raw.forEach((v,i)=>assert.equal(hash(v),Object.values(pins)[i],'Unreviewed renewal witness dependency: '+Object.keys(pins)[i]))
 const [pin,first,host,rail,access,split]=raw.map(v=>JSON.parse(v))
 const selected=pin.comparisons.find(c=>c.choice.id===pin.selectedComparativeStockId),old=first.independent,fit=access.earlier
 assert(selected?.dimensionRoutePass&&selected.conditionalMeasuredAxisComparisonPass&&!selected.fullIndependentSettingFit,'Retained comparative stock identity changed')
 assert.equal(selected.choice.id,'21-inward-cheeks-compact')
 assert.equal(old.candidate.reliefDepthMm,3);assert.equal(old.seat.lowestStandbySeparationAfterPinTravelMm,.75)
 assert.equal(fit.pinSelectedComparativeStockId,selected.choice.id);assert(fit.oldSignedHostAuthorityWithdrawn&&fit.eastHeadIdsDistinctFromWestFrame)
 assert.equal(fit.fittedGaugeMm,rail.transport.fittedGaugeMm);assert.equal(fit.adverseThroatMm,rail.transport.adverseThroatMm)
 assert.equal(fit.fittedGaugeMm,selected.geometry.forkGeometry.toolFittedGaugeMm)
 assert.deepEqual(fit.residualStandbyComparisons,selected.rows.map(r=>({name:r.name,loadKn:r.loadKn,remainingAfterNarrowStripSensitivityMm:r.limits.remainingAfterNarrowStripSensitivityMm})))
 assert(!access.physicalRenewalAccepted&&!pin.actualIndependentSupportVerified&&!pin.lockedWitness.actualReleaseAuthority&&!split.actualCombinedHouseState)
 assert(split.receipts.finiteBase&&split.receipts.splitStructural&&access.receipts.railGeometry&&access.receipts.independentRailDuty)
 const initialGap=selected.assemblyMotion.minimumStandbyGapAfterTakeupAndSlopeMm,coefficients=selected.rows.map(r=>(initialGap-r.limits.remainingAfterNarrowStripSensitivityMm)/r.loadKn)
 assert(coefficients.every(v=>near(v,coefficients[0],1e-10)),'Retained local elastic comparison is not linear')
 const frame100=split.models.find(m=>m.name==='equal vertical plus equal lateral springs').samples.find(r=>r.equalPerHeadVerticalTrialKnPerMm===100)
 const q=selected.compiledCandidate,pg=selected.geometry.pin,[x0,y0,x1,y1]=old.seat.cutPlanMm,[z0,z1]=old.seat.cutTopZByX
 const reliefCorners=[[x0,y0,z0],[x0,y1,z0],[x1,y0,z1],[x1,y1,z1]],pinCentre=[host.railAt[0],host.railAt[1],pg.pinZ]
 const body={schema:'str-court-east-renewal-witness-source/1',checkpoint:'f913af16bda0d1237dfd34fc8aeb5411848b911e',sourcePins:pins,
  pinReceipts:pin.receipts,accessReceipts:access.receipts,splitReceipts:split.receipts,
  selectedStock:selected.choice,geometry:{pinDiameterMm:selected.choice.diameterMm,sleeveInnerMm:selected.compiledCandidate.sleeveInnerMm,
   sleeveLengthMm:selected.fitAxis.sleeveLengthMm,sleeveYmm:selected.spacerGeometry.sleeveYmm,cheekYmm:selected.geometry.pin.cheekY,
   minimumCheekSpanMm:selected.fitAxis.minimumCheekSpanMm,maximumMeasuredDifferentialMm:selected.fitAxis.maximumMeasuredTrialDifferenceMm,
   minimumOriginalCentreGapMm:selected.fitAxis.minimumCentreGapMm,retainedIndependentWorstEdgeReserveMm:selected.fitAxis.independentWorstEdgeReserveMm,
   retainedMeasuredTrialReserveMm:selected.fitAxis.measuredTrialEdgeReserveMm,freeSignReversalMm:selected.assemblyMotion.freeFullSignedReversalMm,
   railAtMm:host.railAt,reliefMm:old.candidate.reliefDepthMm,retainedSeatBox:fit.seatBox,reliefCornersMm:reliefCorners,pinCentreMm:pinCentre,
   nominalCentreOffsetBoundMm:Math.abs(pg.pinZ-pg.sleeveZ)+q.commonMeasuredPinSlotJigMm,slotRadiusMm:q.slotHeightMm/2,
   slotCentreClearanceBoundMm:q.slotHeightMm/2-q.diameterMm/2-Math.abs(pg.slotZ-pg.pinZ)-q.commonMeasuredPinSlotJigMm,
   cheekThicknessMm:q.cheekThicknessMm,flatFaceComparisonMarginMm:(q.slotLengthMm-q.slotHeightMm)/2-q.movementMm-q.longitudinalSettingMm,
   worstCheekEndDistanceMm:Math.max(...pg.cheekY.flat().map(y=>Math.abs(y-pinCentre[1]))),sleeveSideReserveAfterShopMm:selected.spacerGeometry.minimumAxialGapAfterShopMm,
   pinHalfAxialLengthMm:(pg.pinAxialY[1]-pg.pinAxialY[0])/2,retainerRadiusMm:q.retainerDiameterMm/2,
   retainerCheekGapAfterShopMm:pg.retainerCheekAxialGapMm-rail.candidate.shopRelativeMm,absoluteRailGrade:Math.abs(pin.demands.rail.grade)},
  loadComparison:{conditionalKnownClosingMmPerKn:coefficients[0],initialGapAfterTakeupAndSlopeMm:initialGap,
   rows:fit.residualStandbyComparisons,maximumRepresentedDownKn:fit.residualStandbyComparisons.at(-1).loadKn,
   actualRailDemandKn:null,actualProtectedStateSign:null,actualMaterialAndHostResistance:null},
  route:{fittedGaugeMm:fit.fittedGaugeMm,adverseThroatMm:fit.adverseThroatMm,
   liftReserveMm:selected.geometry.forkGeometry.shoeLiftClearOfAllRisersAfter45Mm,dockReserveMm:selected.geometry.forkGeometry.dockingRailReserveMm,
   cheekShoeReserveMm:selected.geometry.forkGeometry.cheekToShoeTopAfterShopMm,westFrameGapMm:fit.receiverFrameToRouteXGapAfterSettingsMm,
   spatiallySeparate:access.existingEastFittedPathSpatiallySeparate,actualFittedRouteAccepted:false},
  westCaseComparison:frame100.rows.map(r=>({id:r.id,guideForcesKn:r.forceOnReceiverKn,headNormalsKn:r.headPointEquilibrium.compressionPositiveKn,conditionalCapCentreSettlementMm:r.capCentreSettlementMm})),
  eastRailHost:{projectionPerDownKn:[host.signed.find(v=>v.railDownKn===1).p36DirectProjectionKn,host.signed.find(v=>v.railDownKn===1).p37ProjectionKn],
   eastHeadIds:['P36','P37-relocated'],westHeadIds:fit.westFrameHeadIds,oldSignedAuthorityWithdrawn:true},
  inheritedLockedWitness:pin.lockedWitness,unrelated:access.receipts.unrelated}
 return {...body,identity:digest(body)}
}

/** Exact existential common vertical resultant and moment of three finite
 * bearing planes. For positive contact magnitudes, Rright/P is between
 * tmin and tmax. Every bound on Rright is affine in the SAME P; intersect
 * all lower/upper pairs before constructing a witness. Independent force
 * and moment intervals containing zero is NOT sufficient. */
export function commonDirectionalContact(contacts,geometry){
 const c=contacts,dir=c.direction==='down'?1:c.direction==='up'?-1:0
 if(!dir)return reject('Unknown signed face direction')
 if(c.sleeveFace!==(dir===1?'upper-inner':'lower-inner')||!Array.isArray(c.cheekFaces)||c.cheekFaces.length!==2||!c.cheekFaces.every(x=>x===(dir===1?'lower':'upper')))return reject('Wrong directional sleeve or cheek faces')
 if(!Array.isArray(c.eachCheekReactionKn)||c.eachCheekReactionKn.length!==2||!Array.isArray(c.cheekResultantYmm)||c.cheekResultantYmm.length!==2||![c.railDemandKn,c.sleeveReactionKn,c.railResultantYmm,...c.eachCheekReactionKn,...c.cheekResultantYmm].every(interval))return reject('Malformed signed contact intervals')
 const orient=x=>dir===1?x:opposite(x),p=orient(c.railDemandKn),q=orient(c.sleeveReactionKn),[l,r]=c.eachCheekReactionKn.map(orient)
 if(![p,q,l,r].every(positiveInterval))return reject('Sleeve and BOTH correctly directed cheeks require strictly positive contact magnitudes')
 const S=c.railResultantYmm,[L,R]=c.cheekResultantYmm
 if(!contains(geometry.sleeveYmm,S)||!contains(geometry.cheekYmm[0],L)||!contains(geometry.cheekYmm[1],R)||L[1]>=S[0]||R[0]<=S[1])return reject('Resultant planes outside actual finite bracketing stock')
 const tmin=(S[0]-L[1])/(R[1]-L[1]),tmax=(S[1]-L[0])/(R[0]-L[0])
 assert(tmin>0&&tmax<1&&tmin<=tmax,'Nonphysical share range')
 const leftRight=sum(l,r),forceResiduals=[minus(p,q),minus(p,leftRight)]
 let lo=Math.max(p[0],q[0],leftRight[0]),hi=Math.min(p[1],q[1],leftRight[1])
 const lower=[[0,r[0]],[1,-l[1]],[tmin,0]],upper=[[0,r[1]],[1,-l[0]],[tmax,0]]
 for(const [a,b] of lower)for(const [d,e] of upper){
  const m=a-d,y=e-b
  if(Math.abs(m)<1e-14){if(y<0)return reject('No common force/moment contact witness')}
  else if(m>0)hi=Math.min(hi,y/m);else lo=Math.max(lo,y/m)
 }
 if(lo>hi||!forceResiduals.every(zero))return reject('No common force/moment contact witness')
 const P=(lo+hi)/2,rlow=Math.max(...lower.map(([a,b])=>a*P+b)),rhigh=Math.min(...upper.map(([a,b])=>a*P+b)),right=(rlow+rhigh)/2,left=P-right,t=right/P
 const ylo=(1-t)*L[0]+t*R[0],yhi=(1-t)*L[1]+t*R[1],yS=(Math.max(S[0],ylo)+Math.min(S[1],yhi))/2,alpha=near(yhi,ylo)?0:(yS-ylo)/(yhi-ylo)
 const yL=L[0]+alpha*(L[1]-L[0]),yR=R[0]+alpha*(R[1]-R[0]),origin=(geometry.sleeveYmm[0]+geometry.sleeveYmm[1])/2
 const force=P-left-right,moment=P*(yS-origin)-left*(yL-origin)-right*(yR-origin)
 assert(near(force,0)&&near(moment,0,1e-6),'Failed constructive common force/moment witness')
 return {consistent:true,direction:c.direction,directionalFaces:{sleeve:c.sleeveFace,cheeks:c.cheekFaces},positiveMagnitudeCommonIntervalKn:[lo,hi],
  signedCommonIntervalKn:orient([lo,hi]),geometricRightShareInterval:[tmin,tmax],forceResidualsKn:forceResiduals,
  constructive:{signedRailKn:dir*P,signedSleeveKn:dir*P,signedCheeksKn:[dir*left,dir*right],yMm:[yL,yS,yR],signedForceResidualKn:dir*force,signedMomentResidualKnMm:dir*moment},
  releaseDirectionEligible:c.direction==='down',actualReleaseAuthority:false}
}

/** Finite tilted cylinder in a circular sleeve. At sleeve axial y, the
 * cross-section has support c(y)·n + r sqrt(1+(t·n)^2) for unit n in X/Z,
 * with t=[dx/dy,dz/dy]. The independent uncertainty box is convex and its
 * worst support occurs at a vertex, and the finite y-span at an endpoint.
 * Angular sampling + Lipschitz certificate encloses the EXACT supremum;
 * never use an optimistic sample alone. This is a PRESEATING insertion
 * gauge, not positive clearance at the intentionally loaded contact. */
export function finiteAxisEnvelope(g,geometry,relativeRotationRad=0){
 const fittedFields=['slotCentreRadialClearanceMm','slotRadiusLossMm','slotStraightHalfLossMm','additionalLongitudinalTravelMm','additionalAxialYTravelMm','pinAxialLengthChangeMagnitudeMm','cheekSpanLossMm']
 const fields=['pinRadiusMm','sleeveRadiusMm','sleeveLengthMm','centreOffsetXmm','centreOffsetZmm','slopeXPerY','slopeZPerY','signedCheekDifferentialMm','minimumUnintendedLoadedClearanceMm','additionalUnintendedClosingTravelMm',...fittedFields]
 if(!fields.every(k=>interval(g[k]))||!['pinRadiusMm','sleeveRadiusMm','sleeveLengthMm'].every(k=>g[k][0]>0)||!fittedFields.every(k=>nonnegativeInterval(g[k]))||!nonnegativeInterval(g.additionalUnintendedClosingTravelMm)||!Number.isFinite(relativeRotationRad)||relativeRotationRad<0||relativeRotationRad>=Math.PI/4)return reject('Malformed complete relative-axis and fitted measurement bounds')
 const cheek=Math.max(...g.signedCheekDifferentialMm.map(Math.abs)),differentialBound=geometry.maximumMeasuredDifferentialMm
 if(cheek>differentialBound)return reject('Measured co-jig differential exceeds retained 0.20 mm limit')
 // Do not improve the retained stock by favourable measured dimensions.
 const r=Math.max(geometry.pinDiameterMm/2,g.pinRadiusMm[1]),R=Math.min(geometry.sleeveInnerMm/2,g.sleeveRadiusMm[0]),L=Math.max(geometry.sleeveLengthMm,g.sleeveLengthMm[1])
 if(!(R>r))return reject('Finite measured cylinder cannot enter retained sleeve')
 // The full all-axis measured envelope also includes the possible signed
 // differential cheek tilt over the minimum actual bearing span.
 const W=geometry.minimumCheekSpanMm-g.cheekSpanLossMm[1]
 if(W<=0)return reject('Finite cheek span erased')
 const zBound=cheek/W,tx=g.slopeXPerY,tz=[Math.min(g.slopeZPerY[0],-zBound),Math.max(g.slopeZPerY[1],zBound)]
 const N=2048,angles=Array.from({length:N},(_,i)=>[Math.cos(2*Math.PI*i/N),Math.sin(2*Math.PI*i/N)])
 let sampled=0,upper=0,critical=null
 for(const cx of g.centreOffsetXmm)for(const cz of g.centreOffsetZmm)for(const x of tx)for(const z of tz)for(const end of [-1,1]){
  const c=[cx+end*L*x/2,cz+end*L*z/2],Lip=Math.hypot(...c)+r*(x*x+z*z)
  let m=-Infinity
  for(const [nx,nz] of angles)m=Math.max(m,c[0]*nx+c[1]*nz+r*Math.sqrt(1+(x*nx+z*nz)**2))
  const u=m+Lip*Math.PI/N
  sampled=Math.max(sampled,m)
  if(u>upper){upper=u;critical={centreOffsetMm:[cx,cz],slope:[x,z],sleeveEnd:end,envelopeRadiusLowerMm:m,envelopeRadiusUpperMm:u}}
 }
 const maxX=Math.max(...tx.map(Math.abs)),maxZ=Math.max(...tz.map(Math.abs)),initialTheta=Math.atan(Math.hypot(maxX,maxZ)),theta=initialTheta+relativeRotationRad
 if(theta>=Math.PI/2)return reject('Finite relative rotation outside axis envelope')
 // For an additional arbitrary relative rotation, bound worst alignment
 // against the measured centre-offset norm. This is conservative even if
 // the actual rotation azimuth is not measured. Same angle is used for
 // the relief corner closure below; it is not consumed twice as a gap.
 const centreBound=Math.hypot(Math.max(...g.centreOffsetXmm.map(Math.abs)),Math.max(...g.centreOffsetZmm.map(Math.abs)))
 const rotationUpper=centreBound+r/Math.cos(theta)+L/2*Math.tan(theta)
 const reserve=R-Math.max(upper,relativeRotationRad>0?rotationUpper:0),loaded=g.minimumUnintendedLoadedClearanceMm[0]-g.additionalUnintendedClosingTravelMm[1]
 const sx=relativeRotationRad===0?maxX:Math.tan(theta),sz=relativeRotationRad===0?maxZ:Math.tan(theta)
 const lateralContactOffset=r*Math.abs(sx*sz)/Math.sqrt(1+sz*sz),centreX=Math.max(...g.centreOffsetXmm.map(Math.abs))
 const flat=geometry.flatFaceComparisonMarginMm-g.slotStraightHalfLossMm[1]-g.additionalLongitudinalTravelMm[1]-centreX-geometry.worstCheekEndDistanceMm*sx-lateralContactOffset
 const slotClear=Math.min(geometry.slotCentreClearanceBoundMm,g.slotCentreRadialClearanceMm[0])-g.slotRadiusLossMm[1]-(r-geometry.pinDiameterMm/2)-r*(1/Math.cos(theta)-1)-geometry.cheekThicknessMm/2*Math.tan(theta)
 const sleeveGrowth=L-geometry.sleeveLengthMm,side=geometry.sleeveSideReserveAfterShopMm-g.additionalAxialYTravelMm[1]-sleeveGrowth-g.cheekSpanLossMm[1]
 const retainerLoss=geometry.retainerRadiusMm*Math.sin(theta)+geometry.pinHalfAxialLengthMm*(1-Math.cos(theta))
 const retainer=geometry.retainerCheekGapAfterShopMm-g.additionalAxialYTravelMm[1]-g.pinAxialLengthChangeMagnitudeMm[1]-retainerLoss
 const fitted=[flat,slotClear,side,retainer],all=reserve>0&&loaded>0&&fitted.every(v=>v>0)
 const additionalPreseatTakeupMm=2*(r-geometry.pinDiameterMm/2)+(geometry.sleeveInnerMm/2-R)+g.slotRadiusLossMm[1]+2*Math.max(0,centreBound-geometry.nominalCentreOffsetBoundMm)
 return {consistent:all,reason:reserve<=0?'All-axis finite sleeve insertion envelope not strictly clear':loaded<=0?'Loaded unintended-contact reserve closes':!fitted.every(v=>v>0)?'Flat cheek face, finite slot, axial side or end retention reserve closes':null,
  sourceBoundRadiusMm:r,sourceBoundSleeveRadiusMm:R,sourceBoundSleeveLengthMm:L,completeSlopeBounds:[tx,tz],
  sampledExactSupremumLowerMm:sampled,certifiedExactSupremumUpperMm:upper,certifiedClearanceLowerMm:reserve,possibleClearanceUpperMm:R-sampled,
  loadedUnintendedClearanceLowerMm:loaded,critical,angularSamples:N,initialThetaRad:initialTheta,additionalRelativeRotationRad:relativeRotationRad,worstThetaRad:theta,
  arbitraryAdditionalRotationEnvelopeUpperMm:rotationUpper,fittedSlotAndAxial:{flatBearingFaceReserveMm:flat,slotRadialAssemblyReserveMm:slotClear,integralSleeveSideReserveMm:side,retainedEndReserveMm:retainer,contactEllipseHorizontalOffsetMm:lateralContactOffset,roundedEndOrSlidingSlotRestraintCredited:false},
  additionalPreseatTakeupMm,additionalGradeClosureMm:geometry.absoluteRailGrade*g.additionalLongitudinalTravelMm[1],
  intentionalSeatedBearingFacesExcludedFromUnintendedGap:true,actualReleaseAuthority:false}
}

function closureGate(c,contact,source,axis){
 if(!interval(c.minimumSeatGapMm)||!nonnegativeInterval(c.relativeSeatRotationRad)||c.relativeSeatRotationRad[1]>=Math.PI/4||!interval(c.standbySeatReactionKn)||!zero(c.standbySeatReactionKn)||!c.additionalClosingMm||!closureTerms.every(k=>interval(c.additionalClosingMm[k]))||!nonnegativeInterval(c.additionalClosingMm.measurementUncertainty))return reject('Missing positive unloaded seat and ALL explicit closure/uncertainty terms')
 if(c.minimumSeatGapMm[0]<=0)return reject('Seat not proven separated across full stock')
 const D=contact.railDemandKn[1],limit=source.loadComparison.maximumRepresentedDownKn
 if(!positiveInterval(contact.railDemandKn)||D>limit)return reject('Protected downward rail range absent or beyond retained comparative source budget')
 // No interpolation/extrapolation of a source load-specific acceptance:
 // compare against the next-higher retained discrete downward budget.
 const stage=source.loadComparison.rows.find(r=>r.loadKn>=D),g=stage.remainingAfterNarrowStripSensitivityMm
 const theta=c.relativeSeatRotationRad[1],rotation=Math.max(...source.geometry.reliefCornersMm.map(p=>{
  const [dx,dy,dz]=p.map((v,i)=>v-source.geometry.pinCentreMm[i]);assert(dz<=0,'Standby corner changed');return Math.hypot(dx,dy)*Math.sin(theta)-dz*(1-Math.cos(theta))
 }))
 if(!Number.isFinite(axis.additionalPreseatTakeupMm)||!Number.isFinite(axis.additionalGradeClosureMm))return reject('Missing fitted radial/grade adverse closure')
 const terms=closureTerms.map(k=>({id:k,inputMm:c.additionalClosingMm[k],adverseClosingMm:maxAdverse(c.additionalClosingMm[k])})),
  derived=[{id:'sameRelativeRotationAtReliefCorners',adverseClosingMm:rotation},{id:'additionalThermalRadialPreseatTakeup',adverseClosingMm:axis.additionalPreseatTakeupMm},{id:'additionalRailGradeTravel',adverseClosingMm:axis.additionalGradeClosureMm}],
  total=[...terms,...derived].reduce((a,t)=>a+t.adverseClosingMm,0)
 const remaining=Math.min(g,c.minimumSeatGapMm[0])-total
 return {consistent:remaining>0,reason:remaining>0?null:'Strict positive standby gap consumed by coupled differential closure or uncertainty',maximumDownKn:D,
  retainedConditionalGapMm:g,retainedDiscreteSourceDownKn:stage.loadKn,measuredMinimumGapLowerMm:c.minimumSeatGapMm[0],terms,derivedTerms:derived,totalAdditionalAdverseClosingMm:total,remainingStrictGapMm:remaining,
  noOpeningCancellationCredited:true,standbyContactForceCreditedKn:0,actualReleaseAuthority:false}
}
function routeGate(r,source){
 const physical=['measuredThroatMm','measuredGaugeMm','minimumRemainingFittedNonContactGapMm','additionalCrossingClosingMm','additionalLiftClosingMm','additionalDockClosingMm','additionalCheekShoeClosingMm','additionalUnintendedClosingMm','measurementUncertaintyMm']
 if(!physical.every(k=>interval(r[k]))||!physical.slice(3).every(k=>nonnegativeInterval(r[k]))||r.measuredThroatMm[0]<=0||r.measuredGaugeMm[0]<=0)return reject('Incomplete actual-fit route gauge bounds')
 const u=r.measurementUncertaintyMm[1],q=source.route
 const margins={crossingMm:Math.min(q.adverseThroatMm,r.measuredThroatMm[0])-Math.max(q.fittedGaugeMm,r.measuredGaugeMm[1])-r.additionalCrossingClosingMm[1]-u,
  liftMm:q.liftReserveMm-r.additionalLiftClosingMm[1]-u,dockMm:q.dockReserveMm-r.additionalDockClosingMm[1]-u,
  cheekShoeMm:q.cheekShoeReserveMm-r.additionalCheekShoeClosingMm[1]-u,
  retainedFullSweepMm:r.minimumRemainingFittedNonContactGapMm[0]-r.additionalUnintendedClosingMm[1]-u}
 const okay=q.spatiallySeparate&&Object.values(margins).every(x=>x>0)
 return {consistent:okay,reason:okay?null:'Captured route throat/lift/dock/stock sweep closure',margins,sourceComparisonOnly:true,actualWorkerRouteAccepted:false,actualReleaseAuthority:false}
}
function otherWrenchGate(w){
 if(w.pathRelation!=='separate-permanent-restraint-not-seat-or-sliding-slot'||typeof w.pathReference!=='string'||!w.pathReference||!extraWrenchComponents.every(k=>interval(w.applied?.[k])&&interval(w.reaction?.[k])))return reject('Separate longitudinal/lateral/other moment restraint unspecified')
 const residuals=Object.fromEntries(extraWrenchComponents.map(k=>[k,sum(w.applied[k],w.reaction[k])])),okay=Object.values(residuals).every(zero)
 return {consistent:okay,reason:okay?null:'Remaining rail wrench not balanced by separate retained restraint',residuals,pathReference:w.pathReference,
  suppliedIntervalConsistencyOnly:true,actualRestraintResistance:null,slidingSlotResistanceCredited:false,actualReleaseAuthority:false}
}
const sections=['contacts','axis','closure','route','otherWrench']
function evaluateState(v,source){
 if(!v||typeof v.stateToken!=='string'||!v.stateToken||v.configuration!=='shoe-locked-before-release'||!sections.every(k=>v[k]&&v[k].stateToken===v.stateToken))return reject('Mixed or missing same-state token, configuration or measurement group')
 const contact=commonDirectionalContact(v.contacts,source.geometry)
 if(!contact.consistent)return {consistent:false,reason:contact.reason,contact,actualReleaseAuthority:false}
 if(!contact.releaseDirectionEligible)return {consistent:false,reason:'Upward state may balance on other faces but cannot establish protected release through 4 mm open reversal',contact,actualReleaseAuthority:false}
 const rotation=nonnegativeInterval(v.closure.relativeSeatRotationRad)?v.closure.relativeSeatRotationRad[1]:NaN
 const axis=finiteAxisEnvelope(v.axis,source.geometry,rotation),closure=closureGate(v.closure,v.contacts,source,axis),route=routeGate(v.route,source),other=otherWrenchGate(v.otherWrench)
 const all=[axis,closure,route,other],consistent=all.every(x=>x.consistent)
 return {consistent,reason:consistent?null:all.find(x=>!x.consistent).reason,contact,axis,closure,route,otherWrench:other,actualReleaseAuthority:false}
}
function coversIntervals(outer,inner){
 if(interval(inner))return interval(outer)&&contains(outer,inner)
 if(Array.isArray(inner))return Array.isArray(outer)&&outer.length===inner.length&&inner.every((x,i)=>coversIntervals(outer[i],x))
 if(inner&&typeof inner==='object')return outer&&typeof outer==='object'&&Object.keys(inner).filter(k=>k!=='stateToken').every(k=>coversIntervals(outer[k],inner[k]))
 // The protected envelope must preserve direction, face and restraint path.
 return outer===inner
}

/** Specify an optional external signed-action ledger/coupling receipt binding
 * supplied by the current joint source consumer. It is NOT an actual whole-
 * house result and never authenticates asserted measurement. */
export function compileRenewalWitness({source=null,witness=null,externalReceipts=null,previous=null}={}){
 const checked=readRenewalWitnessSource()
 if(source!==null)assert.equal(digest(source),digest(checked),'Unreviewed renewal witness baseline')
 else source=checked
 if(externalReceipts!==null){assert(externalReceipts&&typeof externalReceipts==='object'&&Object.keys(externalReceipts).length>0&&Object.values(externalReceipts).every(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)),'Invalid external same-state receipt binding')}
 const bindings={checkpointSource:source.identity,sourcePins:source.sourcePins,split:source.splitReceipts.finiteBase,railGeometry:source.accessReceipts.railGeometry,externalReceipts}
 const expectedIdentity=digest(bindings)
 const receipts={retainedRailGeometry:source.accessReceipts.railGeometry,oldLocalPinComparison:source.pinReceipts.pinElastic,
  splitFiniteComparison:source.splitReceipts.finiteBase,protectedWitnessInput:expectedIdentity,conditionalWitness:null,unrelated:source.unrelated}
 let states=null,reason='No same-state measured witness; protected operation unqualified',consistent=false
 if(witness!==null){
  if(witness.schema!=='str-court-east-renewal-witness-input/1'||witness.scope!=='supplied-conditional-intervals-not-authenticated-measurement'||witness.inputIdentity!==expectedIdentity)reason='Stale or unauthenticated witness geometry/action identity'
  else if(!Array.isArray(witness.states)||witness.states.length!==3||!witness.states.every((v,i)=>v.id===protectedStateIds[i])||new Set(witness.states.map(v=>v.stateToken)).size!==3)reason='Both paired roof signs and a distinct entire protected operation envelope are required'
  else {
   states=witness.states.map(v=>({id:v.id,stateToken:v.stateToken,...evaluateState(v,source)}))
   const envelope=witness.states[2],covered=witness.states.slice(0,2).every(v=>sections.every(k=>coversIntervals(envelope[k],v[k])))
   consistent=states.every(v=>v.consistent)&&covered
   reason=consistent?null:states.find(v=>!v.consistent)?.reason??'Continuous protected operation envelope does not contain both signed same-state records'
   if(consistent)receipts.conditionalWitness=digest([bindings,witness,states])
  }
 }
 return {schema:'str-court-east-two-head-renewal-witness/1',source,bindings,inputIdentity:expectedIdentity,conditionalWitnessConsistent:consistent,reason,states,receipts,
  previousEvidence:previous?Object.keys(receipts).map(stage=>({stage,state:receipts[stage]!==null&&Object.hasOwn(previous,stage)&&digest(receipts[stage])===digest(previous[stage])?'retained':'withdrawn'})):null,
  sourceBudgetIsNotActualRailDemand:true,externalSameStateReceiptBound:externalReceipts!==null,actualJointLoadTransferAccepted:false,actualSameStateMeasurementAuthenticated:false,actualIndependentRailSupportVerified:false,
  actualCompleteFittedRenewalAccepted:false,actualMaterialAndAnchorResistance:null,actualRoofWallGridStateAccepted:false,actualFoundationResistance:null,actualReleaseAuthority:false,
  requirements:['Bind exact current geometry and correlated load ledger, including independent west cap/ground and relocated east host duties; never substitute horizontal guide loads for vertical rail demand.',
   'Measure rail force, sleeve and BOTH correct-direction cheek resultants, and actual force plane positions while shoe remains positively locked. Record exact same-state token for every grouped measurement.',
   'Measure full 2-axis finite insertion fit with uncertainty and loaded unintended contact separation; intended sleeve/cheek bearing is not an interference reserve.',
   'Establish a strictly downward continuous protected operating envelope covering both roof signs and every intermediate stage. Reversal/open 4 mm travel has no qualified catch.',
   'Bound every local, east-head, west-grid, wall, roof, thermal, disturbance and measurement closing contribution; positive unloaded standby gap across its entire stock and route must survive without cancellation credit.',
   'Measure fitted route throat, body, lift, dock, cheek/shoe clearance and all swept noncontact margins. No underneath worker, carrier release, sliding slot resistance or temporary support credited.',
   'Authenticate actual contact/stiffness/resistance, signed whole-house state and independent restraint separately. Even a consistent supplied interval example cannot authorize release.']}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const value=JSON.stringify(compileRenewalWitness(),null,2)+'\n',path=new URL('court-east-two-head-renewal-witness-replay.json',import.meta.url)
 if(process.argv.includes('--write'))writeFileSync(path,value)
 else if(process.argv.includes('--check'))assert.equal(hash(readFileSync(path)),hash(value),'Stale independent renewal witness replay')
 else process.stdout.write(value)
}
