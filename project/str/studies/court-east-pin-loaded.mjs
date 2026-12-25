/** G122 source-fed comparison of retained pin and standby shoe under rail demand.
 * No resistance, product or site admission. This is deliberately not a release
 * command: the actual installed reactions, stiffness and signed actions are absent. */
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readPinFirstSource,comparePinFirst} from './court-east-positive-pin-first.mjs'
import {readRailHostSource,compileRailHost} from './court-east-positive-rail-host.mjs'
import {readRailRenewalSources,compileRailRenewal} from './court-east-rail-renewal.mjs'
import {compareReverseActions} from './court-east-reverse-actions.mjs'
import {compileCollectorLoaded,readCollectorLoadedSource} from './court-east-collector-loaded.mjs'

const here=new URL('.',import.meta.url),read=n=>JSON.parse(readFileSync(new URL(n,here),'utf8'))
const stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v
const hash=v=>createHash('sha256').update(JSON.stringify(stable(v))).digest('hex')
const finite=v=>typeof v==='number'&&Number.isFinite(v)
const near=(a,b)=>Math.abs(a-b)<1e-7
const positive=v=>finite(v)&&v>0
const add=(a,b)=>a.map((v,i)=>v+b[i])
const verified=(a,b,name)=>assert.equal(hash(a),hash(b),'Stale '+name)
const files={bridge:'current-house-bridge.json',steel:'steel-precast-inputs.json',water:'../../had/studies/water-replan.json',pin:'court-east-positive-pin-first-replay.json',host:'court-east-positive-rail-host-replay.json',loadedCollector:'court-east-collector-loaded-replay.json'}

export function bindPinLoadedSource(records){
 const {bridge,steel,water,renewal,pin,host,collector,reverse,loadedCollector}=records
 const a=bridge.assumptions,m=a.railVariablePoint.match(/^(\d+(?:\.\d+)?)kN characteristic complete wet\/carriage designbudget \((\d+(?:\.\d+)?)ULS\), alltoonebridge andedge; actual combinedweight\/water must stayinside orreopen\. No hoist supportedovergallery\.$/)
 assert(m,'Missing exact rail design-budget semantics')
 const G=a.loadFactors[0],Q=a.loadFactors[1],P=Number(m[1]),U=Number(m[2])
 assert([G,Q,P,U,steel.steelEMpa,steel.steelYieldMpa].every(positive)&&near(P*Q,U),'Source rail factor or comparison stock changed')
 const rail=water.renewal.joint.railReference
 assert(rail.supportX.every((n,i)=>finite(n)&&(!i||n>rail.supportX[i-1]))&&rail.axesY.length===2,'Changed support sequence')
 assert(pin.candidate.reliefDepthMm===3&&pin.geometryComparisonPass&&pin.seat.lowestStandbySeparationAfterPinTravelMm>0,'No retained positive clearance comparison')
 assert.equal(pin.sourceIdentity,hashUnsorted(renewal),'Unbound retained renewal')
 assert.deepEqual(rail.axesY,[...rail.axesY].sort((a,b)=>a-b),'Changed rail axis ordering')
 assert.equal(host.railAt[0],rail.supportX[0],'No actual first station')
 assert.equal(host.railAt[1],Math.max(...rail.axesY),'No exact north rail axis')
 const frozenWater=readRailRenewalSources().water
 assert.equal(renewal.sources.water,frozenWater.blob,'Changed authenticated renewal water source')
 verified(water,JSON.parse(frozenWater.bytes),'authored HAD rail source')
 verified(pin,read(files.pin).independent,'retained pin comparison')
 verified(host,read(files.host),'retained host comparison')
 verified(loadedCollector,read(files.loadedCollector),'G122 loaded collector comparison')
 assert(!loadedCollector.signedControlsHeld&&loadedCollector.cases.length>0,'G122 loaded collector signed source held')
 const source={bridge,steel,water,renewal,pin,host,collector,reverse,loadedCollector,budget:{Gfactor:G,Qfactor:Q,characteristicPointKn:P,ultimatePointKn:U}}
 return {...source,identity:hash(source)}
}
const hashUnsorted=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export function readPinLoadedSource(){
 const p=readPinFirstSource(),storedPin=read(files.pin).independent
 verified(comparePinFirst(p),storedPin,'pin first')
 const h=readRailHostSource(),storedHost=read(files.host)
 verified(compileRailHost(h),storedHost,'retained host')
 const loadedCollector=read(files.loadedCollector);verified(compileCollectorLoaded(readCollectorLoadedSource()),loadedCollector,'G122 loaded collector')
 return bindPinLoadedSource({bridge:read(files.bridge),steel:read(files.steel),water:read(files.water),renewal:p.replay,pin:storedPin,host:storedHost,collector:h.collector,reverse:h.reverse,loadedCollector})
}

