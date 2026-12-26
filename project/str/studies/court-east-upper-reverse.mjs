import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {readSignedSource,readSignedGeometry,stemPartialBearing} from './court-east-signed-path.mjs'

const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8'))
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex')
const must=(c,m)=>{if(!c)throw Error(m)}
const near=(a,b,t=1e-7)=>Math.abs(a-b)<t
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const rect=b=>[b[0],b[1],b[3],b[4]]
const area=([x,y,X,Y])=>Math.max(X-x,0)*Math.max(Y-y,0)
const box=(r,z)=>[...r.slice(0,2),z[0],...r.slice(2),z[1]]
const around=([x,y],d)=>[x-d/2,y-d/2,x+d/2,y+d/2]
const centre=r=>[(r[0]+r[2])/2,(r[1]+r[3])/2]
const reserve=(outer,inner)=>Math.min(inner[0]-outer[0],inner[1]-outer[1],outer[2]-inner[2],outer[3]-inner[3])
const inside=(outer,inner)=>reserve(outer,inner)>=-1e-8
const overlap=(r,s)=>[Math.max(r[0],s[0]),Math.max(r[1],s[1]),Math.min(r[2],s[2]),Math.min(r[3],s[3])]
const finiteNumbers=o=>typeof o==='number'?Number.isFinite(o):!o||typeof o!=='object'||Object.values(o).every(finiteNumbers)

/** Bind existing /10 native blobs, joined and mechanical exact identities, and the
 * lower anchor-cage layout (not old lower plate) before deriving any extra stock. */
export function readUpperReverseSource(){
 const s=readSignedSource(),m=s.priorMechanical,r=s.restraint,j=s.joined
 const cage=read('court-east-anchor-cage-replay.json'),layout=read('court-east-anchor-cage-layout.json'),lower=readSignedGeometry()
 must(digest(cage.candidate)===cage.revision&&digest({...read('court-east-anchor-cage-inputs.json'),layout})===cage.revision&&digest(layout)===digest(cage.candidate.layout)&&
   digest(cage.source.nativeBasis)===digest(j.source.basis)&&
   cage.source.priorMechanicalIdentity===digest(m)&&lower.opposedNuts&&
   lower.layoutIdentity===digest(layout),'Stale or incomplete lower anchor-cage binding')
 const controls=[s.retainedControl,...m.receipts.filter(v=>['upperWeb','groundAccess','movement'].includes(v.stage)),
   ...cage.receipts.filter(v=>['anchor-module','starter-continuation','bar-paths','finite-stock','cover','first-fix-sweep'].includes(v.stage))]
 must(controls.length===10,'Missing retained evidence')
 const upper=m.candidate.upper
 must(same(r.candidate.tie.axisXYMm,lower.axis)&&near(lower.rodZMm[1],m.candidate.lower.stubTopZ)&&
   near(lower.rodDiameter,upper.rodDiameter),'Tie axes, diameter or stub datum changed')
 return {nativeBasis:j.source.basis,restraintRevision:r.revision,joinedRevision:j.revision,mechanicalRevision:m.revision,
  cageRevision:cage.revision,cageLayoutIdentity:digest(layout),axis:r.candidate.tie.axisXYMm,
  tie:r.candidate.tie,arm:r.candidate.cleat.boxXYZXYZMm,diaphragm:r.candidate.cleat.diaphragmBoxXYZXYZMm,
  portal:r.source.portal,host:r.source.floor.host,opening:r.candidate.opening.rectXYXYMm,
  trough:r.candidate.trough,plankZ:r.source.floor.plankZMm,settingMm:m.candidate.installation.relativeSetting,
  camberAndSettingMm:r.source.floor.camberAndSettingMm,upper,upperWeb:m.checks.upperWeb,
  oldCapture:m.checks.upperCapture,oldAccess:m.checks.groundAccess,roomSweep:m.checks.groundAccess.sweepPlan,
  movement:m.checks.movement,bridge:j.candidate.main.box,seatBoxes:j.candidate.seats,
  lower,shaft:cage.checks.insertion.shaft,shaftFit:cage.checks.insertion.shaftFit,
  stemPartial:stemPartialBearing(s),retainedControls:controls}
}

