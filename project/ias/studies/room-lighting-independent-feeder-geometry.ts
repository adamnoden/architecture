/** Independent remote-end geometry comparison; no fitted supports, route admission or product acceptance. */
import {sha256SemanticFingerprint as digest} from '../../../compiler/core/identity.js'
import {hallSegmentRectangleDistance as segmentGap} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-hall-access.js'
import {verifyLightingNicheGeometry,type NicheGeometry,type NicheXY as XY,type NicheBox as Box} from './room-lighting-niche-source.js'
export type FeederXYZ=readonly[number,number,number]
type Obstacle={readonly id:string;readonly boxMm:Box}
type Territory='cloak'|'study'|'utility'|'plant'|'hall'|'wc'
export interface FeederGeometryBasis {
 readonly sourceGeometryDigest:string
 readonly boardStationMm:Box;readonly boardWorkingFieldMm:Box
 readonly voidXYXY:Box;readonly groundCeilingMm:number;readonly firstFloorRCBottomMm:number;readonly protectedRoofBottomMm:number
 readonly maintenanceFields:readonly Obstacle[]
 readonly extraCloakReservations?:readonly Obstacle[]
 readonly slide?:{readonly closedPanelMm:Box;readonly parkedPanelMm:Box;readonly sweepMm:Box;readonly operatorStripMm?:Box}
}
export interface FeederEndpoint {
 readonly territory:Territory;readonly mouthMm:FeederXYZ;readonly workerCentreMm:XY;readonly entryPathMm:readonly XY[]
}
export interface FeederGeometryChoice {
 readonly id:string;readonly west:FeederEndpoint;readonly east:FeederEndpoint
 readonly crossingHalfWidthMm:number;readonly crossingHalfHeightMm:number;readonly receiverLengthMm:number;readonly receiverWidthMm:number
 readonly workerHalfWidthMm:number;readonly clearanceMm:number;readonly shoulderMm:number;readonly bodyTopMm:number;readonly reachMm:number
 readonly requiredCarryHeadroomMm:number
}
const finite=(v:readonly number[],n:number)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
const validBox=(b:Box)=>finite(b,4)&&b[2]>b[0]&&b[3]>b[1]
const overlap=(a:Box,b:Box)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const gap=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0))
const inflate=(a:Box,d:number):Box=>[a[0]-d,a[1]-d,a[2]+d,a[3]+d]
const square=(p:XY,h:number):Box=>[p[0]-h,p[1]-h,p[0]+h,p[1]+h]
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>x===b[i])
const pathSweeps=(p:readonly XY[],h:number):Box[]=>p.slice(1).map((b,i)=>{const a=p[i]!;return [Math.min(a[0],b[0])-h,Math.min(a[1],b[1])-h,Math.max(a[0],b[0])+h,Math.max(a[1],b[1])+h]})
const clear=(bs:readonly Box[],obs:readonly Obstacle[])=>obs.map(o=>({id:o.id,gapMm:Math.min(...bs.map(b=>gap(b,o.boxMm))),overlap:bs.some(b=>overlap(b,o.boxMm))})).sort((a,b)=>a.gapMm-b.gapMm||a.id.localeCompare(b.id))
const pathCuts=(bs:readonly Box[],points:readonly XY[],r:number)=>bs.flatMap((b,i)=>points.slice(1).map((p,j)=>({box:i,segment:j,reserveMm:segmentGap(points[j]!,p,b)-r}))).sort((a,b)=>a.reserveMm-b.reserveMm)[0]!
const covered=(b:Box,domains:readonly Box[])=>{
 const xs=[b[0],b[2],...domains.flatMap(t=>[t[0],t[2]]).filter(x=>b[0]<x&&x<b[2])].sort((a,b)=>a-b)
 const ys=[b[1],b[3],...domains.flatMap(t=>[t[1],t[3]]).filter(y=>b[1]<y&&y<b[3])].sort((a,b)=>a-b)
 return xs.slice(1).every((x,i)=>ys.slice(1).every((y,j)=>domains.some(d=>d[0]<=xs[i]!&&d[2]>=x&&d[1]<=ys[j]!&&d[3]>=y)))
}
export function compareIndependentFeederGeometry(input:NicheGeometry,b:FeederGeometryBasis,q:FeederGeometryChoice){
 const g=verifyLightingNicheGeometry(input)
 const [we,ee]=[q.west,q.east],t=g.trimMm,h=q.workerHalfWidthMm,p=q.clearanceMm
 const extra=b.extraCloakReservations??[]
 const numeric=[q.crossingHalfWidthMm,q.crossingHalfHeightMm,q.receiverLengthMm,q.receiverWidthMm,h,p,q.shoulderMm,q.bodyTopMm,q.reachMm,q.requiredCarryHeadroomMm,b.groundCeilingMm,b.firstFloorRCBottomMm,b.protectedRoofBottomMm]
 if(g.geometryDigest!==b.sourceGeometryDigest||!q.id||!numeric.every(x=>Number.isFinite(x)&&x>0)||q.bodyTopMm<q.shoulderMm||b.groundCeilingMm>b.firstFloorRCBottomMm||b.firstFloorRCBottomMm>=b.protectedRoofBottomMm||![b.boardStationMm,b.boardWorkingFieldMm,b.voidXYXY,...b.maintenanceFields.map(o=>o.boxMm),...extra.map(o=>o.boxMm),...(b.slide?[b.slide.closedPanelMm,b.slide.parkedPanelMm,b.slide.sweepMm,...(b.slide.operatorStripMm?[b.slide.operatorStripMm]:[])]:[])].every(validBox))throw Error('IAS_FEEDER_STALE_OR_INVALID_BASIS')
 for(const e of [we,ee])if(!['cloak','study','utility','plant','hall','wc'].includes(e.territory)||!finite(e.mouthMm,3)||!finite(e.workerCentreMm,2)||e.entryPathMm.length<2||!e.entryPathMm.every(x=>finite(x,2))||!same(e.entryPathMm[e.entryPathMm.length-1]!,e.workerCentreMm)||e.entryPathMm.slice(1).some((x,i)=>x[0]!==e.entryPathMm[i]![0]&&x[1]!==e.entryPathMm[i]![1]))throw Error('IAS_FEEDER_INVALID_ENDPOINT_OR_ENTRY_PATH')
 const [x,y,z]=we.mouthMm,[ex,ey,ez]=ee.mouthMm
 if(x>=ex||y!==ey||z!==ez||z-q.crossingHalfHeightMm<0)throw Error('IAS_FEEDER_REQUIRES_STRAIGHT_HORIZONTAL_AXIAL_CROSSING')
 const band:Box=[x,y-q.crossingHalfWidthMm,ex,y+q.crossingHalfWidthMm],zMm:XY=[z-q.crossingHalfHeightMm,z+q.crossingHalfHeightMm]
 const wall=(id:string)=>{const a=g.walls.filter(w=>w.id===id);if(a.length!==1)throw Error('IAS_FEEDER_SOURCE_WALL:'+id);return a[0]!}
 const obstacle=(id:string)=>{const a=g.obstacles.filter(o=>o.id===id);if(!a.length)throw Error('IAS_FEEDER_SOURCE_OBSTACLE:'+id);return a[0]!.boxMm as Box}
 const shell:Box=[obstacle('outer-west+18trim')[2],obstacle('outer-south+18trim')[3],obstacle('outer-east+18trim')[0],obstacle('outer-north+18trim')[1]]
 const spine=wall('service-spine'),utilityN=wall('utility-north'),plantN=wall('plant-intermediate-arch'),wcW=wall('wc-west'),wcN=wall('wc-north')
 const roomBounds:Record<Territory,readonly Box[]>={cloak:[inflate(g.cloakBoundsMm,-t)],study:g.studyBandsMm.map(r=>r),utility:[[spine.finishedFaces[1]+t,shell[1],shell[2],utilityN.finishedFaces[0]-t]],plant:[[spine.finishedFaces[1]+t,utilityN.finishedFaces[1]+t,shell[2],plantN.finishedFaces[0]-t]],hall:[shell],wc:[[wcW.finishedFaces[1]+t,shell[1],spine.finishedFaces[0]-t,wcN.finishedFaces[0]-t]]}
 const board:Obstacle[]=[{id:'independent-board-station',boxMm:b.boardStationMm},{id:'independent-board-working-field',boxMm:b.boardWorkingFieldMm}]
 const fixed:Obstacle[]=[...g.obstacles.map(o=>({id:o.id,boxMm:o.boxMm as Box})),...b.maintenanceFields,...board,...extra]
 const route=g.escape.points,rr=g.escape.bodyRadiusMm
 const clearRows=(rows:readonly {gapMm:number}[])=>rows.every(r=>r.gapMm>=p)
 // Actual full-height straight-wall projections (not baseboard dimensions
 // and not an assumed full-height appliance); contact at an intended mouth
 // face is allowed, penetrating the solid is not.
 const fullHeightWalls:Obstacle[]=g.obstacles.filter(o=>o.id.endsWith('+18trim')).flatMap(o=>{
  const v=inflate(o.boxMm as Box,-t);return validBox(v)?[{id:o.id,boxMm:v}]:[]
 })
 const forbiddenReceiverAreas=[...fullHeightWalls,...fixed.filter(o=>o.id==='stair-plan-void'||o.id==='court-outdoor-not-indoor-shortcut')]
 const familyCeiling=(plan:Box)=>overlap(plan,b.voidXYXY)?(covered(plan,[b.voidXYXY])?b.protectedRoofBottomMm:Math.min(b.groundCeilingMm,b.protectedRoofBottomMm)):b.groundCeilingMm
 function end(e:FeederEndpoint,side:'west'|'east'){
  const [mx,my,mz]=e.mouthMm,l=q.receiverLengthMm,w=q.receiverWidthMm/2
  const receiver:Box=side==='west'?[mx-l,my-w,mx,my+w]:[mx,my-w,mx+l,my+w]
  const worker=square(e.workerCentreMm,h),entry=pathSweeps(e.entryPathMm,h),bounds=roomBounds[e.territory]
  const study=e.territory==='study'
  const useObs=study?[...fixed.filter(o=>o.id!=='study-desk'&&o.id!=='study-chair'&&o.id!=='service-emitter-study-W'),...g.studyObstacles.map(o=>({id:o.id,boxMm:o.boxMm as Box})),...g.study.closedLeafFrameRectsMm.map((boxMm,i)=>({id:'study-closed-frame-'+i,boxMm}))]:fixed
  const workerContained=covered(inflate(worker,p+(study?t:0)),bounds)
  // Receiver must reach the actual face (trim is not projected to this high work zone).
  const receiverDomain:readonly Box[]=e.territory==='cloak'?[g.cloakBoundsMm]:e.territory==='study'?g.studyBandsMm:e.territory==='utility'?[[spine.finishedFaces[1],shell[1]-t,shell[2]+t,utilityN.finishedFaces[0]]]:e.territory==='plant'?[[spine.finishedFaces[1],utilityN.finishedFaces[1],shell[2]+t,plantN.finishedFaces[0]]]:bounds
  const receiverContained=covered(receiver,receiverDomain)
  const workerFixed=clear([worker],useObs),entryFixed=clear(entry,useObs)
  const seatReachMm=Math.hypot(mx-e.workerCentreMm[0],my-e.workerCentreMm[1],mz-q.shoulderMm)
  const receiverFarX=side==='west'?mx-l:mx+l
  const receiverFarReachMm=Math.hypot(receiverFarX-e.workerCentreMm[0],my-e.workerCentreMm[1],mz-q.shoulderMm)
  const workerReceiverGapMm=gap(worker,receiver)
  // Every corner of the declared complete workfield, not a fabricated
  // actual tool/grip. Centre-axis reach is reported separately.
  const receiverCornerReachMm=Math.max(...[mx,receiverFarX].flatMap(X=>[my-w,my+w].flatMap(Y=>[mz-q.crossingHalfHeightMm,mz+q.crossingHalfHeightMm].map(Z=>Math.hypot(X-e.workerCentreMm[0],Y-e.workerCentreMm[1],Z-q.shoulderMm)))))
  const receiverSolidConflicts=forbiddenReceiverAreas.filter(o=>overlap(receiver,o.boxMm)).map(o=>o.id)
  const receiverProjectedConflicts=clear([receiver],useObs).filter(o=>o.overlap) // plan projections alone do not prove 3-D strikes
  const workerEscape=pathCuts([worker],route,rr),entryEscape=pathCuts(entry,route,rr),receiverEscape=pathCuts([receiver],route,rr)
  const slide=b.slide?{closedWorker:gap(worker,b.slide.closedPanelMm),parkedWorker:gap(worker,b.slide.parkedPanelMm),wholeSweepWorker:gap(worker,b.slide.sweepMm),closedEntry:Math.min(...entry.map(a=>gap(a,b.slide!.closedPanelMm))),parkedEntry:Math.min(...entry.map(a=>gap(a,b.slide!.parkedPanelMm))),operatorWorker:b.slide.operatorStripMm?gap(worker,b.slide.operatorStripMm):null}:null
  let studyDoor:null|{sampledLeafClearanceMm:number;continuousLowerMm:number;operatorSweepClearanceMm:number;pass:boolean}=null
  if(study){
   const d=g.studyDoor,[hx,hy]=d.hinge,[len,thick]=d.leaf
   const origin:XY=[hx,hy],delta=Math.PI/1800
   let sample=Infinity
   for(let i=0;i<=900;i++){const a=i*delta,end:XY=[hx+len*Math.cos(a),hy-len*Math.sin(a)];sample=Math.min(sample,segmentGap(origin,end,worker)-thick/2)}
   const continuousLowerMm=sample-len*delta/2
   const op=d.bodyKnots.map(k=>[k[1],k[2]] as XY),operatorSweepClearanceMm=pathCuts([worker],op,d.bodyRadius).reserveMm
   studyDoor={sampledLeafClearanceMm:sample,continuousLowerMm,operatorSweepClearanceMm,pass:continuousLowerMm>=p&&operatorSweepClearanceMm>=p}
  }
  const checks={dryRoomTerritoryTrial:e.territory==='cloak'||e.territory==='study',workerContained,receiverContained,receiverFullHeightWallClear:!receiverSolidConflicts.length,workerFixed:clearRows(workerFixed),entryFixed:clearRows(entryFixed),entryWithinInterior:entry.every(a=>covered(a,[shell])),entryAndReturnEscape:entryEscape.reserveMm>=p,workerEscape:workerEscape.reserveMm>=p,receiverHeadroomOrPlan:receiverEscape.reserveMm>=p||mz-q.crossingHalfHeightMm>=q.requiredCarryHeadroomMm,workerReceiverGap:workerReceiverGapMm>=p,wholeReceiverReach:Math.max(seatReachMm,receiverFarReachMm)<=q.reachMm,receiverCornerReach:receiverCornerReachMm<=q.reachMm,workerVertical:q.bodyTopMm+p<=familyCeiling(worker),receiverVertical:mz+q.crossingHalfHeightMm+p<=familyCeiling(receiver),maintainedStudyDoor:studyDoor?.pass!==false,maintainedCloakSlide:!slide||Math.min(slide.closedWorker,slide.parkedWorker,slide.wholeSweepWorker,slide.operatorWorker??Infinity)>=p,entryWithCloakSlide:!slide||slide.parkedEntry>=p}
  return{scope:'Declared local entry and exact reverse sweeps only; access from outside, carried platform erection, room/door closure operation and segregated dry service end remain unqualified.',territory:e.territory,actualIndependentlyAccessibleDryStationQualified:false as const,mouthMm:e.mouthMm,workerPlanMm:worker,receiverPlanMm:receiver,entryPathMm:e.entryPathMm,reversePathMm:[...e.entryPathMm].reverse(),entrySweepMm:entry,workerFixed,entryFixed,workerEscape,entryEscape,receiverEscape,seatReachMm,receiverFarReachMm,receiverCornerReachMm,workerReceiverGapMm,receiverProjectedConflicts,receiverSolidConflicts,workerCeilingMm:familyCeiling(worker),receiverCeilingMm:familyCeiling(receiver),slide,studyDoor,checks,issues:Object.entries(checks).filter(([,v])=>!v).map(([k])=>k)}
 }
 const west=end(we,'west'),east=end(ee,'east')
 const cuts=[x,ex,...[b.voidXYXY[0],b.voidXYXY[2]].filter(n=>x<n&&n<ex)].sort((a,b)=>a-b)
 const ceilingZones=cuts.slice(1).map((xe,i)=>{const xs=cuts[i]!,planMm:Box=[xs,band[1],xe,band[3]],isVoid=covered(planMm,[b.voidXYXY]),partVoid=!isVoid&&overlap(planMm,b.voidXYXY),ceilingMm=isVoid?b.protectedRoofBottomMm:b.groundCeilingMm;return{planMm,kind:isVoid?'protected-entrance-void':partVoid?'mixed-void-and-slab':'ordinary-ground-below-first-floor',ceilingMm,structuralBoundMm:isVoid?b.protectedRoofBottomMm:b.firstFloorRCBottomMm,topReserveMm:ceilingMm-zMm[1],groundRCFootprintPresent:!isVoid&&!partVoid,actualSupportsQualified:false}})
 const wallCrossings=g.walls.flatMap(w=>{
  if(w.a[0]===w.b[0]){const [lo,hi]=[Math.min(w.a[1],w.b[1]),Math.max(w.a[1],w.b[1])];if(x>=w.finishedFaces[1]||ex<=w.finishedFaces[0]||band[3]<=lo||band[1]>=hi)return[]
   const rough=w.holes.find(a=>a[0]<=band[1]&&a[1]>=band[3]);return[{id:w.id,finishedFacesMm:w.finishedFaces,structuralCoreMm:w.structuralCore,roughOpeningMm:rough??null,kind:rough?'OPENING_HEAD_OR_CLOSURE_UNQUALIFIED':'SOLID_BOUNDARY_PENETRATION_UNQUALIFIED'}]
  }
  const [lo,hi]=[Math.min(w.a[0],w.b[0]),Math.max(w.a[0],w.b[0])];return x<hi&&ex>lo&&band[1]<w.finishedFaces[1]&&band[3]>w.finishedFaces[0]?[{id:w.id,finishedFacesMm:w.finishedFaces,structuralCoreMm:w.structuralCore,roughOpeningMm:null,kind:'LONGITUDINAL_BOUNDARY_COLLISION'}]:[]
 })
 const crossingEscape=pathCuts([band],route,rr),crossesWc=x<wcN.b[0]&&ex>wcW.finishedFaces[1]&&band[1]<wcN.finishedFaces[0]&&band[3]>shell[1]
 const crossing={planMm:band,zMm,lengthMm:ex-x,ceilingZones,wallCrossings,crossesWc,escape:crossingEscape,escapeHeadroomReserveMm:zMm[0]-q.requiredCarryHeadroomMm,checks:{upperClear:ceilingZones.every(c=>c.topReserveMm>=p),escapeHeightOrPlan:crossingEscape.reserveMm>=p||zMm[0]>=q.requiredCarryHeadroomMm,avoidsWetMidspan:!crossesWc,avoidsLongitudinalWall:wallCrossings.every(w=>w.kind!=='LONGITUDINAL_BOUNDARY_COLLISION'),noUnqualifiedBoundaryCrossing:!wallCrossings.length},supportQualified:false,fireAcousticBoundaryQualified:false}
 // Necessary all-direct-axis test for the retained utility board (not a chosen service arrangement).
 const pv=obstacle('service-utility-PVinverter')
 const directAxisMinimumY=g.storageBoxMm[3]+p
 const utilitySouthWorkerMaximumY=Math.min(b.boardStationMm[1],b.boardWorkingFieldMm[1])-h-p
 const utilityNorthWorkerMinimumY=Math.max(b.boardStationMm[3],b.boardWorkingFieldMm[3])+h+p
 const utilityYLimit=roomBounds.utility[0]![3]-h-p
 const utilityMouthX=spine.finishedFaces[1]
 const utilityEastOfPvMinimumX=pv[2]+h+p
 // If the PV is fully south of the board-adjacent worker strip, then a worker
 // may be north of the PV instead; report both alternatives, never hide one.
 const northOfPvMinimumY=pv[3]+h+p
 const eastOfPvReachLowerMm=Math.hypot(Math.max(0,utilityEastOfPvMinimumX-utilityMouthX),Math.max(0,directAxisMinimumY-utilitySouthWorkerMaximumY))
 const northOfPvPossible=northOfPvMinimumY<=utilitySouthWorkerMaximumY
 const southOfPvPossible=pv[1]-h-p>=roomBounds.utility[0]![1]+h+p
 const northOfBoardPossible=utilityNorthWorkerMinimumY<=utilityYLimit
 const boardRectangleExact=b.boardStationMm[1]===b.boardWorkingFieldMm[1]&&b.boardStationMm[3]===b.boardWorkingFieldMm[3]&&b.boardStationMm[2]===b.boardWorkingFieldMm[0]
 const westOfBoardPossible=b.boardStationMm[0]-h-p>=roomBounds.utility[0]![0]+h+p
 const eastOfBoardReachPossible=b.boardWorkingFieldMm[2]+h+p<=utilityMouthX+q.reachMm
 const pvSouthStripExact=pv[0]<=utilityMouthX+t
 const boundApplicable=boardRectangleExact&&!westOfBoardPossible&&!eastOfBoardReachPossible&&pvSouthStripExact
 const utilityAlternative={boundApplicable,westOfBoardPossible,eastOfBoardReachPossible,directAxisMinimumY,utilitySouthWorkerMaximumY,utilityNorthWorkerMinimumY,utilityYLimit,utilityMouthX,utilityEastOfPvMinimumX,eastOfPvReachLowerMm,northOfPvMinimumY,northOfPvPossible,southOfPvPossible,northOfBoardPossible,boardFieldSameYShiftMm:{south:y-(h+p)-b.boardWorkingFieldMm[3],north:y+(h+p)-b.boardWorkingFieldMm[1]},allDirectNorthOfRackRejected:boundApplicable&&!northOfPvPossible&&!southOfPvPossible&&!northOfBoardPossible&&eastOfPvReachLowerMm>q.reachMm,scope:'Necessary square worker/board/PV bounds; zero-width axis north of rack. No new board/site qualification.'}
 const issues=[...west.issues.map(i=>'west:'+i),...east.issues.map(i=>'east:'+i),...Object.entries(crossing.checks).filter(([,v])=>!v).map(([i])=>'crossing:'+i)]
 return {schema:'ias-independent-feeder-geometry/1',source:{geometryDigest:g.geometryDigest,basisDigest:digest(b),scope:g.source.scope},choice:q,west,east,crossing,utilityAlternative,issues,status:issues.length?'FEEDER_GEOMETRY_REJECTED':'FEEDER_GEOMETRY_RESERVATION_ONLY',physicalAcceptance:false,ownerAcceptance:false,actualIndependentFeederQualified:false}
}