// Report a conditional influence envelope for the actual support stations,
// not an as-built axle or continuity model. For any contact over the stated
// body intervals we place ALL source allowance on one rail and local span.
export function railBudget(source){
 const {water,renewal,budget}=source,r=water.renewal.joint.railReference,s=r.supportX
 const axis=r.sectionVertical,b=r.sectionNS,t=r.wall,A=axis*b-(axis-2*t)*(b-2*t)
 assert(t>0&&axis>2*t&&b>2*t,'Invalid rail material geometry')
 const bodies=water.renewal.pieces.map(p=>({id:p.id,bodyX:p.bodyX,parkX:p.parkX,translation:p.translation,movingExtentX:[p.bodyX[0],p.parkX[1]]}))
 assert(bodies.every(p=>p.parkX[0]-p.bodyX[0]===p.translation&&p.parkX[1]-p.bodyX[1]===p.translation),'Changed moving extent')
 const x0=Math.min(...bodies.map(p=>p.bodyX[0])),xEnd=Math.max(...bodies.map(p=>p.parkX[1]))
 const [a,c]=s,L=c-a,e=a-x0
 assert(e>=0&&xEnd<=s.at(-1),'Unsupported rail extent')
 const bed=water.passage.bedEnds,grade=(bed[1][1]-bed[0][1])/(bed[1][0]-bed[0][0])
 // Density copied from the exact previous tool stock comparison only as an
 // assumed steel reference; end cap, connection and as-built takeoff omitted.
 const density=renewal.candidate.tool.assumedSteelDensityKgM3
 const q=A*1e-6*density*9.81/1000/1000*Math.hypot(1,grade) // kN/mm
 const w=q*(L+e),wAt=(x0+c)/2
 const reaction=(P,x,left,right)=>{const Rright=P*(x-left)/(right-left),Rleft=P-Rright;return {atXmm:x,leftXmm:left,rightXmm:right,pointKn:P,leftDownKn:Rleft,rightDownKn:Rright,forceResidualKn:P-Rleft-Rright,momentResidualKnm:(P*(x-left)-Rright*(right-left))/1000}}
 const dead= reaction(w,wAt,a,c)
 const spanEnds=s.slice(0,-1).map((x,i)=>[i===0?x0:x,s[i+1]])
 const envelopes=[budget.characteristicPointKn,budget.ultimatePointKn].map((P,i)=>{
  const factor=i===0?1:budget.Gfactor
  const pointCases=spanEnds.flatMap(([lo,hi],k)=>[lo,hi].map(x=>reaction(P,x,s[k],s[k+1])))
  const westOverhang=pointCases[0]
  return {stage:i===0?'characteristic budget + nominal represented permanent':'factored ULS design budget + nominal represented permanent',pointBudgetKn:P,permanentFactor:factor,pointCases,westOverhang,firstDownWithLocalBareRailKn:westOverhang.leftDownKn+factor*dead.leftDownKn,secondDownWithLocalBareRailKn:westOverhang.rightDownKn+factor*dead.rightDownKn,
   actualSimultaneousRailContactStations:null,actualRailContinuityAndBoundaryStiffness:null}
 })
 const I=(b*axis**3-(b-2*t)*(axis-2*t)**3)/12
 const axialGravityKn=budget.characteristicPointKn*Math.abs(grade)/Math.hypot(1,grade)
 return {rail:{reference:r,areaMm2:A,verticalIMm4:I,grade,movementSupportStationsMm:s,bodies,minimumMovingBodyXmm:x0,maximumMovingBodyXmm:xEnd,westerlyOverhangMm:e,firstSpanMm:L,referenceDensityKgM3:density,bareRepresentedSteelWeightKnPerM:q*1000,gradeGravityAlongRailKnAtPointBudget:axialGravityKn},localDeadComparison:{lengthMm:L+e,centroidXmm:wAt,weightKn:w,...dead},
  demandEnvelopes:envelopes,actualInstalledR1DuringReleaseKn:null,actualSignedSupportActions:null,actualWetCarriageMassAndWater:null,
  scope:'Point-budget influence for an isolated pin/roller span, including a conditional worst-west body point and represented bare rail length to X9300; not the actual continuous rail, wheel footprint or an adopted support reaction. No uplift magnitude at the first station has been sourced. The separate second-station negative reaction is not reassigned to the first. Longitudinal pull, thermal restraint, wheel capture and actual continuity are unresolved.'}
}

/** Full straight cylinder projected through a finite sleeve at arbitrary
 * relative axis tilt; the circumferential radial envelope consumes both
 * radius projection and the finite half-length slope. This is a rigid
 * adverse bound, not a claim that the actual loaded shaft remains straight. */
export function relativeFitGauge(g){
 const {diameterMm:d,sleeveLengthMm:L,nominalCheekSpanMm:N,minimumCheekSpanMm:W,minimumCentreGapMm:g0,maximumCheekDifferenceMm:delta,maximumMeasuredTrialDifferenceMm:trialDelta}=g
 assert([d,L,N,W,g0,delta,trialDelta].every(positive)&&N>=W,'Invalid relative fit gauge')
 const consumption=(x,b)=>{const tilt=Math.atan(x/b);return {tiltRad:tilt,tiltDeg:tilt*180/Math.PI,envelopeLossMm:d/2/Math.cos(tilt)-d/2+L/2*Math.tan(tilt)}}
 const limit=b=>{let lo=0,hi=b;for(let i=0;i<70;i++){const x=(lo+hi)/2;if(consumption(x,b).envelopeLossMm<g0)lo=x;else hi=x}return lo}
 const nom=consumption(delta,N),worst=consumption(delta,W),trial=consumption(trialDelta,W)
 return {...g,independentNominalTilt:nom,independentWorstTilt:worst,independentNominalEdgeReserveMm:g0-nom.envelopeLossMm,independentWorstEdgeReserveMm:g0-worst.envelopeLossMm,strictMaximumDifferenceAtNominalSpanMm:limit(N),strictMaximumDifferenceAtMinimumSpanMm:limit(W),measuredTrialWorstTilt:trial,measuredTrialEdgeReserveMm:g0-trial.envelopeLossMm,measuredTrialQualificationRequired:true,fullAxisGaugeMeasured:false,scope:'Exact cylinder envelope for rigid tilt across the finite sleeve; measured relative axis magnitude, centre radial clearance, unintended cheek/slot contacts and fitted loaded pose still required. Trial differential is an explicit tighter measured co-jig condition, not a weakened independent setting allowance.'}
}
export const pinChoices=[
 {id:'retained-16',diameterMm:16,cheekThicknessMm:10,cheekBottomBelowRailMm:90,cheekTopBelowRailMm:50},
 {id:'20-diameter-only',diameterMm:20,cheekThicknessMm:10,cheekBottomBelowRailMm:90,cheekTopBelowRailMm:50},
 {id:'22-diameter-only',diameterMm:22,cheekThicknessMm:10,cheekBottomBelowRailMm:90,cheekTopBelowRailMm:50},
 {id:'24-diameter-only',diameterMm:24,cheekThicknessMm:10,cheekBottomBelowRailMm:90,cheekTopBelowRailMm:50},
 {id:'20-reinforced-cheeks',diameterMm:20,cheekThicknessMm:15,cheekBottomBelowRailMm:95,cheekTopBelowRailMm:48},
 {id:'22-reinforced-cheeks',diameterMm:22,cheekThicknessMm:15,cheekBottomBelowRailMm:95,cheekTopBelowRailMm:48},
 {id:'24-reinforced-cheeks',diameterMm:24,cheekThicknessMm:15,cheekBottomBelowRailMm:95,cheekTopBelowRailMm:48},
 {id:'20-inward-cheeks-co-jig',diameterMm:20,cheekThicknessMm:15,cheekBottomBelowRailMm:97,cheekTopBelowRailMm:47,axisBelowRailTopMm:73,sideSpacingMm:5,sideSpacerMm:3,integralSleeveProjections:true},
 {id:'21-inward-cheeks-compact',diameterMm:21,cheekThicknessMm:15,cheekBottomBelowRailMm:96,cheekTopBelowRailMm:48,axisBelowRailTopMm:73,sideSpacingMm:5,sideSpacerMm:3,integralSleeveProjections:true},
 {id:'21-inward-cheeks-co-jig',diameterMm:21,cheekThicknessMm:15,cheekBottomBelowRailMm:97,cheekTopBelowRailMm:47,axisBelowRailTopMm:73,sideSpacingMm:5,sideSpacerMm:3,integralSleeveProjections:true},
 {id:'22-inward-cheeks-co-jig',diameterMm:22,cheekThicknessMm:15,cheekBottomBelowRailMm:97,cheekTopBelowRailMm:47,axisBelowRailTopMm:73,sideSpacingMm:5,sideSpacerMm:3,integralSleeveProjections:true},
 {id:'26-no-longitudinal-reserve',diameterMm:26,cheekThicknessMm:15,cheekBottomBelowRailMm:95,cheekTopBelowRailMm:48}
]
const boxDims=b=>[b[3]-b[0],b[4]-b[1],b[5]-b[2]]
function sectionRhs(B,H,t){return {A:B*H-(B-2*t)*(H-2*t),I:(B*H**3-(B-2*t)*(H-2*t)**3)/12,Z:(B*H**3-(B-2*t)*(H-2*t)**3)/(6*H)}}
// Point load on a simply supported beam. E and comparison yield are source
// portal-study values, not the pin's metallurgy. Euler bending only and a
// separately labelled ideal gross round shear comparison, not a stress proof.
function beamPoint(P,l,I,Z,E,a=l/2){
 const b=l-a,M=P*a*b/l
 return {bendingStressMPa:M/Z,bendingDisplacementAtLoadMm:P*a*a*b*b/(3*E*I*l),momentNmm:M}
}
function cantileverPoint(P,l,I,Z,E){return {bendingStressMPa:P*l/Z,bendingDisplacementMm:P*l**3/(3*E*I),rootRotationRad:P*l*l/(2*E*I)}}