/** Exact finite contact area using disjoint rectangular cells, not gross flange
 * minus a guessed hole. Subtract both actual cleat cut and underside collar cut. */
function contactCells(face,cutouts){
 if(area(face)<=0)return []
 const xx=[...new Set([face[0],face[2],...cutouts.flatMap(r=>[Math.max(face[0],r[0]),Math.min(face[2],r[2])]).filter(x=>x>face[0]&&x<face[2])])].sort((a,b)=>a-b)
 const yy=[...new Set([face[1],face[3],...cutouts.flatMap(r=>[Math.max(face[1],r[1]),Math.min(face[3],r[3])]).filter(y=>y>face[1]&&y<face[3])])].sort((a,b)=>a-b)
 return xx.slice(0,-1).flatMap((x,i)=>yy.slice(0,-1).map((y,j)=>[x,y,xx[i+1],yy[j+1]])).filter(r=>!cutouts.some(h=>inside(h,r))&&area(r)>0)
}
function contactGeometry(source,input,bodyShift=[0,0],collarShift=[0,0],adverse=false){
 const {axis,arm,upper}=source,c=input.collar,t=adverse?input.shopSizeToleranceMm:0
 const cut=around(axis,upper.holeSquare+t),bodyAxis=axis.map((v,i)=>v+bodyShift[i])
 const flange=around(bodyAxis,upper.flangeSquare-t),collarAxis=bodyAxis.map((v,i)=>v+collarShift[i])
 const collar=around(collarAxis,c.squareMm-t),collarHole=around(collarAxis,c.holeSquareMm+t)
 const topCells=contactCells(overlap(rect(arm),flange),[cut]),bottomCells=c.enabled?contactCells(overlap(rect(arm),collar),[cut,collarHole]):[]
 return {bodyAxis,cut,flange,collar,collarHole,topCells,bottomCells,
  topAreaMm2:topCells.reduce((n,r)=>n+area(r),0),bottomAreaMm2:bottomCells.reduce((n,r)=>n+area(r),0)}
}
/** Full-face linear pressure comparator on exactly the represented net face.
 * firstMomentsKnm are signed first moments of compressive normal force around
 * loadAxis, not vector Mx/My. Negative pressure rejects full-face contact. */
export function upperFacePressure(cells,loadAxis,normalKn,firstMomentsKnm=[0,0]){
 must(normalKn>=0&&Number.isFinite(normalKn)&&firstMomentsKnm.every(Number.isFinite),'Invalid pressure actions')
 const A=cells.reduce((v,r)=>v+area(r),0)
 if(!(A>0)||normalKn===0)return {areaMm2:A,fullFaceCompressionComparison:false,partialContactRequired:false,unsupportedMomentWithoutNormal:normalKn===0&&firstMomentsKnm.some(v=>v!==0)}
 const cg=[0,1].map(i=>cells.reduce((v,r)=>v+area(r)*(centre(r)[i]-loadAxis[i]),0)/A)
 const Ixx=cells.reduce((v,r)=>v+area(r)*((r[2]-r[0])**2/12+(centre(r)[0]-loadAxis[0]-cg[0])**2),0)
 const Iyy=cells.reduce((v,r)=>v+area(r)*((r[3]-r[1])**2/12+(centre(r)[1]-loadAxis[1]-cg[1])**2),0)
 const Ixy=cells.reduce((v,r)=>v+area(r)*(centre(r)[0]-loadAxis[0]-cg[0])*(centre(r)[1]-loadAxis[1]-cg[1]),0)
 const d=Ixx*Iyy-Ixy*Ixy
 must(d>0,'Degenerate contact face')
 const N=normalKn*1000,rhs=firstMomentsKnm.map((v,i)=>v*1e6-N*cg[i])
 const a=(rhs[0]*Iyy-rhs[1]*Ixy)/d,b=(rhs[1]*Ixx-rhs[0]*Ixy)/d
 const extrema=cells.flatMap(r=>[r[0],r[2]].flatMap(x=>[r[1],r[3]].map(y=>N/A+a*(x-loadAxis[0]-cg[0])+b*(y-loadAxis[1]-cg[1]))))
 const min=Math.min(...extrema),max=Math.max(...extrema),centroid=loadAxis.map((v,i)=>v+firstMomentsKnm[i]*1e6/N)
 const envelope=[Math.min(...cells.map(r=>r[0])),Math.min(...cells.map(r=>r[1])),Math.max(...cells.map(r=>r[2])),Math.max(...cells.map(r=>r[3]))]
 const within=inside(envelope,[...centroid,...centroid])
 return {areaMm2:A,netCentroidXYMm:cg.map((v,i)=>v+loadAxis[i]),loadCentroidXYMm:centroid,
  firstMomentsKnm,normalKn,secondMomentsMm4:[Ixx,Iyy,Ixy],minimumMPa:min,maximumMPa:max,
  forceAndMomentResidual:[0,(a*Ixx+b*Ixy-rhs[0])/1e6,(a*Ixy+b*Iyy-rhs[1])/1e6],
  fullFaceCompressionComparison:min>=-1e-8,partialContactRequired:min<0&&within,
  resultantOutsideEnvelope:!within,actualPressureOrResistanceAccepted:false}
}

