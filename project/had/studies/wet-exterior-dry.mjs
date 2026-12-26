// G114: independent south-shifted dry host / west receiving sidecar sensitivity.
// Recompute the exact native G44-linked geometry. All physical/site evidence remains null.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetDryHost,wetDryHostSettings} from './wet-dry-host.mjs'
import {tsImport} from 'tsx/esm/api'
// The existing G44 feeder binds live TypeScript compiler sources (including .js
// extension aliases). Match the native HAD plain-node test loader contract.
const {bindG44FeederSources,compareWetDryFeeder,g44Pin}=await tsImport('./wet-dry-feeder.mjs',import.meta.url)
const {evaluateDryReceivingSequence}=await tsImport('./wet-receiving-dry.mjs',import.meta.url)
export {evaluateDryReceivingSequence}

const ROOT=fileURLToPath(new URL('../../../',import.meta.url))
const PIN={commit:'07dcff2b125c1174fb4e59a9f3f2ff4902e51544',tree:'345d4fffd2d055b42bbb22d4cbee9b856e11350f',parent:'bfe813dc99b142afd92544d42843f2d7bf951edd',path:'project/had/studies/wet-receiving-result.json',sha256:'384ad98797d30c286cf9e7c8116a6dbaf163c5b654bb91993f194150f2117234'}
const git=(...args)=>execFileSync('git',['-C',ROOT,...args],{maxBuffer:16*1024*1024})
const sha=b=>createHash('sha256').update(b).digest('hex')
const f=x=>+x.toFixed(6),x2=r=>r[0]+r[2],y2=r=>r[1]+r[3],min=v=>Math.min(...v)
const fromXYXY=([x,y,a,b])=>[x,y,a-x,b-y]
const ov=(a,b)=>Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>Math.hypot(Math.max(a[0]-x2(b),b[0]-x2(a),0),Math.max(a[1]-y2(b),b[1]-y2(a),0))
const inside=(a,b)=>min([a[0]-b[0],a[1]-b[1],x2(b)-x2(a),y2(b)-y2(a)])
const band=(a,b,r)=>[Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.abs(a[0]-b[0])+2*r,Math.abs(a[1]-b[1])+2*r]
const rows=(rect,obstacles)=>obstacles.map(o=>({id:o.id,plan:o.plan,overlapMm2:f(ov(rect,o.plan)),rawGapMm:f(gap(rect,o.plan))}))
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
// Exact finite plan reservation for a straight, axis aligned 100-wide body;
// do not extend along axis, so a shared cut itself is not counted as a clash.
const axialBand=(a,b,r)=>{assert.notEqual(a[0]===b[0],a[1]===b[1]);return a[0]===b[0]?[a[0]-r,Math.min(a[1],b[1]),2*r,Math.abs(a[1]-b[1])]:[Math.min(a[0],b[0]),a[1]-r,Math.abs(a[0]-b[0]),2*r]}
const moved=(p,dy)=>[p[0],p[1]+dy,p[2],p[3]]
const actualKeys={siteAndBoundary:null,actualDryHostAndSidecarGrades:null,actualDryRoofAndIndependentAnchorage:null,actualFireWeatherDoorsAndPenetrations:null,actualWindowMaintenanceAndDaylight:null,actualSupplierBoardWayAndAllSourcesIsolation:null,actualPVAndEveryCircuitCutover:null,actualCarrierDimensionsAndSupportedStraightExtraction:null,actualRawAndFittedEndsToolsAndPassage:null,actualBothEndRestraintAndLoadTransfer:null,actualOldRestAndNewPresenterAndBending:null,actualEndStationsAndNoMidspanWork:null,actualErgonomicsAndPlatform:null,actualWaterSheddingAndIndependentReceiver:null,actualElectricalTests:null}

export function readG113ExteriorDry(){
 assert.equal(git('rev-parse',PIN.commit+'^{tree}').toString().trim(),PIN.tree)
 assert.equal(git('rev-parse',PIN.commit+'^').toString().trim(),PIN.parent)
 const b=readFileSync(new URL('wet-receiving-result.json',import.meta.url)),frozen=git('show',PIN.commit+':'+PIN.path)
 assert.equal(sha(b),PIN.sha256,'G113 receiving result workspace drift')
 assert.equal(sha(frozen),PIN.sha256,'G113 frozen result source drift')
 return JSON.parse(b)
}
const settingDefaults={hostSouthShiftMm:125,clearWidthMm:850,clearLengthMm:1939,actual:actualKeys}