export function comparePinStock(source,demands,choice){
 const {renewal,pin,steel,budget}=source,d=choice.diameterMm
 assert([d,choice.cheekThicknessMm,choice.cheekBottomBelowRailMm,choice.cheekTopBelowRailMm].every(positive),'Invalid trial stock')
 const k=renewal.candidate.pin,c={...renewal.candidate,pin:{...k,diameterMm:d,sleeveInnerMm:d+2,sleeveOuterMm:d+8,slotHeightMm:d+2,retainerDiameterMm:d+8,verticalOffsetMm:(2/2)-pin.candidate.sleeveGapMm,cheekSlotCentreAbovePinMm:(2/2)-pin.candidate.cheekGapMm,cheekThicknessMm:choice.cheekThicknessMm,cheekBottomBelowRailMm:choice.cheekBottomBelowRailMm,cheekTopBelowRailMm:choice.cheekTopBelowRailMm,axisBelowRailTopMm:choice.axisBelowRailTopMm??k.axisBelowRailTopMm,sideSpacingMm:choice.sideSpacingMm??k.sideSpacingMm,sideSpacerMm:choice.sideSpacerMm??k.sideSpacerMm}}
 // New stock explicitly replayed against exact HAD/MAT route and retained head.
 const r=compileRailRenewal(readRailRenewalSources(),c,renewal),p=r.pin,f=r.fork
 const keys=['retainerTopToMovingAfter45Mm','cheekLowerLigamentMm','cheekUpperLigamentMm','bottomLigamentMm','topLigamentMm','longitudinalReserveMm','retainerShoulderReserveMm','retainerCheekAxialGapMm','cheekTopToMovingAfter45Mm','sleeveTopToMovingAfter45Mm','sidePlayMm']
 const geom={pin:p,forkGeometry:{shoeLiftClearOfAllRisersAfter45Mm:f.shoeLiftClearOfAllRisersAfter45Mm,cheekToShoeTopAfterShopMm:f.cheekToShoeTopAfterShopMm,dockingRailReserveMm:r.transport.dockingRailReserveMm,toolFittedGaugeMm:r.transport.fittedGaugeMm,adverseThroatMm:r.transport.adverseThroatMm,sideSpacerAtShopComparisonMm:c.pin.sideSpacerMm-r.candidate.shopRelativeMm},cheeks:f.cheeks,risers:f.risers,returnBox:f.returnBox,dropBox:f.retainedDropBox,allPinReservesPositive:keys.every(n=>positive(p[n])),forkReserves:r.geometryChecks.fork,routeFits:['fork','access','toolStock','head','seat','preconditions'].every(n=>r.geometryChecks[n]),retainedHeadUnchanged:hash(r.head)===hash(renewal.head),transportUnchanged:hash(r.transport)===hash(renewal.transport),matchedShoeUndersideAndLockUnchanged:hash(r.seat.lockGeometry)===hash(pin.seat.originalLockGeometry)&&f.matchedUndersideResidualMm===0,retainedShoeBodyUnchanged:hash(r.seat.bodyBox)===hash(pin.seat.retainedBodyBoundingBox),priorZeroGapCriterionFails:r.geometryChecks.independentPin===false}
 const A=Math.PI*d*d/4,I=Math.PI*d**4/64,Z=I/(d/2),E=steel.steelEMpa,fy=steel.steelYieldMpa
 const nominalCentres=p.cheekY.map(y=>(y[0]+y[1])/2),outerSpan=p.cheekY[1][1]-p.cheekY[0][0],centreSpan=nominalCentres[1]-nominalCentres[0]
 const bearingPlaneBounds={nominalCentres,centreSpanMm:centreSpan,outerEdgeSpanMm:outerSpan,railSleeveContactExtentYmm:p.railY}
 const collar=c.pin.sideSpacerMm,integral=choice.integralSleeveProjections===true,sleeveY=integral?[p.railY[0]-collar,p.railY[1]+collar]:p.railY
 const spacerGeometry=integral?{type:'one integral projecting transverse sleeve; no loose washer or friction credited',sleeveYmm:sleeveY,railYmm:p.railY,cheekYmm:p.cheekY,projectionEachMm:collar,nominalAxialGapEachMm:[sleeveY[0]-p.cheekY[0][1],p.cheekY[1][0]-sleeveY[1]],minimumAxialGapAfterShopMm:Math.min(sleeveY[0]-p.cheekY[0][1],p.cheekY[1][0]-sleeveY[1])-r.candidate.shopRelativeMm,outerRadiusMm:c.pin.sleeveOuterMm/2,innerRadiusMm:c.pin.sleeveInnerMm/2,actualWearLateralRestraintAndWeldAccepted:false}:{type:'retained source side-spacer dimension only',sleeveYmm:sleeveY,actualWearLateralRestraintAndWeldAccepted:false}
 geom.integralSpacerRouteReserve=integral?positive(spacerGeometry.minimumAxialGapAfterShopMm):true
 const pointSharingExtremes=[p.cheekY[0][0],p.cheekY[0][1]].flatMap(left=>[p.cheekY[1][0],p.cheekY[1][1]].flatMap(right=>sleeveY.map(y=>(y-left)/(right-left))))
 const maxFraction=Math.max(...pointSharingExtremes,...pointSharingExtremes.map(v=>1-v))
 const slopeLossMm=Math.abs(demands.rail.grade)*(k.movementMm+k.longitudinalSettingMm)
 const fitAxis=relativeFitGauge({diameterMm:d,sleeveLengthMm:sleeveY[1]-sleeveY[0],nominalCheekSpanMm:centreSpan,minimumCheekSpanMm:p.cheekY[1][0]-p.cheekY[0][1],minimumCentreGapMm:pin.pin.sleeveDownGapRangeMm[0],maximumCheekDifferenceMm:pin.pin.possibleDifferentialCheekGapMm,maximumMeasuredTrialDifferenceMm:.20})
 const assemblyMotion={slopeLossMm,freeFullSignedReversalMm:c.pin.sleeveInnerMm-d+c.pin.slotHeightMm-d,maximumDownFromAssemblyMm:pin.pin.worstTravelToBothCheeksMm,maximumUpFromAssemblyMm:pin.pin.sleeveUpGapRangeMm[1]+pin.pin.eachCheekUpGapRangeMm[1],minimumStandbyGapAfterTakeupAndSlopeMm:pin.seat.lowestStandbySeparationAfterPinTravelMm-slopeLossMm,minimumMovingProfileGapAfterTakeupAndSlopeMm:p.cheekTopToMovingAfter45Mm-pin.pin.worstTravelToBothCheeksMm-slopeLossMm,oneCheekUnbalancedMomentKnmPerKn:nominalCentres.map(y=>(source.host.railAt[1]-y)/1000),nominalPinBendingSensitivityMmPerKn:[p.cheekY[1][0]-p.cheekY[0][1],centreSpan,outerSpan].map(l=>({spanMm:l,centreDisplacementMmPerKn:beamPoint(1000,l,I,Z,E).bendingDisplacementAtLoadMm})),actualOneCheekReleasePermitted:false,actualFullSignReversalQualified:false}
 const S=f.returnBox,[B,,H]=boxDims(S),drop=boxDims(f.retainedDropBox),e=Math.abs(source.host.candidate.centre[1]-source.host.railAt[1])
 const [dropB,dropH,dropT]=source.water.renewal.joint.railReference.postSection
 const dropSect=sectionRhs(dropB,dropH,dropT),Iret=B*H**3/12,Zret=B*H**2/6
 const slotLength=k.slotLengthMm
 const rail=demands.rail.reference,railA=demands.rail.areaMm2,railI=demands.rail.verticalIMm4,wall=rail.wall,railH=rail.sectionVertical,hole=c.pin.sleeveOuterMm,holeA=2*wall*hole,holeY=railH-c.pin.axisBelowRailTopMm,netA=railA-holeA,netCy=(railA*railH/2-holeA*holeY)/netA,netI=railI-2*wall*hole**3/12-holeA*(holeY-railH/2)**2-netA*(netCy-railH/2)**2
 const railHole={sleeveOuterMm:hole,sleeveInnerMm:c.pin.sleeveInnerMm,sleeveAnnulusMm2:Math.PI*(hole**2-c.pin.sleeveInnerMm**2)/4,sidewallsThicknessMm:wall,grossAreaMm2:railA,netAreaAtHoleCentreMm2:netA,netAreaRemovedFraction:holeA/railA,netCentroidAboveRailBottomMm:netCy,netSecondMomentMm4:netI,netSectionModulusTopMm3:netI/(railH-netCy),netSectionModulusBottomMm3:netI/netCy,lowerHoleEdgeToInnerFlangeMm:p.bottomLigamentMm-wall,upperHoleEdgeToInnerFlangeMm:p.topLigamentMm-wall,netVerticalSidewallShearAreaMm2:2*wall*(railH-2*wall-hole),fullTwoSidewallOpeningPerimeterMm:2*Math.PI*hole,actualWeldDevelopmentAndTubeLocalFailureAccepted:false}
 assert([railHole.netAreaAtHoleCentreMm2,railHole.netSecondMomentMm4,railHole.lowerHoleEdgeToInnerFlangeMm,railHole.upperHoleEdgeToInnerFlangeMm].every(positive),'Hole consumes finite rail stock')
 const row=(name,load)=> {
  const F=1000*load
  const round=beamPoint(F,outerSpan,I,Z,E)
  const sectionDemand={grossPinAreaMm2:A,grossPinIMm4:I,grossPinZMm3:Z,spanMm:outerSpan,maximumSymmetricBendingStressMPa:round.bendingStressMPa,maxIdealBendingDisplacementMm:round.bendingDisplacementAtLoadMm,
    grossDoubleShearAverageMPa:F/(2*A),grossMaxFaceShearAverageMPa:maxFraction*F/A,isolatedFaceShearAverageMPa:F/A,
    grossElasticVMAtOuterFibreMPa:round.bendingStressMPa,disjointPeakShearCentreNotAddedToBending:true}
  const strip=(height,fraction)=>{const width=choice.cheekThicknessMm,area=width*height,ci=width*height**3/12,cz=width*height**2/6;return {...beamPoint(fraction*F,slotLength,ci,cz,E),grossAreaMm2:area,grossIMm4:ci,grossZMm3:cz,projectedPinBearingStressMPa:fraction*F/(d*width),share:fraction}}
  const cheeks={lowerSymmetric:strip(p.cheekLowerLigamentMm,.5),upperSymmetric:strip(p.cheekUpperLigamentMm,.5),lowerBothContactExtreme:strip(p.cheekLowerLigamentMm,maxFraction),upperBothContactExtreme:strip(p.cheekUpperLigamentMm,maxFraction),lowerOneCheekBeforeSecondSeated:strip(p.cheekLowerLigamentMm,1),upperOneCheekBeforeSecondSeated:strip(p.cheekUpperLigamentMm,1)}
  const riserLengths=f.risers.map(a=>a[5]-a[2]),riserAreas=f.risers.map(a=>(a[3]-a[0])*(a[4]-a[1])),riserAxialMax=Math.max(...riserLengths.map((l,i)=>F*l/(E*riserAreas[i])))
  const returnGross=cantileverPoint(F,e,Iret,Zret,E),dropGross={...dropSect,axialStressMPa:F/dropSect.A,axialDisplacementMm:F*drop[2]/(E*dropSect.A),bendingStressMPa:F*e/dropSect.Z,bendingEndRotationRad:F*e*drop[2]/(E*dropSect.I)}
  // The return bends/rotates with respect to the concrete host and may also
  // differ locally between four risers and the ledge. Do NOT count its entire
  // rigid/common translation as relative rail-shoe movement.
  // The same low return supports the risers and shoe ledge. A common
  // vertical displacement cancels; estimate chord-vs-local-curvature
  // differential for the full-width gross plate and a 50mm strip sensitivity
  // (the latter is not an asserted working width).
  const returnDifferential=effectiveWidth=>{
   const IE=E*effectiveWidth*H**3/12,hostY=source.host.candidate.centre[1]
   const delta=(x,a,P)=>x<=a?P*x*x*(3*a-x)/(6*IE):P*a*a*(3*x-a)/(6*IE)
   const samples=[...p.cheekY[0]].flatMap(left=>[...p.cheekY[1]].flatMap(right=>[sleeveY[0],(sleeveY[0]+sleeveY[1])/2,sleeveY[1]].map(y=>{
    const fr=(y-left)/(right-left),x1=hostY-left,x2=hostY-right,x=hostY-y
    const at=t=>delta(t,x1,(1-fr)*F)+delta(t,x2,fr*F),chord=(1-fr)*at(x1)+fr*at(x2)
    return {leftYmm:left,rightYmm:right,resultantYmm:y,relativeClosingMm:chord-at(x)}
   })))
   const controllingSample=samples.reduce((a,b)=>b.relativeClosingMm>a.relativeClosingMm?b:a);return {effectiveWidthMm:effectiveWidth,maxPositiveDifferentialAtSampleMm:Math.max(0,controllingSample.relativeClosingMm),controllingSample,sampleCount:samples.length}
  }
  const plateCurvatureFullWidth=returnDifferential(B),plateCurvature50mmSensitivity=returnDifferential(50)
  const localElasticRoundPlusStripPlusRiser=round.bendingDisplacementAtLoadMm+cheeks.lowerBothContactExtreme.bendingDisplacementAtLoadMm+riserAxialMax+plateCurvatureFullWidth.maxPositiveDifferentialAtSampleMm
  const limits={sameDirectionMinimumGeometricStandbyGapMm:pin.seat.lowestStandbySeparationAfterPinTravelMm,minimumGeometricStandbyGapAfterSlopeMm:assemblyMotion.minimumStandbyGapAfterTakeupAndSlopeMm,idealLocalBendingAndAxialOnlyMm:localElasticRoundPlusStripPlusRiser,idealFullWidthPlateCurvatureDifferentialMm:plateCurvatureFullWidth.maxPositiveDifferentialAtSampleMm,ideal50mmPlateStripCurvatureDifferentialSensitivityMm:plateCurvature50mmSensitivity.maxPositiveDifferentialAtSampleMm,remainingAfterNarrowStripSensitivityMm:assemblyMotion.minimumStandbyGapAfterTakeupAndSlopeMm-localElasticRoundPlusStripPlusRiser+plateCurvatureFullWidth.maxPositiveDifferentialAtSampleMm-plateCurvature50mmSensitivity.maxPositiveDifferentialAtSampleMm,remainingAfterIdealKnownComponentsMm:assemblyMotion.minimumStandbyGapAfterTakeupAndSlopeMm-localElasticRoundPlusStripPlusRiser,remainingMovingProfileAfterTakeupSlopeAndIdealLocalComponentsMm:assemblyMotion.minimumMovingProfileGapAfterTakeupAndSlopeMm-localElasticRoundPlusStripPlusRiser,unquantifiedLocalDifferentialReturnAndLedgeMm:null,unquantifiedActualRangeContactPipeWeldRailAndHostMm:null}
  return {name,loadKn:load,sectionDemand,railHoleLocalDemand:{grossSleeveProjectedBearingMPa:F/(d*(sleeveY[1]-sleeveY[0])),projectedSidewallSleeveBearingMPa:F/(2*wall*hole),netVerticalWallAverageShearMPa:F/railHole.netVerticalSidewallShearAreaMm2,actualConcentratedBearingWeldAndOvalisationAccepted:false},cheeks,risers:{idealMaxSingleRiserAxialMm:riserAxialMax,actualBucklingWeldAndEndFixityAccepted:false},returnGross:{widthMm:B,thicknessMm:H,leverMm:e,...returnGross,plateCurvatureFullWidth,plateCurvature50mmSensitivity},dropGross,limits,comparisonBenchmarkNotActualMaterial:{pinGrossUnder275:round.bendingStressMPa<fy,cheekDownBothContactUnder275:cheeks.lowerBothContactExtreme.bendingStressMPa<fy,cheekDownSingleContactUnder275:cheeks.lowerOneCheekBeforeSecondSeated.bendingStressMPa<fy,cheekReverseBothContactUnder275:cheeks.upperBothContactExtreme.bendingStressMPa<fy,cheekReverseSingleContactUnder275:cheeks.upperOneCheekBeforeSecondSeated.bendingStressMPa<fy,returnGrossUnder275:returnGross.bendingStressMPa<fy,dropGrossUnder275:dropGross.axialStressMPa+dropGross.bendingStressMPa<fy}}
 }
 const rows=[row('conditional bare rail reaction at first station, not measured release demand',demands.localDeadComparison.leftDownKn),...demands.demandEnvelopes.map(v=>row(v.stage,v.firstDownWithLocalBareRailKn))]
 const localRailBending=demands.demandEnvelopes.map(v=>{const e=demands.rail.westerlyOverhangMm,wd=demands.rail.bareRepresentedSteelWeightKnPerM/1000*v.permanentFactor,M=(v.pointBudgetKn*e+wd*e**2/2)*1000;return {name:v.stage,conditionalOverhangHoggingNmm:M,netHoleCentreBendingStressMPa:Math.max(M/railHole.netSectionModulusTopMm3,M/railHole.netSectionModulusBottomMm3),actualCutSleeveLocalCombinedCapacityAccepted:false}})
 const dimensionRoutePass=Object.entries(geom).filter(([k,v])=>typeof v==='boolean').every(([,v])=>v)
 return {choice,compiledCandidate:c.pin,geometry:geom,spacerGeometry,dimensionRoutePass,fullIndependentSettingFit:fitAxis.independentNominalEdgeReserveMm>0&&fitAxis.independentWorstEdgeReserveMm>0,conditionalMeasuredAxisComparisonPass:fitAxis.measuredTrialEdgeReserveMm>0,fullAxisFitRequiresMeasuredControl:true,geometryComparisonPass:dimensionRoutePass&&fitAxis.independentNominalEdgeReserveMm>0&&fitAxis.independentWorstEdgeReserveMm>0,fitAxis,assemblyMotion,railHole:{...railHole,localRailBending},bearingPlaneBounds,maximumBothCheekGeometricForceFraction:maxFraction,nominalMaterialComparison:{EMPa:E,YieldMPa:fy,scope:'Source ordinary portal steel comparison; no actual pin or local component grade or resistance, no stress concentration, notch, contact, weld, fatigue or factors inferred.'},rows,actualMaterialAndContactLawAccepted:false,actualIndependentSupportVerified:false,physicalRenewalAccepted:false,structuralAdequacyAccepted:false}
}