/** Geometry only. Independent +/-10 support set-outs cannot be silently
 * collapsed into a common offset; paired arm/P1 set-out is a separately named
 * unfulfilled pre-installation gauge condition. */
export function compileUpperReverse(source,input,previous){
 const c=input.collar,{axis,arm,upper:u,opening,trough,bridge}=source
 must(input.schema==='str-court-east-upper-reverse/1'&&input.id==='portal-court/east/keyed-upper-reverse-capture'&&
   finiteNumbers(input)&&[c.squareMm,c.depthMm,c.holeSquareMm,c.grooveMouthSquareMm,c.grooveDepthMm,input.captureTrialNormalKn].every(n=>n>0)&&
   [c.axialGapMm,c.assembledGapToleranceMm,c.centeringToleranceEachMm,c.clockingToleranceDeg,c.flushWeldProjectionMm,input.shopSizeToleranceMm,input.pairedArmToP1SetoutMaxMm].every(n=>n>=0),'Invalid collar input')
 const dt=input.shopSizeToleranceMm,shopPilot=(u.holeSquare-u.bodySquare-2*dt)/2,
  collarPilot=(c.holeSquareMm-u.bodySquare-2*dt)/2,keyPlay=(u.holeSquare-u.bodySquare+2*dt)/2
 const gapMin=c.axialGapMm-c.assembledGapToleranceMm,gapMax=c.axialGapMm+c.assembledGapToleranceMm
 const collarZ=[arm[2]-c.axialGapMm-c.depthMm,arm[2]-c.axialGapMm]
 const flangeZ=[arm[5],arm[5]+u.flangeDepth],mouth=arm[2]-u.bodyDepth,boreRoof=mouth+u.threadBoreDepth
 const collarBoreReserve=arm[2]-gapMax-c.depthMm-3*dt-c.flushWeldProjectionMm-boreRoof
 const gRel=source.settingMm,gInd=2*gRel
 // Do not sum the maximum translation and maximum yaw as if they could
 // coexist. For angle theta, allowed key translation is bounded by
 // (cutMax-bodyMin*(cos(theta)+sin(theta)))/2; the support envelope
 // uses this correlated limit. Collar/body clocking is an independently
 // gauged shop trial after the weld, not frictional restraint of the key.
 const cutMax=u.holeSquare+dt,bodyMin=u.bodySquare-dt,rotMax=Math.min(Math.SQRT2,cutMax/bodyMin)
 const yawMax=Math.max(0,Math.asin(Math.min(1,rotMax/Math.SQRT2))-Math.PI/4)
 const clock=c.clockingToleranceDeg*Math.PI/180
 const rot=theta=>Math.cos(theta)+Math.sin(theta)
 const yawCollarMax=Math.min(Math.PI/4,yawMax+clock)
 const topSpan=Math.max((u.flangeSquare+dt)/2+keyPlay,(u.flangeSquare+dt)*rotMax/2)
 // Safe conservative envelope for collar offset/clocking; its independently
 // bounded centre shift may overstate the actual combined extreme.
 const collarSpan=Math.max((c.squareMm+dt)/2+keyPlay,(c.squareMm+dt)*rotMax/2)+
   (c.squareMm+dt)*(rot(yawCollarMax)-rotMax)/2+c.centeringToleranceEachMm*rotMax
 const halfSpan=Math.max(topSpan,collarSpan),actualEnvelope=around(axis,2*halfSpan)
 const topContainment=reserve(rect(arm),around(axis,2*topSpan))
 const collarContainment=reserve(rect(arm),actualEnvelope)
 const seamStock=(c.squareMm-c.grooveMouthSquareMm-2*dt)/2,
  grooveLand=c.depthMm-c.grooveDepthMm-2*dt,grooveWidth=(c.grooveMouthSquareMm-c.holeSquareMm-2*dt)/2
 const collarClockedPilot=(c.holeSquareMm-dt-(u.bodySquare+dt)*rot(Math.min(clock,Math.PI/4)))/2-c.centeringToleranceEachMm
 const collarCoJigFit=collarPilot>c.centeringToleranceEachMm&&collarClockedPilot>0
 const neckFits=shopPilot>0&&near(u.neckSquare,u.bodySquare)
 const seamGeometry=c.enabled&&c.closedSeam&&grooveLand>0&&seamStock>0&&grooveWidth>0&&collarBoreReserve>0&&c.flushWeldProjectionMm===0
 const nominal=contactGeometry(source,input)
 // Bound the maximum cut union for two squares at opposite-corner play.
 const holeMax=c.holeSquareMm+dt,delta=keyPlay+c.centeringToleranceEachMm*rotMax
 const holeHull=holeMax*rot(yawCollarMax),intersectionLength=Math.max(0,Math.min(cutMax,holeHull,(cutMax+holeHull)/2-delta))
 // Bounding union of axis-aligned cleat hole and the rotated collar-hole
 // enclosing square; remains conservative for any smaller clocked hole.
 const worstUnion=cutMax**2+holeHull**2-intersectionLength**2
 const cutWithinFlange=(cutMax/2+keyPlay)*rotMax<(u.flangeSquare-dt)/2
 const cutWithinCollar=(cutMax/2+delta)*rot(yawCollarMax)<(c.squareMm-dt)/2
 const minUpper=(u.flangeSquare-dt)**2-(u.holeSquare+dt)**2,minLower=(c.squareMm-dt)**2-worstUnion
 const positiveTension=neckFits&&source.oldCapture.geometry&&nominal.topAreaMm2>0&&minUpper>0&&topContainment>0&&cutWithinFlange
 const positiveCompression=positiveTension&&c.enabled&&collarCoJigFit&&seamGeometry&&gapMin>=0&&nominal.bottomAreaMm2>0&&minLower>0&&collarContainment>0&&cutWithinCollar
 const collectorReserve=bridge[2]-(flangeZ[1]+gapMax+dt)-source.camberAndSettingMm
 const capture={
   axis,neck:around(axis,u.neckSquare),body:box(around(axis,u.bodySquare),[mouth,arm[2]]),cut:around(axis,u.holeSquare),
   topFlange:box(nominal.flange,flangeZ),undersideCollar:c.enabled?box(nominal.collar,collarZ):null,collarHole:nominal.collarHole,
   collarEnabled:c.enabled,grooveMouth:around(axis,c.grooveMouthSquareMm),grooveZ:[collarZ[0],collarZ[0]+c.grooveDepthMm],
   boreRoofZMm:boreRoof,mouthZMm:mouth,rodTopZMm:mouth+u.threadEngagement,threadEngagementMm:u.threadEngagement,
   gapRangeMm:[gapMin,gapMax],nominalGapMm:c.axialGapMm,
   shopKeyInsertionMarginMm:shopPilot,shopKeyMaximumPlayEachMm:keyPlay,
   maximumKeyYawDeg:yawMax*180/Math.PI,maximumCollarClockingDeg:c.clockingToleranceDeg,
   yawCorrelatedTopHalfSpanMm:topSpan,yawAndShopClockingCollarHalfSpanMm:collarSpan,
   cutAlwaysInsideFlange:cutWithinFlange,cutAlwaysInsideCollar:cutWithinCollar,collarAssemblyMarginMm:collarClockedPilot,
   grooveRadialWidthMarginMm:grooveWidth,grooveSideStockMarginMm:seamStock,grooveRootLandMm:grooveLand,
   maximumGrooveRootGapMm:(c.holeSquareMm-u.bodySquare+2*dt)/2+c.centeringToleranceEachMm,
   boreRoofWorstToleranceConsumesBothBodyDepthAndBoreDepthMm:2*dt,
   keyRemainsThroughArmAfterFullAxialTakeUp:gapMax+dt<u.bodyDepth-dt,
   seamClosedGeometricPerimeterMm:c.closedSeam?4*u.bodySquare:0,grooveFlushBelowBody:c.flushWeldProjectionMm===0,
   collarAndGrooveToBoreRoofWorstMarginMm:collarBoreReserve,positiveWeldTopology:seamGeometry,
   actualWeldEffectiveThroatFusionAndResistanceAccepted:false,topContainmentAfterShopToleranceMm:topContainment,
   collarContainmentAfterShopToleranceMm:collarContainment,fullCapturedStockPlan:actualEnvelope,
   apertureAfterOpposingSettingMm:reserve(opening,actualEnvelope)-gInd,
   collectorReserveAfter50AndMaximumReverseTravelMm:collectorReserve,
   nominalTopBearingMm2:nominal.topAreaMm2,nominalBottomBearingMm2:nominal.bottomAreaMm2,
   minimumTopBearingBoundMm2:minUpper,minimumBottomBearingBoundMm2:c.enabled?minLower:0,
   positiveTensionGeometry:positiveTension,positiveCompressionGeometry:positiveCompression,
   positiveBothSignsGeometry:positiveTension&&positiveCompression&&reserve(opening,actualEnvelope)>gInd&&collectorReserve>0&&gapMax+dt<u.bodyDepth-dt,
   installationUnconditional:false,weldOrBearingResistanceAccepted:false,
   directions:{
    Tpositive:{bodyTravelUpRangeMm:[0,0],active:'top flange underside → cleat top',otherContact:'underside collar remains open',firstFaceZMm:arm[5]},
    Tnegative:{bodyTravelUpRangeMm:[gapMin,gapMax],active:c.enabled?'body → continuous shop groove seam → underside collar top → cleat underside':'none',otherContact:'top flange opens by the actual take-up',firstFaceZMm:arm[2]},
    zero:{bodyTravelUpRangeMm:[0,gapMax],active:'not prescribed; no preload, friction or simultaneous face credit'}
   }}
 const normal=input.captureTrialNormalKn
 const probes=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([x,y])=>{
  const d=contactGeometry(source,input,[x*keyPlay,y*keyPlay],[x*c.centeringToleranceEachMm,y*c.centeringToleranceEachMm],true)
  return {bodyAxis:d.bodyAxis,top:upperFacePressure(d.topCells,d.bodyAxis,normal),bottom:upperFacePressure(d.bottomCells,d.bodyAxis,normal)}
 })
 const contact={scope:'aligned direct axial contact samples under shop key play; all-yaw finite area bounded separately, not pressure or rotational law',
   nominal,top:upperFacePressure(nominal.topCells,axis,normal),bottom:upperFacePressure(nominal.bottomCells,axis,normal),cornerPlay:probes,
   addedCoupleRejectsGrossFullContact:upperFacePressure(nominal.bottomCells,axis,normal,[normal*.03,0]),
   joinedSouthPartialRetained:source.stemPartial,actualPartialOrFullBearingResistanceAccepted:false}
 const troughBottom=source.plankZ[1]-trough.depthMm+source.camberAndSettingMm
 const armInP1=overlap(rect(arm),source.host.rect)
 // The trough opens west; only north/south/east sides bound arm placement.
 const armMargin=Math.min(armInP1[1]-trough.rectXYXYMm[1],trough.rectXYXYMm[3]-armInP1[3],trough.rectXYXYMm[2]-armInP1[2])
 const pairedMargin=armMargin-input.pairedArmToP1SetoutMaxMm,independentMargin=armMargin-gInd
 const gapSteelToP1=source.host.rect[0]-source.portal.end.steelContactXYXYMm[2]
 const gapDiaphToP1=source.host.rect[0]-source.diaphragm[3]
 const bearingIndependentOfUC=source.host.bearings.length===2&&source.host.bearings.every(v=>v.afterPositionLossMm>0&&v.supportId!==source.portal.id)
 const localDrop=bearingIndependentOfUC&&gapSteelToP1>gInd&&gapDiaphToP1>gInd&&pairedMargin>0&&
   arm[2]>troughBottom&&reserve(opening,actualEnvelope)>gInd&&capture.positiveBothSignsGeometry
 const bodyMovingAcrossTroughClear=mouth-troughBottom
 const westUnqualifiedSlide=source.host.rect[0]<opening[0]&&bodyMovingAcrossTroughClear<0
 const assembly={
   sequence:[
    'Shop insert keyed body from above into 34-square cut; present collar from below before arm/module installation, jig collar to body and gauge both faces with removable radial split shim; make continuous underside groove seam while socket remains undrilled. Remove shim, machine bore/thread from open lower mouth after complete joining; inspect and re-gauge fit/axial travel and flush seam.',
    'Assemble checked cleat/web cheeks and fasteners to UC before erection; preserve real web/bolt tool access outside P1.',
    'Place P1 on its existing two wall bearing reservations before UC/cleat lowering, not over a preinstalled arm; survey both P1 trough and portal support positions. Actual reduced-depth wall bearings and construction stability held.',
    'Lift complete UC + cleat module vertically down only with measured arm/P1 paired set-out. Do not translate collar/body across the adverse trough floor. Opposite beam-end access, full member erection, wall temporary stability and lifting engineering remain required.',
    'With shaft and ceiling open and joined collector absent, hold the upper flange seated with temporary tooling from above; install retained segmented rod from below at 5 degrees east with travelling nut, pivot and engage original mouth. Survey and align upper/lower thread axes before sleeve engagement; tighten and lock by qualified procedure.',
    'Fit separate joined gravity seats/base after connector engagement and release the temporary tools; do not bed the collector on receiver flange. Fit the dry envelope only after the sleeve is locked.'
   ],
   collarCanBePlacedBeforeSeam:collarCoJigFit,onePieceOpposedFlangeCannotPassKeyCut:c.squareMm>u.holeSquare,
   shopSeamBeforeThreadMachining:true,fieldWeldOrBlindCollarBoltRequired:false,
   armInP1,nominalArmToTroughMm:armMargin,afterPairedSetoutMm:pairedMargin,afterIndependentOpposing20Mm:independentMargin,
   independentArmP1Fit:independentMargin>0,pairedSetoutMaximumMm:input.pairedArmToP1SetoutMaxMm,pairedSetoutGaugeRequired:true,
   pairedSetoutSiteEvidenceAccepted:false,p1IndependentBearingReservations:bearingIndependentOfUC,p1BearingReservations:source.host.bearings,
   armToAdverseTroughBottomMm:arm[2]-troughBottom,UCBodyToP1AfterOpposingMm:gapSteelToP1-gInd,diaphragmToP1AfterOpposingMm:gapDiaphToP1-gInd,
   bodySlideAcrossAdverseTroughMarginMm:bodyMovingAcrossTroughClear,horizontalCleatSlideRejected:westUnqualifiedSlide,
   dropP1OverPreinstalledArmRejected:area(armInP1)>area(overlap(armInP1,opening))&&source.plankZ[0]<arm[5],
   localVerticalModuleDropConditional:localDrop,fullUCWestEndErectionAndTemporaryWorksAccepted:false,
   retainedFirstFix:{rodLengthMm:source.oldAccess.rodLengthMm,shaft:source.shaft,shaftFit:source.shaftFit,
    tiltSweepPlan:source.roomSweep,firstFixEastSweepMm:source.oldAccess.firstFixEastSweepMm,pivotZ:source.oldAccess.pivotZ,
    pivotStubGapAfterSettingMm:source.oldAccess.pivotStubGapAfterSettingMm,rodTipBelowMouthUnchanged:near(mouth,source.oldCapture.mouthZ),
    throughOpeningReserveMm:source.oldAccess.tiltedThroughOpeningReserveMm,
    additionalIndependentSettingAndKeyOffsetReserveMm:source.oldAccess.tiltedThroughOpeningReserveMm-gRel-keyPlay,
    upperFlangeSeatedByTemporaryToolBeforeCollectorRequired:true,
    toolEnvelopeMm:source.oldAccess.toolSquare,shaftToolReserveAfterOpposingMm:((source.shaft[3]-source.shaft[0])-source.oldAccess.toolSquare)/2-gInd,
    wetSealFireAndFinishedRenewalAccepted:false}
 }
 const L=source.movement.freeLengthMm,D=u.rodDiameter,rg=D/4
 const movement={scope:'axial take-up is manufactured movement only, not imposed building displacement/rotation solution',
   verticalTakeUpRangeMm:[gapMin,gapMax],lateralShopPlayEachMm:keyPlay,threadedBothEndsRigid:true,
   independentUpperLowerSettingDifferenceMm:gInd,straightChordTiltAtIndependent20Deg:Math.atan2(gInd,L)*180/Math.PI,
   straightChordLengthIncreaseMm:Math.hypot(L,gInd)-L,coaxialThreadPilotAndAssembledMovementProved:false,
   firstFixAxisSurveyAndAdjustmentRequired:true,operatingArticulationClaimed:false,
   grossUnrestrainedComparison:{lengthMm:L,grossDiameterMm:D,radiusOfGyrationMm:rg,slendernessLOverR:L/rg,
    unqualifiedMaterialEndRestraintImperfectionThreadRootAndIntermediateBracing:true,compressionResistanceAccepted:false},
   fullReversibleLoadPathAccepted:false}
 const checks={capture,contact,assembly,movement}
 const scopes={capture:[source.axis,source.arm,source.upper,source.opening,source.bridge,source.settingMm,source.camberAndSettingMm,c,input.shopSizeToleranceMm],
  contact:[source.axis,source.arm,source.upper,source.stemPartial,c.enabled,c.squareMm,c.holeSquareMm,c.centeringToleranceEachMm,c.clockingToleranceDeg,input.shopSizeToleranceMm,normal],
  assembly:[source.portal,source.host,source.arm,source.diaphragm,source.opening,source.trough,source.plankZ,source.settingMm,source.camberAndSettingMm,source.shaft,source.oldAccess,capture,input.pairedArmToP1SetoutMaxMm],
  movement:[source.movement,source.upper,source.settingMm,c.axialGapMm,c.assembledGapToleranceMm,input.shopSizeToleranceMm],
  unchanged:[source.retainedControls,source.cageLayoutIdentity,source.stemPartial]}
 const receipts=Object.entries(scopes).map(([stage,settings])=>({stage,settingsDigest:digest(settings),
   resultDigest:digest(stage==='unchanged'?settings:checks[stage]),evidence:'comparison-only'}))
 const previousEvidence=(previous?.receipts??[]).map(r=>({stage:r.stage,priorResultDigest:r.resultDigest,
   disposition:receipts.some(v=>v.stage===r.stage&&v.settingsDigest===r.settingsDigest&&v.resultDigest===r.resultDigest)?'preserved':'withdrawn-stale'}))
 return {schema:'str-court-east-upper-reverse-replay/1',sourceIdentity:digest(source),source,
   candidate:input,revision:digest(input),checks,receipts,previousEvidence,
   holds:['local vertical module route conditional on measured paired set-out and temporary works; independent placement fails',
    'actual positive groove joint/weld effective throat and inspection, socket machining, locking, neck/key/arm strength and contact',
    'no qualified reversed thrust capacity of the long Ø20 gross rod; instability, movement and contact activation unresolved',
    'no accepted upper-to-lower coaxial setting, finished renewal, dry/fire/thermal seal or whole P1 trimmer reinforcement',
    'retained gravity partial bearing and lower cage are comparison evidence only'],
   completeSignedPathAccepted:false,structuralAdequacyAccepted:false,constructionReadiness:false}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const result=compileUpperReverse(readUpperReverseSource(),read('court-east-upper-reverse-inputs.json')),bytes=JSON.stringify(result,null,2)+'\n',out=new URL('court-east-upper-reverse-replay.json',import.meta.url)
 if(process.argv.includes('--check'))must(readFileSync(out,'utf8')===bytes,'Stale upper reverse capture replay')
 else if(process.argv.includes('--write'))writeFileSync(out,bytes)
 else process.stdout.write(bytes)
}