// All path bodies are conservative axis aligned square reservation sweeps. For an
// orthogonal centre path this represents the whole translation, not just samples.
// A continuous path is held if it uses any independently retained plan obstacle.
function squareSweep(points,r,obstacles,region=[]){
 const swept=points.slice(1).map((b,i)=>{const a=points[i];assert(a[0]===b[0]||a[1]===b[1]);const plan=band(a,b,r);return {from:a,to:b,plan,obstacles:rows(plan,obstacles),outsideAllowedUnionMm2:f(region.length?Math.max(0,plan[2]*plan[3]-region.reduce((n,q)=>n+ov(plan,q),0)):0)}})
 return {points,halfWidthMm:r,swept,maxOutsideAllowedUnionMm2:Math.max(...swept.map(s=>s.outsideAllowedUnionMm2),0),overlaps:swept.flatMap((s,i)=>s.obstacles.filter(q=>q.overlapMm2>0).map(q=>({segment:i,...q}))),scope:'Axis-aligned square continuous conservative reservation, not body kinematics or transport support.'}
}
function stationTrial(room,doorY,mouthX,westOutside,s,actorFull,platform,z,grade){
 const t=s.clearanceMm,W=room[2],D=room[3],north=y2(room),actorR=actorFull/2
 const stock=s.stock,receiverW=s.receiverWidthMm,receiverL=s.receiverLengthMm
 // Stationary receiver opens on north face; active straight moving carrier strip
 // extends south until 25 setting. Old/new coils are separate, along west wall.
 const receiver=[mouthX-receiverW/2,north-receiverL,receiverW,receiverL]
 const oldRest=[room[0]+t,room[1]+t,stock.coilFootprintMm,stock.coilFootprintMm]
 const newRest=[oldRest[0],y2(oldRest)+t,stock.coilFootprintMm,stock.coilFootprintMm]
 const actorCentre=[room[0]+actorR,north-actorR],actor=[actorCentre[0]-actorR,actorCentre[1]-actorR,actorFull,actorFull]
 const endLane=[receiver[0],room[1]+t,receiverW,D-t]
 const fixed=[{id:'fixed receiver',plan:receiver},{id:'old coil rest',plan:oldRest},{id:'new coil presenter',plan:newRest}]
 // The outward west door is an authored clear opening sensitivity only.
 const personnelPoints=[[westOutside[0]+westOutside[2]/2,westOutside[1]+westOutside[2]/2],[westOutside[0]+westOutside[2]/2,doorY],[actorCentre[0],doorY],actorCentre]
 const door=[x2(westOutside),doorY-actorR,room[0]-x2(westOutside),actorFull],region=[westOutside,door,room]
 const ingress=squareSweep(personnelPoints,actorR,fixed,region)
 const egress=squareSweep([...personnelPoints].reverse(),actorR,fixed,region)
 const storage=rows(actor,fixed)
 const sideGaps=[receiver[0]-room[0],x2(room)-x2(receiver)]
 const actorsAndRests=[...fixed,{id:'actor reserved envelope',plan:actor}]
 // Test full coil gauge translation into both rests from the west door. Even
 // with a clear reverse body path, the moving coil overlaps the actor and/or
 // fixed sibling rest. No person or winch is invented to solve that conflict.
 const coilR=stock.coilFootprintMm/2+t
 const coilTrial=(rest,id)=>{
  const cx=rest[0]+rest[2]/2,cy=rest[1]+rest[3]/2
  const p=[[westOutside[0]+westOutside[2]/2,doorY],[cx,doorY],[cx,cy]]
  const others=actorsAndRests.filter(o=>o.plan!==rest),noActor=others.filter(o=>o.id!=='actor reserved envelope')
  return {id,rest,entry:squareSweep(p,coilR,others,region),reversal:squareSweep([...p].reverse(),coilR,others,region),
   serialWithoutActorEntry:squareSweep(p,coilR,noActor,region),serialWithoutActorReversal:squareSweep([...p].reverse(),coilR,noActor,region),
   afterBothActorAndOtherCoilRemoved:squareSweep([...p].reverse(),coilR,noActor.filter(o=>o.id==='fixed receiver'),region),
   actualIndependentLoadedTransfer:null}
 }
 const localMouthZ=z-grade,verticalDelta=Math.abs(localMouthZ-platform.shoulderMm)
 const planReach=distance(actorCentre,[mouthX,north]),gradeReach=distance([...actorCentre,platform.shoulderMm],[mouthX,north,localMouthZ])
 const actorReceiverPair={sideGapsMm:sideGaps,largestSingleSideMm:Math.max(...sideGaps),necessaryLateralClearMm:actorFull+t,sideWidthShortfallMm:Math.max(0,actorFull+t-Math.max(...sideGaps)),geometricallyDistinct:ov(actor,receiver)===0&&gap(actor,receiver)>=t}
 const activeLaneConflicts=rows(endLane,[{id:'separate actor envelope',plan:actor},{id:'old rest',plan:oldRest},{id:'new presenter',plan:newRest}])
 const alignedCoil=[mouthX-stock.coilFootprintMm/2,oldRest[1],stock.coilFootprintMm,stock.coilFootprintMm]
 const sourcePlatform=[...platform.historicalInventoryXYMm]
 const platformSide=platform.optimisticSquareMm+2*t,platformCentre=[receiver[0]-t-platformSide/2,north-platformSide/2]
 const platformRegion=[platformCentre[0]-platformSide/2,platformCentre[1]-platformSide/2,platformSide,platformSide]
 const platformPlanReach=distance(platformCentre,[mouthX,north]),platformGradeReach=distance([...platformCentre,platform.shoulderMm],[mouthX,north,localMouthZ])
 const allowedVertical=Math.sqrt(Math.max(0,platform.reachMm**2-planReach**2))
 return {room,mouth:[mouthX,north,z],door,doorCentreY:doorY,northOpeningReturnMm:north-(door[1]+door[3]),actor,actorCentre,receiver,oldRest,newRest,activeAxialReceivingLane:endLane,
  geometry:{actorReserveToRoomAfterEnvelopeMm:inside(actor,room),receiverReserveToRoomMm:inside(receiver,room),oldRestReserveMm:inside(oldRest,room),newRestReserveMm:inside(newRest,room),actorAndStationaryRows:storage,pair:actorReceiverPair,activeLaneConflicts,
   fixedRestGapMm:gap(oldRest,newRest),actorApproachClear:ingress.overlaps.length===0&&ingress.maxOutsideAllowedUnionMm2===0,actorEscapeClear:egress.overlaps.length===0&&egress.maxOutsideAllowedUnionMm2===0},
  ingress,egress,movingCoils:[coilTrial(oldRest,'old rest transfer'),coilTrial(newRest,'new presenter transfer')],
  coilAlignment:{source500GaugeAtMouthAxis:alignedCoil,xOffsetFromOldRestCentreMm:Math.abs(mouthX-(oldRest[0]+oldRest[2]/2)),axialAlignmentRawOutsideRoomMm:Math.max(0,x2(alignedCoil)-x2(room),room[0]-alignedCoil[0]),axialAlignmentAfterSettingDeficitMm:Math.max(0,t-inside(alignedCoil,room)),actualFlexibleBendingAndPullForce:null},
  reach:{scope:'Common actor envelope centre versus mouth axis, using G44 optimistic platform shoulder/reach only; neither host floor/site nor actual platform is qualified.',flatPlanDistanceMm:f(planReach),atAuthoredGradeComparatorDistanceMm:f(gradeReach),verticalComparatorDeltaMm:verticalDelta,sourceReachMm:platform.reachMm,flatReserveMm:f(platform.reachMm-planReach),gradeComparatorReserveMm:f(platform.reachMm-gradeReach),localMouthZ,maximumAbsoluteShoulderMouthVerticalMm:f(allowedVertical),gradeComparatorShoulderDeltaExcessMm:f(Math.max(0,verticalDelta-allowedVertical)),actualSupportedReach:null},
  optimisticPlatformSensitivity:{plan:platformRegion,centre:platformCentre,scope:'G44 600 square + setting, not a selected/measured platform or verified grade, equipment access or common actor path.',reserveToRoomMm:inside(platformRegion,room),stationaryConflicts:rows(platformRegion,fixed),planReachMm:f(platformPlanReach),gradeComparatorReachMm:f(platformGradeReach),gradeComparatorReserveMm:f(platform.reachMm-platformGradeReach),actualSupportedPlatformAndReach:null},
  historicalPlatform:{sourceFootprintMm:sourcePlatform,withSettingsMm:sourcePlatform.map(x=>x+2*t),lateralWidthWithIndependentReceiverAndBothSeamsMm:Math.min(...sourcePlatform)+2*t+receiverW+2*t,lateralWidthDeficitMm:Math.max(0,Math.min(...sourcePlatform)+2*t+receiverW+2*t-W),linearPlatformAndTwoCoilsMinimumMm:Math.max(...sourcePlatform)+2*t+2*stock.coilFootprintMm+3*t,linearDeficitMm:Math.max(0,Math.max(...sourcePlatform)+2*t+2*stock.coilFootprintMm+3*t-D),actualPlacementAndCapture:null},actualIndependentOpeningStructureAndDryClosure:null,actualOperationQualified:false}
}