function combinedHost(source,demands,prior=false){
 const host=source.host,controls=prior?source.collector.actions.cases:source.loadedCollector.cases,reverse=source.reverse
 const u=host.signed.find(x=>x.railDownKn===1),downShare=u.p37ProjectionKn,d36=u.p36DirectProjectionKn
 const rows=[]
 for(const k of controls){
  const base=k.control
  assert.equal(base.sourceIdentity,reverse.sourceIdentity,'Unbound same-case signed control')
  for(const action of [...demands.demandEnvelopes.map(v=>({kind:v.stage,downKn:v.firstDownWithLocalBareRailKn})),{kind:'signed geometry-only unit upward; magnitude not source operating action',downKn:-1}]){
   const D=action.downKn,control=structuredClone(base)
   control.id=base.id+'/pin-loaded/'+action.kind
   const m=u.unresolvedLocalGirderMomentKnm.map(v=>D*v),toLower=[0,0,-D*downShare]
   control.actions=control.actions.map(a=>({...a,caseId:control.id,...(a.id==='lower-grid'?{forceKn:add(a.forceKn,toLower),momentKnm:add(a.momentKnm,m)}:{})}))
   const result=compareReverseActions(reverse,control),unit=host.contactChecks.find(h=>Math.sign(h.railDownKn)===Math.sign(D)),P=Math.abs(D)
   rows.push({signedControlId:base.id,controlIdentity:hash(base),addedDiaphragmKg:prior?null:k.addedDiaphragmKg,conditionalAction:action,head:{railDownKn:D,eccentricMomentXKnm:P*unit.railMomentXKnm,rodRowTensionKn:P*unit.rodRowTensionKn,tensionPerRodKn:P*unit.tensionEachKn,stripCompressionKn:P*unit.stripCompressionKn,uniformStripComparisonMPa:P*unit.illustrativeUniformStripPressureMPa,actualResistanceAccepted:false},directP36DownKn:d36*D,transferredP37ProjectionDownKn:downShare*D,unresolvedLocalGirderMomentKnm:m,verticalPartitionResidualKn:D-D*d36-D*downShare,lowerComparison:result.lower.heads,unresolvedLowerStockContained:result.lowerStockContained,negativeLowerHeadIds:result.lower.negativeHeadIds,accountingResidual:result.fullWrenchResidual,actualCombinedLoadsAccepted:false})
  }
 }
 return {sourceControlSet:prior?'retained prior G121 host control':'G122 44×90×6 plus finite diaphragm added mass same-case controls',controlSourceIdentity:prior?hash(source.collector.actions):source.loadedCollector.sourceIdentity,sourceReceipts:prior?null:source.loadedCollector.receipts,scope:'Exact signed controls paired with conditional rail design budget comparison or unit reverse geometry control, without adding native G/Q cuts or previously applied stock again. These are not measured or site actions and are not accepted simultaneous structural loads. P36 direct reaction stays distinct; residual local moment retained.',rows}
}

