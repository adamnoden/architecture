import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {hallSegmentRectangleDistance} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-hall-access.js'
import {verifyLightingNicheGeometry,type NicheGeometry,type NicheXY as XY,type NicheBox as Box} from './room-lighting-niche-source.js'
type Obstacle={readonly id:string;readonly boxMm:Box}
export type NicheAccessChoice={
 readonly crossingYZMm:XY;readonly receiverLengthMm:number;readonly receiverWidthMm:number
 readonly workerRadiusMm:number;readonly minimumAccessGapMm:number;readonly workerReachLimitMm:number;readonly workerShoulderMm:number
 readonly studyWorkerCentreMm:XY;readonly cloakWorkerCentreMm:XY
 readonly studyAccessPathMm:readonly XY[];readonly cloakEntryPathMm:readonly XY[];readonly hallClosedDoorApproachMm:readonly XY[]
 readonly studyLampReservationMm:Box
 /** Independent permanent enclosure reservation, not actual fitted cabinet. */
 readonly cabinetPlanMm:Box
 /** Explicit temporary support reservations; no actual hardware inferred. */
 readonly extraCloakServiceReservations?:readonly Obstacle[]
 /** Separately parked Study front/support in the capture state only. */
 readonly extraStudyServiceReservations?:readonly Obstacle[]
 /** Explicit unadopted outward door reference; not actual cloak hardware. */
 readonly slidingReference?:{readonly closedOverlapMm:number;readonly panelThicknessMm:number;readonly standOffFromTrimMm:number;readonly handleProjectionMm:number;readonly handleInsetFromNorthMm:number;readonly operatorXmm:number}
 readonly doorReference:{readonly frameEachMm:number;readonly hingeOffsetMm:number;readonly oppositeGapMm:number;readonly leafThicknessMm:number;readonly handleProjectionMm:number;readonly handleInsetMm:number;readonly operatorXmm:number}
}
const validPoint=(p:readonly number[])=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
const validBox=(b:Box)=>Array.isArray(b)&&b.length===4&&b.every(Number.isFinite)&&b[0]<b[2]&&b[1]<b[3]
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i]!)<1e-7)
const gap=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0))
const overlap=(a:Box,b:Box)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3]
const inflate=(b:Box,n:number):Box=>[b[0]-n,b[1]-n,b[2]+n,b[3]+n]
const hull=(p:XY,r:number):Box=>[p[0]-r,p[1]-r,p[0]+r,p[1]+r]
const rect=(a:XY,b:XY,r:number):Box=>[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r]
function inside(b:Box,bands:readonly Box[]){
 const xs=[...new Set([b[0],b[2],...bands.flatMap(a=>[a[0],a[2]]).filter(x=>b[0]<x&&x<b[2])])].sort((a,b)=>a-b)
 const ys=[...new Set([b[1],b[3],...bands.flatMap(a=>[a[1],a[3]]).filter(y=>b[1]<y&&y<b[3])])].sort((a,b)=>a-b)
 return xs.slice(1).every((x,i)=>ys.slice(1).every((y,j)=>bands.some(a=>a[0]<=xs[i]!&&a[2]>=x&&a[1]<=ys[j]!&&a[3]>=y)))
}
function strips(points:readonly XY[],r:number){
 if(points.length<2||!points.every(validPoint)||points.slice(1).some((p,i)=>p[0]!==points[i]![0]&&p[1]!==points[i]![1]))throw Error('IAS_NICHE_ACCESS_PATH_INVALID')
 return points.slice(1).map((p,i)=>rect(points[i]!,p,r))
}
const clear=(bs:readonly Box[],obs:readonly Obstacle[])=>obs.map(o=>({id:o.id,reserveMm:Math.min(...bs.map(b=>gap(b,o.boxMm))),overlap:bs.some(b=>overlap(b,o.boxMm))})).sort((a,b)=>a.reserveMm-b.reserveMm||a.id.localeCompare(b.id))
function escape(bs:readonly Box[],path:readonly XY[],r:number){
 const rows=bs.flatMap((b,i)=>path.slice(1).map((p,j)=>({box:i,segment:j,reserveMm:hallSegmentRectangleDistance(path[j]!,p,b)-r})))
 return rows.reduce((a,b)=>b.reserveMm<a.reserveMm?b:a)
}
const reach=(p:XY,w:XY,z:number,shoulder:number,limit:number)=>limit-Math.hypot(p[0]-w[0],p[1]-w[1],z-shoulder)