export function compareWetExteriorDry(g113=readG113ExteriorDry(),choice={}){
 assert.equal(sha(JSON.stringify(g113)+'\n'),PIN.sha256,'Exact supplied G113 receipt required')
 const q={...settingDefaults,...choice}
 assert.deepEqual(Object.keys(q.actual).sort(),Object.keys(actualKeys).sort())
 assert(Object.values(q.actual).every(v=>v===null),'Unknown actual dry/site/fitting evidence must remain null')
 assert(Number.isFinite(q.hostSouthShiftMm)&&q.hostSouthShiftMm>=0)
 assert(Number.isFinite(q.clearWidthMm)&&Number.isFinite(q.clearLengthMm)&&q.clearWidthMm>0&&q.clearLengthMm>0)
 assert.equal(g113.physicalAcceptance,false);assert.equal(g113.dry.completeDryRenewalQualified,false)
 assert.deepEqual(g113.dry.retained.studyAxis,[3210,1911.25,600])
 const input=bindWetHouseSources(),old=g113.dry.retained,m=wetDryHostSettings.hostWallMassTrial,hs=wetDryHostSettings,setting=hs.settingEach,target=hs.targetReserve
 const baseHost=compareWetDryHost(input).selectedSouthTrial
 assert.deepEqual(baseHost.outer,old.hostOuter);assert.deepEqual(baseHost.room,old.hostRoom)
 assert.deepEqual(baseHost.board,old.board);assert.deepEqual(baseHost.pv,old.pv)
 assert.deepEqual(baseHost.cargoLanes.map(v=>v.sweep),old.cargoSweeps)
 const hostTrial=compareWetDryHost(input,{...hs,hostOuterOrigin:[baseHost.outer[0],baseHost.outer[1]-q.hostSouthShiftMm]})
 const host=hostTrial.selectedSouthTrial,bound=input.bound.geometry
 // Compare full authored fields rather than assume that a stale receipt shifts.
 const shiftedFields=['outer','room','board','pv','boardWorking','pvWorking','dryAisle','cargoPortal','personnelPortal','dryExternalApproach']
 const hostShiftProof=shiftedFields.map(k=>{assert.deepEqual(host[k],moved(baseHost[k],-q.hostSouthShiftMm),'dry field did not move as one host: '+k);return {id:k,old:baseHost[k],moved:host[k]}})
 for(let i=0;i<host.cargoLanes.length;i++)for(const k of ['rest','sweep','workingLane'])assert.deepEqual(host.cargoLanes[i][k],moved(baseHost.cargoLanes[i][k],-q.hostSouthShiftMm))
 const b=bindG44FeederSources(),s=b.source,t=s.clearanceMm,x=old.studyAxis[0],turn=old.studyAxis[1],z=old.studyAxis[2],r=50
 const feederHost={outerXYWH:host.outer,roomXYWH:host.room,boardXYWH:host.board,pvXYWH:host.pv,boardWorkingXYWH:host.boardWorking,pvWorkingXYWH:host.pvWorking,dryAisleXYWH:host.dryAisle}
 const feeder=compareWetDryFeeder(b,{host:feederHost,axisX:x,turnY:turn,sectionZ:z,grossHalfMm:r})
 assert.deepEqual(feeder.retained.storage,old.localStorage);assert.deepEqual(feeder.retained.studyReceiver,old.localReceiver)
 assert.equal(feeder.retained.escape.recordedReserveMm,old.escapeReserveMm)
 const actorFull=2*(hostTrial.installationScreen.bodyRadius+setting+target),W=q.clearWidthMm,D=q.clearLengthMm
 const outerW=W+2*m,outerD=D+2*m,sideGap=2*setting+target,access=host.windowInterference.sourceApproachTargetMm
 const outer=[host.outer[0]-sideGap-outerW,y2(host.outer)-outerD,outerW,outerD],room=[outer[0]+m,outer[1]+m,W,D]
 const approach=[outer[0]-access,outer[1]-access,access,outerD+access]
 const cx=room[0]+W/2,cy=room[1]+D/2,north=y2(room),edgeMouthX=x2(room)-t-s.receiverWidthMm/2,northDoorY=north-actorFull/2-t
 const centred=stationTrial(room,cy,cx,approach,s,actorFull,s.platform,z,host.sourceExteriorGradeComparatorMm)
 const offset=stationTrial(room,northDoorY,edgeMouthX,approach,s,actorFull,s.platform,z,host.sourceExteriorGradeComparatorMm)
 const doorAt=y=>[outer[0],y-actorFull/2,m,actorFull]
 const hostObstacles=[...shiftedFields.map(k=>({id:k,plan:host[k]})),...host.cargoLanes.flatMap(v=>[{id:v.id+' cargo sweep',plan:v.sweep},{id:v.id+' first rest',plan:v.rest}])]
 const external=[{id:'house',plan:bound.house},...bound.walkway.outerBands.map((plan,i)=>({id:'independent pedestrian canopy '+i,plan})),...bound.walkway.postEnvelopeRectangles.map((plan,i)=>({id:'canopy post '+i,plan})),{id:'wet pavilion',plan:bound.pavilionBody},{id:'wet south bay',plan:input.prior.exactFixedBay.access.bay},...Object.entries(bound.protectedPlan).map(([id,plan])=>({id,plan})),{id:'foul-stack',plan:bound.foulStack},...bound.reentry.filter(v=>/RWT|wet|MAT-duty-(foul|incoming-water|rear-soil|east-soil)/i.test(v.id)).filter(v=>Array.isArray(v.axesXYZMm?.[0])&&Array.isArray(v.axesXYZMm?.[1])).map(v=>({id:v.id,plan:[v.axesXYZMm[0][0],v.axesXYZMm[1][0],v.axesXYZMm[0][1]-v.axesXYZMm[0][0],v.axesXYZMm[1][1]-v.axesXYZMm[1][0]]})).filter(v=>v.plan.every(Number.isFinite))]
 const extChecks=[{id:'sidecar',plan:outer},{id:'west dry approach',plan:approach}].map(v=>({...v,againstHost:rows(v.plan,hostObstacles),againstExternal:rows(v.plan,external)}))
 const sidecar={outer,room,clear:room,approach,door:doorAt(northDoorY),personPath:offset.ingress.points,northDoor:doorAt(northDoorY),centredDoor:doorAt(cy),
  sideGapMm:sideGap,negativeDesignXNotSiteEvidence:true,commonActorWidthMm:actorFull,hostOuterGapAfterSettingsMm:sideGap-2*setting,centredTrial:centred,offsetNorthDoorTrial:offset,extChecks,
  stationWidthLowerBoundMm:actorFull+s.receiverWidthMm+2*t,widthReserveToActorAndReceiverMm:W-actorFull-s.receiverWidthMm-2*t,
  sourceLinearTwoCoilSeparateReceiverAndWorkerMm:s.receiverLengthMm+s.platform.optimisticSquareMm+2*s.stock.coilFootprintMm+5*t,
  commonActorLinearTwoCoilsSeparateReceiverMm:s.receiverLengthMm+actorFull+2*s.stock.coilFootprintMm+5*t,
  completeOperationQualified:false,actualIndependentDrySiteAndRetainedEscape:null}
 // Frontage centre line chosen 25 away from new host face using G113's
 // 100 gross band. Reserve is independent of actual support/closure geometry.
 const yFront=y2(host.outer)+t+r,weather=host.windowInterference.weatherPlaneDesignRelativeTrialMm
 const endX=feeder.retained.terminal[0],studyFace=s.geometry.studyHostFaceXMm,shell=s.externalFinishMm
 const axes=(mouthX)=>[[mouthX,north,z],[mouthX,yFront,z],[x,yFront,z],[x,turn,z],[endX,turn,z]]
 const axis=axes(edgeMouthX),centreAxis=axes(cx)
 const planAxis=axis.map(v=>v.slice(0,2)),frontBand=band(planAxis[1],planAxis[2],r)
 const rawFrontage=weather-y2(host.outer),retainedLane=[frontBand[0],y2(frontBand),frontBand[2],weather-y2(frontBand)]
 const remaining=retainedLane[3],targetLane=access+2*setting+target
 const frontage={axis,centreAxis,planAxis,bands:planAxis.slice(1).map((p,i)=>band(planAxis[i],p,r)),lateralBand:frontBand,retainedLane,
  rawWidthMm:rawFrontage,requiredWidthMm:targetLane+2*r+t,remainingRawWidthMm:remaining,reserveAfterSettingsMm:remaining-access-2*setting,reserveAboveTargetMm:remaining-targetLane,
  widthForIndependentActorAndRetainedLaneMm:targetLane+actorFull,widthShortfallWithoutCarrierMm:Math.max(0,targetLane+actorFull-rawFrontage),
  widthForIndependentStationAndRetainedLaneMm:targetLane+W,stationShortfallWithoutCarrierMm:Math.max(0,targetLane+W-rawFrontage),
  windows:host.windowInterference.windowRows.map(w=>({...w,carrierProjectionOverlapMm:Math.max(0,Math.min(x2(frontBand),w.rawBand[1])-Math.max(frontBand[0],w.rawBand[0])),carrierBelowSillMm:w.sill-z-r,actualWindowAndWeatherAccess:null})),
  actualRatedCarrierSupportSpacingAndIndependentFireWeather:null}
 // Try an explicit segmented rigid line, all face cuts retained. An empty
 // 1939 station lower bound never creates an end station along this route.
 const mid=(edgeMouthX+x)/2
 const pts=[axis[0],axis[1],[mid,yFront,z],axis[2],[x,0,z],[x,shell,z],axis[3],[studyFace,turn,z],axis[4]]
 const ids=['west sidecar north mouth','west frontage turn','frontage intermediate release','Study-axis exterior turn','house south outer face','house south inner face','Study off-axis turn','Study side of cloak wall','Cloak side of wall']
 const stationProjection=(p)=>[p[0]-actorFull/2,p[1]-actorFull/2,actorFull,actorFull]
 const stations=pts.map((p,i)=>{
  const station=stationProjection(p),onFrontage=[1,2,3,4].includes(i)
  return {id:ids[i],point:p,actorSquare:station,frontageRetainedLaneOverlapMm2:onFrontage?ov(station,retainedLane):0,
   independentStationEvidence:null,physicalSupportAndAccess:null,scope:'Axis-centred obstruction stress only; independent actor/reach and rest at an actual offset end required.'}
 })
 const segments=pts.slice(1).map((to,i)=>{const from=pts[i],span=distance(from,to),required=span+t
  return {id:'D'+(i+1),from,to,fromId:ids[i],toId:ids[i+1],spanMm:f(span),rigidCarrierLengthLowerBoundMm:f(required),rawCappedLengthLowerBoundMm:f(span+s.stock.capLengthMm),
   emptySidecarReserveMm:f(D-required),activeAxialLaneReserveMm:f(offset.activeAxialReceivingLane[3]-required),
   actualStartAndEndStation:null,actualSupportedRigidExtraction:null,actualReverseInsertion:null}
 })
 // A segmented line must actually clear its own release and every retained
 // sibling, not merely fit a distant receiving rectangle. Use a 100-wide
 // straight axial lower-bound moving prism in each direction. Other plan
 // overlaps are reservation conflicts (actual Z/grade/fitted bodies unknown).
 const segmentBands=segments.map(v=>({id:v.id,plan:axialBand(v.from,v.to,r),axis:v.from[0]===v.to[0]?'y':'x'}))
 const trialObstacles=[{id:'protected continuous frontage',plan:retainedLane},{id:'shifted host full territory',plan:host.outer},{id:'host independent service aisle',plan:host.dryAisle},
  ...host.cargoLanes.map(v=>({id:v.id+' cargo',plan:v.sweep})),{id:'board body',plan:host.board},{id:'PV body',plan:host.pv},
  {id:'sidecar actor',plan:offset.actor},{id:'sidecar old rest',plan:offset.oldRest},{id:'sidecar new presenter',plan:offset.newRest},
  ...s.geometry.studyObstacles.map(o=>({id:o.id,plan:fromXYXY(o.boxMm)})),...['studyWorker','studyReceiver','cloakWorker','cloakReceiver','lamp','storage'].map(k=>({id:'retained '+k,plan:fromXYXY(feeder.retained[k])})),
  {id:'retained local Study front transit',plan:fromXYXY(b.local.frontRest.frontTransitPlanMm)},
  {id:'retained house south envelope',plan:[bound.house[0],0,bound.house[2],shell]},
  {id:'retained Study–Cloak wall span',plan:[studyFace,s.geometry.cloakBoundsMm[1],endX-studyFace,s.geometry.cloakBoundsMm[3]-s.geometry.cloakBoundsMm[1]]}]
 const axialSweeps=segments.map((v,i)=>{
  const direction=v.from[0]===v.to[0]?[0,Math.sign(v.to[1]-v.from[1]),0]:[Math.sign(v.to[0]-v.from[0]),0,0]
  const outs=[['from',v.from,-1],['to',v.to,1]].map(([id,end,sgn])=>{
   const far=end.map((n,j)=>n+sgn*direction[j]*v.rigidCarrierLengthLowerBoundMm),plan=axialBand(end,far,r)
   return {id,from:end,to:far,plan,fullRigidCarrierLowerBoundMm:v.rigidCarrierLengthLowerBoundMm,
    collinearRetainedSiblingConflicts:rows(plan,segmentBands.filter((w,j)=>j!==i&&w.axis===segmentBands[i].axis)).filter(w=>w.overlapMm2>0),
    perpendicularTurnOrCrossingReservations:rows(plan,segmentBands.filter((w,j)=>j!==i&&w.axis!==segmentBands[i].axis)).filter(w=>w.overlapMm2>0),
    otherTerritoryConflicts:rows(plan,trialObstacles).filter(w=>w.overlapMm2>0),
    actualMovingFittedBody:null,actualIndependentEndpointAndReversibleCapture:null}
  })
  return {id:v.id,installedBand:segmentBands[i].plan,outs,scope:'Outward straight receiving bands from each cut; all siblings retained in this witness. Sequential retirement or alternate offset release must independently prove support, dry access and tail retention; not universal impossibility.'}
 })
 const total=segments.reduce((n,v)=>n+v.spanMm,0)
 const maxRig= D-t
 // The last wall cut is actually through retained fabric: a split at its centre
 // would create an inaccessible end. Test whole through-wall leg and retained
 // 214 receiver, not a fictitious segment release inside permanent wall.
 const localWallSpan=endX-studyFace,localReceiver=s.receiverLengthMm
 const northField=fromXYXY(feeder.operations.studyReceiverNorth)
 const fixedOffAxisCut={wholeBranchSpanMm:endX-x,wholeBranchRigidDeficitMm:Math.max(0,endX-x+t-localReceiver),studyFaceX:studyFace,cloakFaceX:endX,
  throughWallSpanMm:localWallSpan,throughWallRigidDeficitMm:Math.max(0,localWallSpan+t-localReceiver),throughWallRawCapReserveMm:localReceiver-localWallSpan-s.stock.capLengthMm,
  forbiddenMidWallSplitX:(studyFace+endX)/2,midWallAccessible:false,studyNorthReceiver:northField,studyNorthReceiverConflicts:feeder.operations.studyReceiverConflicts,cornerWorkerWestExcluded:feeder.operations.cornerWorker.westSideExcludedByUnion,
  independentCabinetSideDeficitMm:feeder.route.alternativeSouthOffAxis.unchangedCabinetSideDeficitMm,actualOffAxisPortAndFittedClosure:null}
 // Diagnostic for connection to the shifted board. A rear opening aligned
 // with the board centre occupies the board itself; X3210 direct feed still
 // borrows independent host aisle. Same-Z branch following frontage would
 // duplicate a carrier territory unless actual rated common assembly proved.
 const boardX=host.board[0]+host.board[2]/2,boardNorth=y2(host.room),boardReceiver=[boardX-s.receiverWidthMm/2,boardNorth-s.receiverLengthMm,s.receiverWidthMm,s.receiverLengthMm]
 const supplyAxis=[[boardX,boardNorth,z],[boardX,yFront,z],[edgeMouthX,yFront,z],[edgeMouthX,north,z]]
 const supplyBands=supplyAxis.slice(1).map((v,i)=>band(supplyAxis[i],v,r))
 const supplyJoin={boardEnd:[boardX,boardNorth,z],boardRearReceiver:boardReceiver,boardReceiverOverlapMm2:ov(boardReceiver,host.board),directX3210HostAisleOverlapMm2:feeder.operations.podAisleOverlapMm2,
  sameZTrialAxis:supplyAxis,sameZTrialBands:supplyBands,overlapWithReturningFrontageMm2:ov(supplyBands[1],frontBand),actualIndependentBoardWayAndSupplyPath:null,actualCableCarrierAssembly:null}
 const protocolStages=g113.dry.protocol.sourceStages,declare=protocolStages.map(v=>({id:v.id,declaredRoles:v.required,isolated:v.isolationRequired,midspanWorker:false,loadedTurn:false,releasesUnretained:false,evidence:null}))
 const route={axis,centreAxis,frontage,segmentation:{points:pts,stations,segments,axialSweeps,totalPlanLengthMm:f(total),maximumEmptyRigidSpanMm:maxRig,
   allRigidLengthLowerBoundsFitEmptySidecar:segments.every(v=>v.emptySidecarReserveMm>=0),
   scope:'Candidate segmented axial path, every turn independently released, no midwall split; no actual support, moving fitted assembly or independent intermediate stations shown.'},
  facadePier:feeder.route.facadePier,levelSensitivity:feeder.route.levelSensitivity,
  headroomSensitivity:{localCarrierLowerFaceMm:z-host.sourceExteriorGradeComparatorMm-r,sourceRequiredCarryHeadroomMm:s.requiredCarryHeadroomMm,
   rawReserveMm:z-host.sourceExteriorGradeComparatorMm-r-s.requiredCarryHeadroomMm,afterSettingReserveMm:z-host.sourceExteriorGradeComparatorMm-r-s.requiredCarryHeadroomMm-t,actualFloorRoofAndIndependentSupport:null},
  studyNorthAxialRest:{spanMm:turn-shell,availableMm:feeder.operations.northStockWithdrawal.availableMm,requiredRigidMm:turn-shell+t,shortfallMm:Math.max(0,turn-shell+t-feeder.operations.northStockWithdrawal.availableMm),actualIndependentStudyReceiver:null},
  studyStraightBandOnly:feeder.route.installedStraightStudyBandOnly,studyRun:fromXYXY(feeder.route.studyRun),branch:fromXYXY(feeder.route.branch),newReceiver:fromXYXY(feeder.route.newReceiver),
  fixedOffAxisCut,supplyJoin,actualWholeRenewalQualified:false}
 const serial=offset.movingCoils
 const geometricStages=[
  {id:'present new carrier/coil before operator',scope:'Geometric full coil proxy translation only; old rest remains reserved.',path:serial[1].serialWithoutActorEntry,actualSupport:null},
  {id:'operator enters and exits with both independent rests parked',path:offset.ingress,reverse:offset.egress,actualSupport:null},
  {id:'withdraw old carrier straight',scope:'Separate 100 gross axial lane; cannot assign actual fitted body, stationary tails or capture.',lane:offset.activeAxialReceivingLane,conflicts:offset.geometry.activeLaneConflicts,actualSupport:null},
  {id:'old stock received into offset old rest and new stock presented',scope:'Coil-centre-to-mouth axis offset; raw helix geometry is not a supported winding, transfer or loaded turn proof.',oldRest:offset.oldRest,newRest:offset.newRest,mouth:offset.mouth,actualSupport:null},
  {id:'remove old coil with sibling rest retained',path:serial[0].serialWithoutActorReversal,actualSupport:null},
  {id:'remove old coil after separately clearing actor and new presenter',scope:'Sensitivity only; actual empty presenter remains held until independently moved.',path:serial[0].afterBothActorAndOtherCoilRemoved,actualSupport:null}
 ]
 const rejected=[
  'Centre-axis mouth cannot share station width with independent common actor; offset mouth plus north-door sensitivity clears static and reverse square body only, but moving coil gauge and rated presenter/capture are unresolved.',
  'At 125 south shift straight installed frontage band passes by 16 beyond target only: independent intermediate renewal stations cannot use protected passage.',
  'Study corner worker and new north receiver intersect retained operations; complete local wall carrier still fails lower bound, and off-axis cabinet port is unqualified.',
  'No independently supplied new host/sidecar all-source isolation or same-Z carrier/cutover proved; every structural, fire/weather, fitted support, site and electrical evidence remains null.'
 ]
 return {schema:'had-g114-direct-exterior-dry/1',source:{G113:PIN,G44:g44Pin,nativeCurrentBinding:b.account.currentNativeDigest,hostSourceAccount:hostTrial.sourceAccount,feederSource:feeder.source},settings:q,
  host,shiftedHost:host,hostShiftProof,sidecar,route,frontage,segmentation:route.segmentation,
  protocol:{sourceStages:protocolStages,declaredSequence:declare,verification:evaluateDryReceivingSequence(protocolStages,declare),
   actualIndependentCaptureIsolationAndTest:null,actualOperationalTransfer:null,geometricStages},
  preserved:{studyAxis:old.studyAxis,studyReceiver:old.localReceiver,storage:old.localStorage,escapeReserveMm:old.escapeReserveMm,windows:host.windowInterference.windowRows,stairRetained:true},
  actual:q.actual,physicalAcceptance:false,siteAcceptance:false,completeDryRenewalQualified:false,completeRouteProved:false,operationalPermission:false,adoptedHouse:false,
  decision:'REJECT actual whole operation; retain shifted host and frontage static sensitivity and separate sidecar/offset actor geometry as held.',rejected}
}