/** Strict mechanical consistency gate for a future measured witness. This
 * never certifies release. Intervals must be measured in the same actual
 * signed load state with shoe locked; equilibrium and moment uncertainty
 * intervals must contain zero. Full operation-state range and actual component
 * resistance still need separate acceptance, not a user-supplied boolean. */
export function inspectLockedWitness(v,comparison=null){
 if(v===null||v===undefined)return {consistent:false,reason:'missing measured witness',actualReleaseAuthority:false}
 const m=Array.isArray,valid=x=>m(x)&&x.length===2&&x.every(finite)&&x[0]<=x[1]
 const fail=reason=>({consistent:false,reason,actualReleaseAuthority:false})
 if(!comparison||!comparison.dimensionRoutePass)return fail('no bound dimension-route comparison')
 if(v.state!=='locked-shoe-before-release'||!['same-state-signed-down','same-state-signed-up'].includes(v.signedState)||!valid(v.railDemandKn)||!valid(v.protectedStateRailDemandKn)||!valid(v.sleeveReactionKn)||!m(v.eachCheekReactionKn)||v.eachCheekReactionKn.length!==2||!v.eachCheekReactionKn.every(valid)||!valid(v.minimumShoeClearanceMm)||!valid(v.additionalRelativeClosingTravelMm)||!valid(v.railResultantYmm)||!m(v.cheekResultantYmm)||v.cheekResultantYmm.length!==2||!v.cheekResultantYmm.every(valid))return fail('missing or malformed same-state signed intervals')
 if(v.signedState!=='same-state-signed-down'||v.protectedStateRailDemandKn[0]<=0||v.railDemandKn[0]<v.protectedStateRailDemandKn[0]||v.railDemandKn[1]>v.protectedStateRailDemandKn[1])return fail('strictly downward protected renewal interval not demonstrated; open 4mm reversal unqualified')
 const p=v.railDemandKn,q=v.sleeveReactionKn,rr=v.eachCheekReactionKn
 if(![p,q,...rr].every(x=>x[0]>0))return fail('not strict loading through both cheek faces and sleeve')
 if(v.minimumShoeClearanceMm[0]<=0||v.additionalRelativeClosingTravelMm[0]<0||v.minimumShoeClearanceMm[0]<=v.additionalRelativeClosingTravelMm[1])return fail('shoe contact or unresolved reserve under further closing movement')
 // A relative full-axis gauge, including possible arbitrary-axis tilt, is
 // required in addition to the differential cheek measurement. Its measured
 // reserve is the full path of UNINTENDED interferences before signed seating;
 // the intentionally loaded bearing faces are evaluated by reactions below.
 const g=v.axisGauge
 if(!g||!valid(g.cheekDifferentialMm)||!valid(g.sleeveCentreRadialClearanceMm)||!valid(g.relativeAxisTiltMagnitudeRad)||!valid(g.minimumUnintendedAssemblyAndFittedContactReserveMm)||g.cheekDifferentialMm[0]<0||g.relativeAxisTiltMagnitudeRad[0]<0||g.cheekDifferentialMm[1]>comparison.fitAxis.maximumMeasuredTrialDifferenceMm||g.minimumUnintendedAssemblyAndFittedContactReserveMm[0]<=0)return fail('missing or adverse full relative pose gauge')
 const theta=g.relativeAxisTiltMagnitudeRad[1],boundTilt=Math.atan(g.cheekDifferentialMm[1]/comparison.fitAxis.minimumCheekSpanMm)
 if(theta>=Math.PI/2)return fail('invalid relative axis tilt')
 const adverse=Math.max(theta,boundTilt),radius=comparison.choice.diameterMm/2,loss=radius/Math.cos(adverse)-radius+comparison.fitAxis.sleeveLengthMm/2*Math.tan(adverse)
 if(g.sleeveCentreRadialClearanceMm[0]<=loss)return fail('unintended finite sleeve end interference')
 const contained=(x,e)=>x[0]>=e[0]&&x[1]<=e[1],stock=comparison.geometry.pin
 if(!contained(v.railResultantYmm,comparison.spacerGeometry.sleeveYmm)||!v.cheekResultantYmm.every((x,i)=>contained(x,stock.cheekY[i])))return fail('reaction plane outside actual finite sleeve/cheek stock')
 const minus=(a,b)=>[a[0]-b[1],a[1]-b[0]],sum=(a,b)=>[a[0]+b[0],a[1]+b[1]],prod=(a,b)=>{const x=a.flatMap(y=>b.map(z=>y*z));return [Math.min(...x),Math.max(...x)]},zero=x=>x[0]<=0&&x[1]>=0
 if(v.cheekResultantYmm[0][1]>=v.railResultantYmm[0]||v.cheekResultantYmm[1][0]<=v.railResultantYmm[1])return fail('unbracketed sleeve or nonphysical cheek reaction planes')
 const ctr=(stock.railY[0]+stock.railY[1])/2,local=x=>x.map(y=>y-ctr)
 const split=sum(...rr),force=[minus(p,q),minus(p,split)],moment=minus(prod(p,local(v.railResultantYmm)),sum(prod(rr[0],local(v.cheekResultantYmm[0])),prod(rr[1],local(v.cheekResultantYmm[1]))))
 // Force and moment feasibility must share ONE P. Separate residual
 // intervals can each contain zero at incompatible values (e.g. P1..2,
 // sleeve1 and cheeks2). For positive contacts with the sleeve bracketed,
 // geometry gives exact admissible right-share interval. All lower and
 // upper bounds on Rright are affine in P; intersect every pair.
 let plo=Math.max(p[0],q[0],split[0]),phi=Math.min(p[1],q[1],split[1])
 const [L,R]=v.cheekResultantYmm,S=v.railResultantYmm
 const tmin=(S[0]-L[1])/(R[1]-L[1]),tmax=(S[1]-L[0])/(R[0]-L[0])
 assert(tmin>0&&tmax<1&&tmax>=tmin,'Nonphysical reaction share range')
 const lows=[[0,rr[1][0]],[1,-rr[0][1]],[tmin,0]],highs=[[0,rr[1][1]],[1,-rr[0][0]],[tmax,0]]
 for(const [a,b] of lows)for(const [c,d] of highs){
  const u=a-c,w=d-b
  if(Math.abs(u)<1e-14){if(w<0)return fail('force/moment equality excluded by common measured intervals')}
  else if(u>0)phi=Math.min(phi,w/u);else plo=Math.max(plo,w/u)
 }
 if(plo>phi+1e-10||!force.every(zero)||!zero(moment))return fail('force/moment equality excluded by common measured intervals')
 const P=(plo+phi)/2,rlow=Math.max(...lows.map(([a,b])=>a*P+b)),rhigh=Math.min(...highs.map(([a,b])=>a*P+b)),Rr=(rlow+rhigh)/2,Rl=P-Rr,t=Rr/P
 const yl=(1-t)*L[0]+t*R[0],yh=(1-t)*L[1]+t*R[1],yr=(Math.max(S[0],yl)+Math.min(S[1],yh))/2,alpha=near(yh,yl)?0:(yr-yl)/(yh-yl)
 const yleft=L[0]+alpha*(L[1]-L[0]),yright=R[0]+alpha*(R[1]-R[0])
 assert(near(P-Rl-Rr,0)&&near(P*(yr-ctr)-Rl*(yleft-ctr)-Rr*(yright-ctr),0),'Failed constructive simultaneous witness')
 return {consistent:true,scope:'mechanical consistency of supplied intervals only; not authenticated as measurement, contact uniqueness, resistance, full state range, no-worker release approval or actual support authority',forceIntervalsKn:force,momentIntervalAboutSleeveCentreKnMm:moment,commonForceIntervalKn:[plo,phi],geometricRightShareInterval:[tmin,tmax],constructiveBalance:{railDemandKn:P,sleeveReactionKn:P,cheekReactionsKn:[Rl,Rr],railResultantYmm:yr,cheekResultantYmm:[yleft,yright]},relativeAxisGaugeReserveMm:g.sleeveCentreRadialClearanceMm[0]-loss,strictDirectionalSequenceComparison:true,actualReleaseAuthority:false}
}