/** Source-bound conditional room and entry reservations, never a fitted
 * support, door operation, storage product or adopted geometry. */
export function compareNicheAccess(basis:NicheGeometry,q:NicheAccessChoice){
 const b=verifyLightingNicheGeometry(basis),c=b.cloak,s=b.study,h=b.hall,t=b.trimMm
 const [y,z]=q.crossingYZMm,r=q.workerRadiusMm,g=q.minimumAccessGapMm,l=q.receiverLengthMm,w=q.receiverWidthMm/2,d=q.doorReference
 const raw=c.eastDoorRawYMm,host=b.walls.find(w=>w.id==='cloak-east')
 if(!host||!validPoint(q.crossingYZMm)||!validPoint(q.studyWorkerCentreMm)||!validPoint(q.cloakWorkerCentreMm)||!validBox(q.cabinetPlanMm)||!validBox(q.studyLampReservationMm)||
  ![r,g,l,w,q.workerReachLimitMm,q.workerShoulderMm,t,h.radiusMm,...Object.values(d)].every(v=>Number.isFinite(v)&&v>0))throw Error('IAS_NICHE_ACCESS_INVALID_CHOICE')
 const hallFace=host.finishedFaces[1],extra=q.extraCloakServiceReservations??[],extraStudy=q.extraStudyServiceReservations??[]
 if(![...extra,...extraStudy].every(o=>o.id&&validBox(o.boxMm)))throw Error('IAS_NICHE_ACCESS_SERVICE_RESERVATION_INVALID')
 const cloakRaw:Box=b.cloakBoundsMm,cloakFloor:Box=inflate(cloakRaw,-t)
 const sw=hull(q.studyWorkerCentreMm,r),cw=hull(q.cloakWorkerCentreMm,r)
 const sr:Box=[s.westCloakFaceMm-l,y-w,s.westCloakFaceMm,y+w],cr:Box=[c.westFaceMm,y-w,c.westFaceMm+l,y+w]
 const ss:Box=[sr[0],sr[1],sr[2]-t,sr[3]],cs:Box=[cr[0]+t,cr[1],cr[2],cr[3]]
 const sReach=reach([s.westCloakFaceMm,y],q.studyWorkerCentreMm,z,q.workerShoulderMm,q.workerReachLimitMm),cReach=reach([c.westFaceMm,y],q.cloakWorkerCentreMm,z,q.workerShoulderMm,q.workerReachLimitMm)
 const lamp={id:'relocated-arrival-lamp-reservation',boxMm:q.studyLampReservationMm},cabinet={id:'dedicated-terminal-enclosure-reservation',boxMm:q.cabinetPlanMm},rack={id:'cloak-hanging-loaded-reservation',boxMm:c.hangingBoxMm}
 const so=[...s.obstacles,...s.closedLeafFrameRectsMm.map((boxMm,i)=>({id:'study-closed-leaf/frame-'+i,boxMm})),lamp,...extraStudy]
 const co=[rack,cabinet,...extra]
 const sp=strips(q.studyAccessPathMm,r),cp=strips(q.cloakEntryPathMm,r),hp=strips(q.hallClosedDoorApproachMm,r)
 if(!same(q.studyAccessPathMm[0]!,s.closedDoorBodyPoseMm)||!same(q.studyAccessPathMm.at(-1)!,q.studyWorkerCentreMm)||!same(q.cloakEntryPathMm.at(-1)!,q.cloakWorkerCentreMm))throw Error('IAS_NICHE_ACCESS_ENDPOINT_MISMATCH')
 const sWorker=clear([sw],[...so,{id:'study-axial-reservation',boxMm:sr}]),sPath=clear(sp,[...so,{id:'study-axial-reservation',boxMm:sr}])
 const cWorker=clear([cw],[...co,{id:'cloak-axial-reservation',boxMm:cr}]),cPath=clear(cp,[...co,{id:'cloak-axial-reservation',boxMm:cr}])
 const sReceiver=clear([sr],so),cReceiver=clear([cr],[rack,...extra])
 const route=h.obstacles.map(o=>({id:o.id,...escape([o.boxMm],h.routePointsMm,h.radiusMm)})).sort((a,b)=>a.reserveMm-b.reserveMm||a.id.localeCompare(b.id))
 // Exact conservative angular hull of a declared unselected outward reference.
 // Own host/frame is a fitted interface, not excluded from physical proof.
 const hinge:XY=[hallFace,raw[0]+d.hingeOffsetMm],leafLength=raw[1]-d.frameEachMm-d.oppositeGapMm-hinge[1],half=d.leafThicknessMm/2,handleAlong=leafLength-d.handleInsetMm
 if(leafLength<=0||handleAlong<=0||d.hingeOffsetMm<d.frameEachMm||q.hallClosedDoorApproachMm.at(-1)![0]!==d.operatorXmm)throw Error('IAS_NICHE_DOOR_REFERENCE_INVALID')
 const panelRadius=Math.hypot(leafLength,half),gripRadius=Math.hypot(handleAlong,d.handleProjectionMm),swingRadius=Math.max(panelRadius,Math.hypot(leafLength,d.handleProjectionMm))
 const swingPlan:Box=[hinge[0]-Math.max(half,d.handleProjectionMm),hinge[1]-Math.max(half,d.handleProjectionMm),hinge[0]+swingRadius,hinge[1]+swingRadius]
 const openLeaf:Box=[hinge[0],hinge[1]-half,hinge[0]+leafLength,hinge[1]+half]
 const openGrip:Box=[hinge[0],hinge[1]-d.handleProjectionMm,hinge[0]+leafLength,hinge[1]+d.handleProjectionMm]
 const closedLeaf:Box=[hinge[0]-half,hinge[1],hinge[0]+half,hinge[1]+leafLength]
 const closedGrip:Box=[hinge[0]-d.handleProjectionMm,hinge[1],hinge[0]+d.handleProjectionMm,hinge[1]+leafLength]
 const inwardLeaf:Box=[c.eastFaceMm-leafLength,hinge[1]-half,c.eastFaceMm,hinge[1]+half]
 const openObs=[...h.obstacles,{id:'reference-open-leaf-envelope',boxMm:openLeaf},{id:'reference-open-grip-projection',boxMm:openGrip}]
 const closedObs=[...h.obstacles,{id:'reference-closed-leaf-envelope',boxMm:closedLeaf},{id:'reference-closed-grip-projection',boxMm:closedGrip}]
 const entryFixed=clear(cp,openObs),approachFixed=clear(hp,closedObs)
 const doorInner:XY=[raw[0]+Math.max(t,d.frameEachMm),raw[1]-Math.max(t,d.frameEachMm)]
 const crossingStrips=cp.filter(b=>b[0]<hallFace&&b[2]>c.eastFaceMm),doorWidth=doorInner[1]-doorInner[0],doorWidthReserve=doorWidth-2*(r+g)
 const entryNorthGap=crossingStrips.length?Math.min(...crossingStrips.map(b=>doorInner[1]-b[3])):null
 const entrySouthGap=crossingStrips.length?Math.min(...crossingStrips.map(b=>b[1]-doorInner[0])):null
 const approachEscape=escape(hp,h.routePointsMm,h.radiusMm),entryEscape=escape(cp,h.routePointsMm,h.radiusMm),doorEscape=escape([swingPlan],h.routePointsMm,h.radiusMm)
 const swingFixed=clear([swingPlan],h.obstacles.filter(o=>!o.id.startsWith('cloak-east')))
 // The north-side body follows the *full* radial projected leaf/handle slab.
 // Continuous lower bounds use the maximum speed times half sample spacing.
 // A body/reach screen is deliberately not an arm/handle operation admission.
 const stepDegrees=.1,delta=Math.PI*stepDegrees/180/2
 let minOperatorFixed=Infinity,minOperatorEscape=Infinity,maxGripPlanReach=0,minHandline=Infinity
 let minTransferLeaf=Infinity,minTransferFixed=Infinity,maxTransferPlanReach=0
 const transferAngleDegrees=24,transferIndex=Math.round(transferAngleDegrees/stepDegrees),forearmRadius=b.studyDoor.forearmRadius
 const poses:{angleDegrees:number;centreMm:XY;gripMm:XY;oppositeGripMm:XY}[]=[]
 let handover:null|{centreMm:XY;positiveGripMm:XY;oppositeGripMm:XY;positiveLeafGapMm:number;oppositeLeafGapMm:number}=null
 for(let i=0;i<=900;i++){
  const a=i*stepDegrees*Math.PI/180,si=Math.sin(a),co=Math.cos(a)
  const top=hinge[1]+leafLength*co+Math.max(half,d.handleProjectionMm)*si
  const centre:XY=[d.operatorXmm,top+r+g+1]
  const grip:XY=[hinge[0]+handleAlong*si+d.handleProjectionMm*co,hinge[1]+handleAlong*co-d.handleProjectionMm*si]
  const oppositeGrip:XY=[hinge[0]+handleAlong*si-d.handleProjectionMm*co,hinge[1]+handleAlong*co+d.handleProjectionMm*si]
  const body=hull(centre,r),fixed=clear([body],h.obstacles)[0]
  minOperatorFixed=Math.min(minOperatorFixed,fixed?.reserveMm??Infinity)
  minOperatorEscape=Math.min(minOperatorEscape,escape([body],h.routePointsMm,h.radiusMm).reserveMm)
  maxGripPlanReach=Math.max(maxGripPlanReach,Math.hypot(centre[0]-grip[0],centre[1]-grip[1]))
  const local=(p:XY):XY=>[(p[0]-hinge[0])*si+(p[1]-hinge[1])*co,(p[0]-hinge[0])*co-(p[1]-hinge[1])*si]
  const lbox:Box=[0,-half,leafLength,half],directGap=hallSegmentRectangleDistance(local(centre),local(grip),lbox),oppositeGap=hallSegmentRectangleDistance(local(centre),local(oppositeGrip),lbox)
  minHandline=Math.min(minHandline,directGap)
  if(i===transferIndex)handover={centreMm:centre,positiveGripMm:grip,oppositeGripMm:oppositeGrip,positiveLeafGapMm:directGap,oppositeLeafGapMm:oppositeGap}
  // Two reachable, distinct grip points at the exact common state. An
  // independent real two-handed transfer, loads and hardware remain held.
  const selected=i===transferIndex?[grip,oppositeGrip]:i<transferIndex?[grip]:[oppositeGrip]
  for(const p of selected){
   minTransferLeaf=Math.min(minTransferLeaf,hallSegmentRectangleDistance(local(centre),local(p),lbox))
   maxTransferPlanReach=Math.max(maxTransferPlanReach,Math.hypot(centre[0]-p[0],centre[1]-p[1]))
   for(const o of h.obstacles)minTransferFixed=Math.min(minTransferFixed,hallSegmentRectangleDistance(centre,p,o.boxMm))
  }
  if(i%150===0||i===transferIndex)poses.push({angleDegrees:i*stepDegrees,centreMm:centre,gripMm:grip,oppositeGripMm:oppositeGrip})
 }
 const motionBound=swingRadius*delta,reachBound=(swingRadius+gripRadius)*delta
 const armLeafBound=(swingRadius+panelRadius)*delta,armFixedBound=swingRadius*delta
 const transferLeafReserve=minTransferLeaf-forearmRadius-armLeafBound,transferFixedReserve=minTransferFixed-forearmRadius-armFixedBound
 const transferReach=maxTransferPlanReach+reachBound
 const referenceTransfer={angleDegrees:transferAngleDegrees,handover,forearmRadiusMm:forearmRadius,leafMotionBoundMm:armLeafBound,fixedMotionBoundMm:armFixedBound,
  sampledLeafGapMm:minTransferLeaf,sampledFixedGapMm:minTransferFixed,continuousLeafReserveMm:transferLeafReserve,continuousFixedReserveMm:transferFixedReserve,continuousGripPlanReachUpperBoundMm:transferReach,
  maximumVerticalGripShoulderDifferenceAtReachMm:transferReach<=q.workerReachLimitMm?Math.sqrt(q.workerReachLimitMm**2-transferReach**2):null,
  passesPlanNonIntersection:transferLeafReserve>=0&&transferFixedReserve>=0&&transferReach<=q.workerReachLimitMm,
  optionalArm25MmSpare:Math.min(transferLeafReserve,transferFixedReserve)>=g,
  actualTwoHandTransferAndHardwareQualified:false,
  sequence:'0–24° positive hall-side grip; at 24° independently establish opposite grip before releasing positive; 24–90° opposite grip. Reverse at same angle; no straight arm through panel. This is plan capsule/reach geometry using native Study R40 forearm proxy, not actual vertical handle height, force, handover/hinge hardware or support.'}
 const door={
  nativeActualOperation:c.actualDoorOperation,scope:'Unselected outward reference only. Conservative complete leaf/handle slab screens the protected path and unrelated fixed surroundings; its own fitted host interface is unresolved. Formula and speed bounds screen the north-side body, not complete arm/hand, hinge, force or installed operation.',
  hingeMm:hinge,leafLengthMm:leafLength,leafThicknessMm:d.leafThicknessMm,doorInnerYMm:doorInner,effectiveOpenReferenceWidthMm:doorWidth,requiredOpenWidthMm:2*(r+g),doorWidthReserveMm:doorWidthReserve,entryNorthGapMm:entryNorthGap,entrySouthGapMm:entrySouthGap,
  frameAndHardwareQualified:false,actualDoorOpeningQualified:false,armHandoverQualified:false,referenceTransfer,openLeafPlanMm:openLeaf,openGripProjectionPlanMm:openGrip,closedLeafPlanMm:closedLeaf,closedGripProjectionPlanMm:closedGrip,
  swingWholePlanMm:swingPlan,swingEscape:doorEscape,swingFixed,inwardReferenceOpenLeafPlanMm:inwardLeaf,inwardReferenceStoredCoatConflict:overlap(inwardLeaf,c.hangingBoxMm),
  operator:{poses,stepDegrees,bodyMotionBoundMm:motionBound,reachMotionBoundMm:reachBound,fixedLowerBoundMm:minOperatorFixed-motionBound,escapeLowerBoundMm:minOperatorEscape-motionBound,positiveGripPlanReachUpperBoundMm:maxGripPlanReach+reachBound,bodyToLeafAndGripYReserveMm:g+1,
   minimumSampledHandlineGapMm:minHandline,directHandlineIntersectsLeaf:minHandline===0,actualArmClearanceQualified:false},
  hallClosedDoorApproachMm:q.hallClosedDoorApproachMm,closedApproachStripsMm:hp,closedApproachFixed:approachFixed,transientApproachEscape:approachEscape,entryEscape
 }
 const storageLength=c.hangingBoxMm[2]-c.hangingBoxMm[0],storageDepth=c.hangingBoxMm[3]-c.hangingBoxMm[1],storageAisle=cloakFloor[3]-c.hangingBoxMm[3]
 // Cabinet stays in its dedicated territory. Removable axial receiver absent
 // in the ordinary storage state. Westmost worker stops east of enclosure.
 const ordinaryY=q.cloakEntryPathMm[0]![1],eastCentre:XY=[cloakFloor[2]-r-g,ordinaryY],westCentre:XY=[Math.max(cloakFloor[0],q.cabinetPlanMm[2])+r+g,ordinaryY]
 const coatUseStrips=strips([eastCentre,westCentre],r),coatUseChecks=clear(coatUseStrips,[rack,cabinet])
 const coatEndReach=Math.max(Math.hypot(Math.max(0,westCentre[0]-c.hangingBoxMm[0]),ordinaryY-c.hangingBoxMm[3]),Math.hypot(Math.max(0,c.hangingBoxMm[2]-eastCentre[0]),ordinaryY-c.hangingBoxMm[3]))
 const stationEscape=escape([cw,cr,q.cabinetPlanMm,...extra.map(o=>o.boxMm)],h.routePointsMm,h.radiusMm)
 const pass=(rows:readonly {reserveMm:number}[])=>rows.every(x=>x.reserveMm>=g)
 const operatorFirst=poses[0]!.centreMm,operatorLast=poses.at(-1)!.centreMm
 const checks={
  studyWorkerContained:inside(inflate(sw,t+g),s.floorBandsMm),
  studyAccessContained:sp.every(b=>inside(inflate(b,t+g),s.floorBandsMm)),
  studyReceiverContained:inside(sr,s.floorBandsMm),
  studyClear:pass(sWorker)&&pass(sPath)&&pass(sReceiver)&&sReach>=0,
  cloakWorkerContained:inside(inflate(cw,g),[cloakFloor]),
  cloakReceiverContained:inside(cr,[cloakRaw]),
  cloakClear:pass(cWorker)&&pass(cPath)&&pass(cReceiver)&&cReach>=0,
  cabinetTerritory:inside(q.cabinetPlanMm,[cloakRaw])&&gap(q.cabinetPlanMm,c.hangingBoxMm)>=g,
  referencePassage:doorWidthReserve>=0&&entryNorthGap!==null&&entrySouthGap!==null&&entryNorthGap>=g&&entrySouthGap>=g&&pass(entryFixed)&&pass(approachFixed),
  referenceBodyAndLeafEscape:doorEscape.reserveMm>=g&&minOperatorEscape-motionBound>=g&&minOperatorFixed-motionBound>=g&&maxGripPlanReach+reachBound<=q.workerReachLimitMm&&referenceTransfer.passesPlanNonIntersection&&pass(swingFixed)&&entryEscape.reserveMm>=g&&stationEscape.reserveMm>=g,
  referenceApproachConnected:same(q.hallClosedDoorApproachMm.at(-1)!,operatorFirst)&&same(q.cloakEntryPathMm[0]!,operatorLast),
  retainedHangingPlan:inside(c.hangingBoxMm,[cloakFloor])&&storageAisle>=2*(r+g)&&westCentre[0]<=eastCentre[0]&&coatUseStrips.every(b=>inside(inflate(b,g),[cloakFloor]))&&pass(coatUseChecks)&&coatEndReach<=q.workerReachLimitMm,
  historicalProtectedRoutePreserved:route[0]!.reserveMm>=h.recordedReserveMm-1e-7,
 }
 // Distinct conventional surface-slide hypothesis: no pocket and no
 // concealed storage. Entire panel parks south on the sustained hall face.
 // Envelope dimensions are explicit caller design limits, not a chosen product.
 const slidingReference=(()=>{
  const e=q.slidingReference;if(!e)return null
  if(!Object.values(e).every(v=>Number.isFinite(v)&&v>0))throw Error('IAS_NICHE_SLIDING_REFERENCE_INVALID')
  const studyEast=b.walls.find(w=>w.id==='study-east'),hostIds=['study-east+18trim','cloak-east+18trim']
  const closedY:XY=[raw[0]-e.closedOverlapMm,raw[1]+e.closedOverlapMm],travel=closedY[1]-closedY[0],parkY:XY=[closedY[0]-travel,closedY[1]-travel]
  if(e.handleInsetFromNorthMm>=travel)throw Error('IAS_NICHE_SLIDING_HANDLE_OUTSIDE_PANEL')
  const trimEast=hallFace+t,x0=trimEast+e.standOffFromTrimMm,x1=x0+e.panelThicknessMm,gx=x1+e.handleProjectionMm
  const panel=(span:XY):Box=>[x0,span[0],x1,span[1]],closedPanel=panel(closedY),parkedPanel=panel(parkY)
  const complete=(span:XY):Box=>[x0,span[0],gx,span[1]],sweep=complete([parkY[0],closedY[1]]),closedEnvelope=complete(closedY),parkedEnvelope=complete(parkY)
  const closedGripY=closedY[1]-e.handleInsetFromNorthMm,parkedGripY=parkY[1]-e.handleInsetFromNorthMm
  const operatorClosed:XY=[e.operatorXmm,closedGripY],operatorOpen:XY=[e.operatorXmm,parkedGripY],operatorStrip=rect(operatorClosed,operatorOpen,r)
  const forearm=b.studyDoor.forearmRadius,armSweep:Box=[gx-forearm,parkedGripY-forearm,e.operatorXmm+forearm,closedGripY+forearm]
  const trackHostContinuous=!!studyEast&&same(studyEast.b,host.a)&&studyEast.finishedFaces[1]===hallFace&&studyEast.holes.length===0&&host.holes.length===1&&parkY[0]>=studyEast.a[1]&&closedY[1]<=host.b[1]
  const unrelated=h.obstacles.filter(o=>!hostIds.includes(o.id))
  const panelFixed=clear([sweep],unrelated)
  const trackWallGap=clear([sweep],h.obstacles.filter(o=>hostIds.includes(o.id)))
  const operatorFixed=clear([operatorStrip],h.obstacles),armFixed=clear([armSweep],h.obstacles)
  const panelEscape=escape([sweep],h.routePointsMm,h.radiusMm),operatorEscape=escape([operatorStrip],h.routePointsMm,h.radiusMm),armEscape=escape([armSweep],h.routePointsMm,h.radiusMm)
  const approachStart=q.hallClosedDoorApproachMm[0]!
  const approach:XY[]=[approachStart,[e.operatorXmm,approachStart[1]],[e.operatorXmm,closedGripY]]
  const exitStart:XY=[e.operatorXmm,ordinaryY],afterOpening:XY[]=[operatorOpen,exitStart]
  const entry:XY[]=[exitStart,...q.cloakEntryPathMm.slice(1)]
  const approachStrips=strips(approach,r),afterOpeningStrips=strips(afterOpening,r),entryStrips=strips(entry,r)
  const entryCrossingStrips=entryStrips.filter(b=>b[0]<hallFace&&b[2]>c.eastFaceMm)
  const slidingEntryNorthGap=entryCrossingStrips.length?Math.min(...entryCrossingStrips.map(b=>doorInner[1]-b[3])):null,slidingEntrySouthGap=entryCrossingStrips.length?Math.min(...entryCrossingStrips.map(b=>b[1]-doorInner[0])):null
  const afterOpeningEscape=escape(afterOpeningStrips,h.routePointsMm,h.radiusMm),slidingEntryEscape=escape(entryStrips,h.routePointsMm,h.radiusMm)
  const approachFixed=clear(approachStrips,[...h.obstacles,{id:'reference-sliding-closed',boxMm:closedEnvelope}])
  const openFixed=clear([...afterOpeningStrips,...entryStrips],[...h.obstacles,{id:'reference-sliding-parked',boxMm:parkedEnvelope},cabinet,...extra,{id:'cloak-axial-reservation',boxMm:cr}])
  const workerGap=gap(operatorStrip,sweep),gripPlanReach=e.operatorXmm-gx
  const armPanelGap=e.handleProjectionMm-forearm,verticalReach=gripPlanReach<=q.workerReachLimitMm?Math.sqrt(q.workerReachLimitMm**2-gripPlanReach**2):null
  const sliderChecks={trackHostContinuous,positiveHostStandOff:trackWallGap[0]?.reserveMm===e.standOffFromTrimMm,frameOpeningScreen:doorWidthReserve>=0&&parkY[1]<=doorInner[0]-g&&slidingEntryNorthGap!==null&&slidingEntrySouthGap!==null&&slidingEntryNorthGap>=g&&slidingEntrySouthGap>=g,
   panelFixed:pass(panelFixed),panelEscape:panelEscape.reserveMm>=g,workerFixed:pass(operatorFixed),workerEscape:operatorEscape.reserveMm>=g,workerPanel:workerGap>=g,
   armFixed:pass(armFixed),armEscape:armEscape.reserveMm>=g,armPanel:armPanelGap>=0,gripPlanReach:gripPlanReach>0&&gripPlanReach<=q.workerReachLimitMm,
   approachFixed:pass(approachFixed),enteredAndReturned:pass(openFixed),entryEscape:slidingEntryEscape.reserveMm>=g,afterOpeningEscape:afterOpeningEscape.reserveMm>=g}
  const sliderIssues=Object.entries(sliderChecks).filter(([,p])=>!p).map(([name])=>name)
  // Exact necessary total projection under the same transverse stationary
  // square/body and straight vertical protected-route domain.
  const vertical=h.routePointsMm.slice(1).find((p,i)=>p[0]===h.routePointsMm[i]![0]&&Math.min(p[1],h.routePointsMm[i]![1])<=operatorStrip[1]&&Math.max(p[1],h.routePointsMm[i]![1])>=operatorStrip[3]&&p[0]>e.operatorXmm)
  const maxProjection=vertical?vertical[0]-h.radiusMm-g-2*r-g-trimEast:null
  const maxStandOff=maxProjection===null?null:maxProjection-e.panelThicknessMm-e.handleProjectionMm
  return{status:sliderIssues.length?'SURFACE_SLIDE_PLAN_REJECTED' as const:'SURFACE_SLIDE_PLAN_SCREEN_ONLY' as const,checks:sliderChecks,issues:sliderIssues,
   closedPanelMm:closedPanel,parkedPanelMm:parkedPanel,closedCompleteEnvelopeMm:closedEnvelope,parkedCompleteEnvelopeMm:parkedEnvelope,wholeTranslationAndTrackEnvelopeMm:sweep,travelMm:travel,
   operatorPathMm:[operatorClosed,operatorOpen],operatorStripMm:operatorStrip,armSweepMm:armSweep,panelFixed,trackWallGap,operatorFixed,armFixed,panelEscape,operatorEscape,armEscape,workerPanelGapMm:workerGap,
   gripPlanReachMm:gripPlanReach,armPanelReserveMm:armPanelGap,maximumVerticalGripShoulderDifferenceAtReachMm:verticalReach,maximumStandOffForThisEnvelopeAndRouteMm:maxStandOff,projectionBeyondTrimMm:gx-trimEast,maximumTotalProjectionBeyondTrimMm:maxProjection,
   approachPathMm:approach,approachFixed,afterOpeningPathMm:afterOpening,afterOpeningEscape,entryPathMm:entry,entryCrossingStripsMm:entryCrossingStrips,entryNorthGapMm:slidingEntryNorthGap,entrySouthGapMm:slidingEntrySouthGap,entryEscape:slidingEntryEscape,openFixed,
   actualTrackAnchorSupportQualified:false,actualPanelFrameSealQualified:false,actualOperatorForceAndVerticalGripQualified:false,physicalAcceptance:false,
   scope:'Explicit dry hall-face surface sliding envelope, not pocket. Continuous translation/arm and square-body sweep; panel passes adjacent intact wall along a declared positive stand-off. Actual overhead/guide rail, anchorage, load, travel stops, fire/acoustic closure, handle/force and vertical clearance remain held; no selected hardware dimensions.'}
 })()
 const completeChecks={...checks,...(slidingReference?{selectedSurfaceSlide:slidingReference.status==='SURFACE_SLIDE_PLAN_SCREEN_ONLY'}:{})}
 const issues=Object.entries(completeChecks).filter(([,p])=>!p).map(([name])=>name)
 const result={schema:'ias-niche-access-result/1' as const,source:b.source,choice:q,geometryDigest:b.geometryDigest,status:issues.length?'NICHE_PLAN_REJECTED' as const:'NICHE_CONDITIONAL_PLAN_RESERVATION' as const,issues,checks:completeChecks,selectedDoorPlanMode:slidingReference?'SURFACE_SLIDE_REFERENCE' as const:'OUTWARD_HINGE_REFERENCE' as const,
  study:{workerPlanMm:sw,receiverPlanMm:sr,floorSupportPlanMm:ss,reachReserveMm:sReach,workerChecks:sWorker,receiverChecks:sReceiver,accessPathMm:q.studyAccessPathMm,accessStripsMm:sp,accessChecks:sPath},
  cloak:{floorMm:cloakFloor,hangingLengthMm:storageLength,hangingDepthMm:storageDepth,storageAisleMm:storageAisle,maximumHangingNorthForEntryMm:ordinaryY-r-g,additionalRackSouthForEntryMm:Math.max(0,c.hangingBoxMm[3]+g-(ordinaryY-r)),workerPlanMm:cw,receiverPlanMm:cr,floorSupportPlanMm:cs,reachReserveMm:cReach,workerChecks:cWorker,receiverChecks:cReceiver,entryPathMm:q.cloakEntryPathMm,entryStripsMm:cp,accessChecks:cPath,entryFixed,
   cabinetPlanMm:q.cabinetPlanMm,cabinetAndReceiverOverlapRequirement:overlap(q.cabinetPlanMm,cr),openCabinetAndCaptureQualified:false,
   normalHangingAccess:{workerCentresMm:[eastCentre,westCentre],stripsMm:coatUseStrips,fixed:coatUseChecks,coatFrontPlanReachMm:coatEndReach,actualLoadedCoatsQualified:false,scope:'Retain full storage reservation and normal coat access with cabinet closed and temporary receiver withdrawn, not simultaneous coat use and active service.'}},
  door:{...door,surfaceSlidingReference:slidingReference},globalEscape:{retainedPointsMm:h.routePointsMm,recordedReserveMm:h.recordedReserveMm,replayedFixedReserveMm:route[0]!.reserveMm,controlling:route[0],stationaryServiceTerritory:stationEscape,scope:'Unchanged source route/radius; approach begins on shared circulation and is transient; no stationary occupation of escape credited.'},
  physicalAcceptance:false,sourceAdopted:false,actualElectricalIsolationQualified:false,temporaryCaptureQualified:false,independentlySupportedStockQualified:false,actualCloakDoorQualified:false,actualOperatorAndArmQualified:false,unsupportedStateCount:null,minimumWholeClearanceMm:null
 }
 return{...result,applicabilityDigest:digest(result)}
}