export function compilePinLoaded(source,{choices=pinChoices,witness=null,previous}={}){
 const {identity,...records}=source
 assert.equal(identity,hash(records),'Stale pin-loaded source identity')
 const demands=railBudget(source)
 const comparisons=choices.map(c=>comparePinStock(source,demands,c)),signed=combinedHost(source,demands),priorSigned=combinedHost(source,demands,true)
 const eligible=comparisons.filter(c=>c.dimensionRoutePass&&c.conditionalMeasuredAxisComparisonPass&&c.rows[2].limits.remainingAfterNarrowStripSensitivityMm>0&&Object.values(c.rows[2].comparisonBenchmarkNotActualMaterial).every(Boolean))
 const selected=eligible.sort((a,b)=>a.choice.diameterMm-b.choice.diameterMm||(a.choice.cheekBottomBelowRailMm-a.choice.cheekTopBelowRailMm)-(b.choice.cheekBottomBelowRailMm-b.choice.cheekTopBelowRailMm))[0]??null
 const local=inspectLockedWitness(witness,selected)
 const receipts={railBudget:hash([source.bridge.assumptions.railVariablePoint,source.budget,demands]),pinElastic:hash([source.steel.steelEMpa,source.steel.steelYieldMpa,comparisons]),signedHost:hash(signed),priorSignedHost:hash(priorSigned),retainedCollectorControl:hash([source.loadedCollector.sourceIdentity,source.loadedCollector.receipts]),lockedWitness:hash([source.pin.seat,demands,comparisons,witness,local]),retainedShoeAndTool:hash([source.pin.seat,source.renewal.transport,source.renewal.toolStock]),unrelatedHaunch:hash(source.renewal.receipts.find(x=>x.stage==='unrelated-haunch-source'))}
 return {schema:'str-court-east-pin-loaded/1',sourceIdentity:identity,sourceFiles:files,priorCheckpoint:'78fea21d1f9d22fc6316e734786ae17282d65254',sourceEvidence:{bridge:hash(source.bridge),steel:hash(source.steel),water:source.renewal.sources.water,pin:hash(source.pin),host:hash(source.host),loadedCollector:hash(source.loadedCollector)},demands,comparisons,selectedComparativeStockId:selected?.choice.id??null,selectionScope:'Smallest tested integer diameter then least cheek height under discrete gross portal-material benchmark and conditional measured-axis/route sensitivity. No actual grade, resistance, dynamic reversal or release admission; all original full independent-fit envelopes fail.',signedHost:signed,retainedPriorSignedHost:priorSigned,lockedWitness:local,receipts,previousEvidence:previous?Object.entries(previous).map(([stage,receipt])=>({stage,state:receipt===receipts[stage]?'retained':'withdrawn'})):[],
  sequenceRequirements:['Determine as-built rail attachment/continuity, wheel footprints, permanent weights, signed operating/renewal actions and actual displacement/contact bounds for the same state. The source 5kN allowance is not an actual measurement.','Fit pin before E body assembly; retain both positively captured ends. Remove modules and shields by existing qualified independent N/E procedure, with the standby shoe still positively locked. No underbeam worker/temporary support.','Before touching lock, verify the settled sleeve and both correct-direction cheek face contacts actually carry the entire independent rail resultant, measured on the same signed state; every part of shoe remains unloaded with positive measured residual gap throughout subsequent disturbance. No uplift magnitude assumed.','This proof is invalid if sign reverses across the open gap, if a cheek unseats or the rail closes the standby gap. Re-prove the correct contact faces, signed force/moment and displacement before release, and exclude unbounded state changes while shoe removed; no fallback catch is credited during renewal.','Reinstall and positively lock the shoe before ending protected state, verify unloaded separation and restored signed complete load path before E reentry.'],
  unknowns:['Full wet/empty mass and assembly takeoff; concurrent wind and draw actions, signed support contact stiffness, rail continuity and actual force/displacement field.','Pin and sleeve material, ovalisation, cheek net-section/frame interaction, weld strength/fatigue, retained return differential stiffness, drop/host and headed anchors development, girder/pads/ground.','Differential shoe/rail displacement after setting under the actual local and global actions, and accessible measurement before release.','Longitudinal retention is not furnished by the sliding slot; anchor/restraint forces and route are unqualified.'],actualMeasuredSettingAccepted:false,actualIndependentSupportVerified:false,actualCombinedLoadsAccepted:false,physicalRenewalAccepted:false,foundationResistanceAccepted:false,structuralAdequacyAccepted:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const r=compilePinLoaded(readPinLoadedSource()),data=JSON.stringify(r,null,2)+'\n',out=new URL('court-east-pin-loaded-replay.json',here)
 if(process.argv.includes('--write'))writeFileSync(out,data);else if(process.argv.includes('--check'))assert.equal(readFileSync(out,'utf8'),data,'Stale loaded pin replay');else process.stdout.write(data)
}
