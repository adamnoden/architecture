/** Follow-up to exact #1874; prior receipts remain byte-identical. */
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readGeorgianDesignSnapshot} from '../../../compiler/reference-house/current-design/georgian-source.js'
import {resolveCurrentDesign} from '../../../compiler/reference-house/current-design/resolve.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import {readOccupiedLightingGeometry,compileOccupiedLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-occupied.js'
import {compareRoomLightingFittedStation,readFittedStationSource,type FittedStationChoice} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.js'
import {compareHallLightingAccess,readHallAccessGeometry,hallSegmentRectangleDistance,type HallAccessChoice} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-hall-access.js'
import {screenStraightReceiverPlan} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-service.js'
import {compareRoomLightingPhotometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-photometry.js'
import {drawFittedLowStation,drawRoomLightPhotometry,drawHallAlternativeComparison,type PhotoGrid,type HallAccessDrawing} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-low-station-drawing.js'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'
import {deriveStudyRoomLightingService,type ServiceChoice} from './room-lighting-service.js'
const path=(n:string)=>new URL(n,import.meta.url),root=new URL('../../../',import.meta.url)
const read=(n:string):unknown=>JSON.parse(readFileSync(path(n),'utf8'))
const prior=read('room-lighting-system.results.json') as {identity:string;sourceHashes:Record<string,string>;occupied:ReturnType<typeof compileOccupiedLightingGeometry>}
assert.equal(prior.identity,'5b03a9589eb078adaa7b95a9f1d2b2c7a44ac59dff29c9908944297a6ce40234')
for(const [p,sha] of Object.entries(prior.sourceHashes))assert.equal(createHash('sha256').update(readFileSync(new URL(p,root))).digest('hex'),sha,'Predecessor source changed: '+p)
const design=resolveCurrentDesign(readGeorgianDesignSnapshot()),study=readStudyLightingSection()
const occupiedBasis=readOccupiedLightingGeometry(design,study),caseInput=read('room-lighting-occupied-candidate.json')
const occupied=compileOccupiedLightingGeometry(occupiedBasis,caseInput)
assert.deepEqual(occupied,prior.occupied,'Predecessor occupied result changed; reconcile recovered source')
const old=deriveStudyRoomLightingService(study,read('room-lighting-service-inputs.json') as ServiceChoice)
assert.deepEqual(old,read('room-lighting-service.results.json'),'Predecessor high/low comparison must remain exact')
const fittedBasis=readFittedStationSource(study,old)
const fittedChoice=read('room-lighting-fitted-station-inputs.json') as FittedStationChoice
const fitted=compareRoomLightingFittedStation(fittedBasis,fittedChoice)
const hallBasis=readHallAccessGeometry(readBoundOccupiedServices(design),study.basis.source.occupiedBindingDigest)
const hallChoice:HallAccessChoice={
 crossingXZMm:old.lowBoundary.crossingXZMm,hallStraightPresenterYMm:old.lowBoundary.hallStraightPresenterYMm,
 receiverWidthMm:old.choice.receiverWidthMm,minimumAccessGapMm:old.choice.minimumAccessGapMm,
 workerRadiusMm:fittedBasis.applianceComponents.operatorRadiusMm,workerReachLimitMm:fittedBasis.applianceComponents.reachLimitMm,workerShoulderMm:fittedBasis.applianceComponents.kneelingShoulderMm
}
const hall=compareHallLightingAccess(hallBasis,hallChoice)
assert.equal(hall.existing.fixed.minimumReserveMm,hallBasis.existing.recordedReserveMm,'Replay HAD fixed-obstacle reserve')
assert.ok(hall.existing.presentation.reserveMm<0,'Reproduce protected-route conflict')
const conventionalHallChoice:HallAccessChoice={...hallChoice,hallStraightPresenterYMm:[hallBasis.hallFaceYMm,hallBasis.hallFaceYMm+fitted.fixedFeed.receiverLengthMm]}
const conventionalHall=compareHallLightingAccess(hallBasis,conventionalHallChoice)
assert.deepEqual(conventionalHall,hall,'Equal receiver length must preserve independent hall result')
assert.equal(fitted.fixedFeed.receiverLengthMm,old.lowBoundary.axialRequirementMm,'Receiver length differs; replay separately')
const shiftedChoice:HallAccessChoice={...conventionalHallChoice,crossingXZMm:[1150,600]}
const landing=(additionalDepthMm:number)=>compareHallLightingAccess(hallBasis,shiftedChoice,{schema:'ias-hall-lighting-access-edit/1',sourceGeometryDigest:hallBasis.source.geometryDigest,edits:[{kind:'extend-landing-north',additionalDepthMm}]})
const shiftOnly=compareHallLightingAccess(hallBasis,shiftedChoice),landing35=landing(35),landing40=landing(40)
assert.equal(shiftOnly.alternate.status,'GEOMETRY_REJECTED')
assert.equal(landing35.alternate.status,'GEOMETRY_REJECTED')
assert.equal(landing40.alternate.status,'CONDITIONAL_SIMULTANEOUS_PLAN_RESERVATION')
const shiftedStudyReceiver=screenStraightReceiverPlan(shiftedChoice.crossingXZMm[0],old.lowBoundary.studyStraightReceiverYMm,old.choice.receiverWidthMm,old.choice.minimumAccessGapMm,fittedBasis.occupied,fittedBasis.roomBands)
assert.equal(shiftedStudyReceiver.status,'CONDITIONAL_STRIP_GEOMETRY')
const deltaX=shiftedChoice.crossingXZMm[0]-old.localOpenRoute.newOutlet[0]
const turn=feedTurn(fitted.fixedFeed.hallTurn.hallTurnPlanMm,deltaX)
function feedTurn(b:readonly number[],dx:number):readonly[number,number,number,number]{return[b[0]+dx,b[1],b[2]+dx,b[3]]}
const alternateTurnReserve=Math.min(...landing40.alternate.fixed.points.slice(1).map((p,i)=>hallSegmentRectangleDistance(landing40.alternate.fixed.points[i],p,turn)))-hallBasis.existing.bodyRadiusMm
const hallSummary=(v:typeof hall)=>({applicabilityDigest:v.applicabilityDigest,choice:v.choice,source:v.source,editedNoseYMm:v.geometry.stairNoseYMm,
 existing:{status:v.existing.status,presentation:v.existing.presentation,workerEscapeReserveMm:v.existing.workerEscapeReserveMm},
 alternate:{status:v.alternate.status,points:v.alternate.fixed.points,minimumFixedReserveMm:v.alternate.fixed.minimumReserveMm,presentation:v.alternate.presentation,workerEscapeReserveMm:v.alternate.workerEscapeReserveMm,startRailReserveMm:v.alternate.startRailReserveMm},
 worker:v.worker,physicalAcceptance:v.physicalAcceptance,protectedRouteAcceptance:v.protectedRouteAcceptance})
const rectangleGap=(a:readonly number[],b:readonly number[])=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0))
const rectangleOverlap=(a:readonly number[],b:readonly number[])=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]))
const turnWorkerGap=rectangleGap(turn,landing40.worker.planMm)
const turnNearObstacles=landing40.geometry.obstacles.map(o=>({id:o.id,gapMm:rectangleGap(turn,o.boxMm),overlapMm2:rectangleOverlap(turn,o.boxMm)})).filter(o=>o.gapMm<old.choice.minimumAccessGapMm)
assert.equal(turnWorkerGap,27.5)
assert.ok(turnNearObstacles.some(o=>o.id===hallBasis.studyWallId+'+18trim'&&o.overlapMm2>0))
const geometricAlternative={shiftedStudyReceiver,conventionalTurnTrial:{planMm:turn,escapeReserveMm:alternateTurnReserve,workerRectangleGapMm:turnWorkerGap,nearObstacles:turnNearObstacles,requiredReserveMm:old.choice.minimumAccessGapMm,escapeAndWorkerPlanScreenOnly:alternateTurnReserve>=old.choice.minimumAccessGapMm&&turnWorkerGap>=old.choice.minimumAccessGapMm,trimTransitionQualified:false,qualified:false},outlet:old.localOpenRoute.newOutlet,crossingXZMm:shiftedChoice.crossingXZMm,openCarrierLateralCentrelineMm:Math.abs(shiftedChoice.crossingXZMm[0]-old.localOpenRoute.newOutlet[0]),carrierAndBendsQualified:false,shiftOnly:hallSummary(shiftOnly),landing35:hallSummary(landing35),landing40,scope:'Hypothetical +40 mm landing-depth/alternate route from actual model; not a stair design, installed solution or accepted protected path.'}

const photonInput=read('room-lighting-photometry-inputs.json')
const light=compareRoomLightingPhotometry(occupied,photonInput)
assert.equal(light.status,'conditional-comparison')
if(light.status!=='conditional-comparison')throw Error('IAS_PHOTOMETRY_UNAVAILABLE')
const getPhoto=(p:ReturnType<typeof compareRoomLightingPhotometry>,id:string)=>{
 const r=p.rooms.find(r=>r.roomId===id)
 if(!r||!('checks' in r)||!r.checks)throw Error('IAS_PHOTOMETRY_ROOM_UNAVAILABLE:'+id)
 return r
}
const studyId='GROUND/G-STUDY',kitchenId='GROUND/G-KITCHEN',refStudy=getPhoto(light,studyId),refKitchen=getPhoto(light,kitchenId)
const changeCase=structuredClone(caseInput) as {rooms:{roomId:string;lamps:{id:string;positionMm:number[];connectionMm:number[];leadRouteMm:number[][]}[]}[]}
// Change actual candidate emitter position, not merely identity. Retain electrical connection and route.
const lamp=changeCase.rooms.find(r=>r.roomId===studyId)?.lamps.find(l=>l.id==='study/desk-task')
if(!lamp)throw Error('IAS_DESK_SOURCE_MISSING')
lamp.positionMm=[...lamp.positionMm.slice(0,2),1380]
const moved=compareRoomLightingPhotometry(compileOccupiedLightingGeometry(occupiedBasis,changeCase),photonInput)
const movedStudy=getPhoto(moved,studyId)
assert.notEqual(movedStudy.dependencyDigest,refStudy.dependencyDigest)
assert.deepEqual(getPhoto(moved,kitchenId),refKitchen,'Unrelated kitchen result changed')
const deskClear=(p:typeof refStudy)=>p.checks.find(c=>c.taskId==='study/desk-reading')?.scenarios.find(s=>s.id==='clear-full')
assert.ok(deskClear(refStudy)?.statistics&&deskClear(movedStudy)?.statistics)
assert.ok(deskClear(movedStudy)!.statistics!.averageLux<deskClear(refStudy)!.statistics!.averageLux)
const window=compareRoomLightingPhotometry(compileOccupiedLightingGeometry(occupiedBasis,caseInput,{schema:'ias-occupied-room-lighting-edit/1',sourceGeometryDigest:occupiedBasis.source.geometryDigest,edits:[{kind:'resize-opening',openingId:'GROUND/south-window-0',valueMm:1020}]}),photonInput)
assert.notEqual(getPhoto(window,studyId).dependencyDigest,refStudy.dependencyDigest)
assert.deepEqual(getPhoto(window,kitchenId),refKitchen)
// Diagnostic only: use the same actual floor emitters and room geometry as ambient-only sources.
// The relaxed distance screen is explicit for this rejected comparison; it does not change the reviewed room scheme.
const ambientCase=structuredClone(caseInput) as {rooms:{roomId:string;tasks:{id:string;preferredLampIds:string[];maxDistanceMm:number}[]}[]}
const ambientInput=structuredClone(photonInput) as {rooms:{roomId:string;checks:{scenarios:{id:string}[]}[]}[]}
for(const room of ambientCase.rooms){
 const floorId=room.roomId===studyId?'study/floor-arrival':'kitchen/floor-ambient'
 for(const task of room.tasks){task.preferredLampIds=[floorId];task.maxDistanceMm=6000}
}
for(const room of ambientInput.rooms)for(const check of room.checks)check.scenarios=check.scenarios.filter(v=>v.id==='clear-full')
const ambientOnly=compareRoomLightingPhotometry(compileOccupiedLightingGeometry(occupiedBasis,ambientCase),ambientInput)
const ambientWitness=[getPhoto(ambientOnly,studyId),getPhoto(ambientOnly,kitchenId)].map(r=>({roomId:r.roomId,dependencyDigest:r.dependencyDigest,checks:r.checks.map(c=>({taskId:c.taskId,statistics:c.scenarios[0]?.statistics,state:c.scenarios[0]?.state}))}))
assert.ok(ambientWitness.every(r=>r.checks.every(c=>c.state==='below-selected-direct-hypothesis')))
const obstruction=hallBasis.obstacles.find(o=>o.id==='study-chair')
if(!obstruction)throw Error('IAS_HALL_ADVERSE_FURNITURE_MISSING')
const adverseHall=compareHallLightingAccess(hallBasis,hallChoice,{schema:'ias-hall-lighting-access-edit/1',sourceGeometryDigest:hallBasis.source.geometryDigest,edits:[{kind:'move-obstacle',id:obstruction.id,boxMm:[900,3650,1200,4000]}]})
assert.ok(adverseHall.existing.fixed.minimumReserveMm!<0)
assert.notEqual(adverseHall.applicabilityDigest,hall.applicabilityDigest)
assert.throws(()=>compareHallLightingAccess(hallBasis,hallChoice,{schema:'ias-hall-lighting-access-edit/1',sourceGeometryDigest:'stale',edits:[{kind:'move-obstacle',id:obstruction.id,boxMm:[900,3650,1200,4000]}]}),/STALE_OR_INVALID/)
const sourcePaths=[
 'project/ias/studies/room-lighting-system.results.json','project/ias/studies/room-lighting-service.results.json','project/ias/studies/room-lighting-occupied-candidate.json','project/ias/studies/room-lighting-service-inputs.json',
 'project/ias/studies/room-lighting-fitted-station-inputs.json','project/ias/studies/room-lighting-photometry-inputs.json',
 'compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.ts','compiler/reference-house/current-design/assemblies/room-lighting-hall-access.ts','compiler/reference-house/current-design/assemblies/room-lighting-photometry.ts','compiler/reference-house/current-design/assemblies/room-lighting-low-station-drawing.ts',
 'project/ias/studies/room-lighting-low-station.ts'
]
const sourceHashes=Object.fromEntries(sourcePaths.map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,root))).digest('hex')]))
const body={schema:'ias-room-low-station-result/1',scope:'conditional candidate; exact predecessor retained; no electrical, physical, product or protected route acceptance',
 predecessor:{head:'5d4c286a77f48dfea78a5ef90bdabac0f710ede8',identity:prior.identity,heldHighAxes:[old.lowBoundary.previousAxisXZMm,old.lowBoundary.retainedAdjacentAxisXZMm]},sourceHashes,
 fitted,hall,conventionalHall:{...hallSummary(conventionalHall),fullResultIdenticalTo:'hall'},geometricAlternative,light,ambientWitness,
 editWitness:{deskEmitterHeight:{beforeMm:1050,afterMm:1380,before:deskClear(refStudy)?.statistics,after:deskClear(movedStudy)?.statistics,oldDigest:refStudy.dependencyDigest,newDigest:movedStudy.dependencyDigest,kitchenUnchanged:true},
 window:{studyDigestBefore:refStudy.dependencyDigest,studyDigestAfter:getPhoto(window,studyId).dependencyDigest,kitchenUnchanged:true,directOnly:true},
 hallObstruction:{id:obstruction.id,oldDigest:hall.applicabilityDigest,newDigest:adverseHall.applicabilityDigest,reserveBefore:hall.existing.fixed.minimumReserveMm,reserveAfter:adverseHall.existing.fixed.minimumReserveMm}},physicalAcceptance:false,ownerAcceptance:false}
const identity=createHash('sha256').update(JSON.stringify(body)).digest('hex')
const result={...body,identity}
type XY=readonly[number,number]
type XYZ=readonly[number,number,number]
type Box=readonly[number,number,number,number]
const xy=(a:readonly number[]):XY=>{assert.equal(a.length,2);return[a[0],a[1]]}
const xyz=(a:readonly number[]):XYZ=>{assert.equal(a.length,3);return[a[0],a[1],a[2]]}
const box=(a:readonly number[]):Box=>{assert.equal(a.length,4);return[a[0],a[1],a[2],a[3]]}
const s=fitted.station,feed=fitted.fixedFeed,product=s.component
const supportWindow:Box=[hallBasis.untrimmedBayMm[0]-300,hallBasis.hallFaceYMm-240,hallBasis.existing.points[2][0]+400,hallBasis.stairNoseYMm+250]
const section=drawFittedLowStation({
 identity,crossingXZ:xy(old.lowBoundary.crossingXZMm),retainedHighAxes:[xy(old.lowBoundary.previousAxisXZMm),xy(old.lowBoundary.retainedAdjacentAxisXZMm)],
 finishY:xy(old.lowBoundary.finishFacesYMm),coreY:xy(old.lowBoundary.coreFacesYMm),mouthMm:old.lowBoundary.mouthMm,axialMm:old.lowBoundary.axialRequirementMm,
 reservedOutlet:xyz(old.localOpenRoute.newOutlet),productOutlet:xyz(s.directMounted.outlet),productReference:product.model.split(" 1-gang")[0],bodyDimsMm:xyz(product.overallWHDMm),
 boxDepthMm:product.backboxDepthMm,knockoutMm:product.knockoutDiameterMm,carrierGrossMm:s.reservedPlane.carrierGrossDepthMm,
 stockSummary:`Stock diagonal ${feed.stockDiagonalMm.toFixed(2)} · >${feed.requiredEffectiveMouthMm.toFixed(2)} effective`,
 studyReceiverMm:old.lowBoundary.studyStraightReceiverYMm,hallReceiverMm:old.lowBoundary.hallStraightPresenterYMm,
 board:{station:box(fitted.upstreamBoard.boardPlanMm),field:box(fitted.upstreamBoard.boardFieldPlanMm),conflictCount:fitted.upstreamBoard.boardConflicts.length},supportPoints:[...feed.temporarySupport.workPointsMm.study,...feed.temporarySupport.workPointsMm.hall].map(xyz),
 stationHold:'Catalogue envelope and nominal port only; liner, actual terminals, tools and supported front draw remain held.',
 isolationHold:'No proven circuit isolation, fitted support, safe escape arrangement, electrical tests or physical acceptance.',
 stages:feed.stageTable.map((v,i)=>({title:v.state,note:[
  'Identify independent upstream isolation and retained circuits.',
  'Engage separate front-component rest before last fixing releases.',
  'Capture old stock at both mouths before final release.',
  'Introduce new stock on overlapping positive supports.',
  'Restore protection, closures and complete required tests.'
 ][i]??'See exact stage definitions in receipt.'}))
},{
 studyFaceY:hallBasis.hallFaceYMm,viewBounds:supportWindow,floorBands:[hallBasis.untrimmedBayMm],
 obstacles:hallBasis.obstacles.filter(o=>o.boxMm[0]<supportWindow[2]&&o.boxMm[2]>supportWindow[0]&&o.boxMm[1]<supportWindow[3]&&o.boxMm[3]>supportWindow[1]).map(o=>({id:o.id,box:o.boxMm})),
 preservedPath:hallBasis.existing.points,radiusMm:hallBasis.existing.bodyRadiusMm,presenter:hall.presenterPlanMm,escapeReserveMm:hall.existing.presentation.reserveMm,
 candidatePath:hall.alternate.fixed.points,worker:hall.worker.planMm,
 notes:[`Existing fixed reserve ${hall.existing.fixed.minimumReserveMm} mm; presenter fails before tools.`,
  `At +${hallChoice.minimumAccessGapMm} setting, max projection ${hall.existing.maxPresenterProjectionAtSettingMm.toFixed(1)} mm vs ${old.lowBoundary.axialRequirementMm} required.`,
  'Local view only; alternate route and worker are not accepted.']
})
const photoGrids:PhotoGrid[]=[refStudy,refKitchen].flatMap(room=>room.checks.map(check=>{
 const clear=check.scenarios.find(v=>v.id==='clear-full')
 if(!clear?.statistics||!check.taskPlaneCentreMm||!clear.grid.length)throw Error('IAS_PHOTOMETRY_GRID_MISSING:'+check.taskId)
 const points=clear.grid.map(g=>({x:g.pointMm[0],y:g.pointMm[1],lux:g.directLux!})),xs=points.map(p=>p.x),ys=points.map(p=>p.y)
 const sources=room.sources.filter(v=>check.sources.includes(v.lampId)&&v.positionMm)
 const stats=clear.statistics
 return{name:check.taskId.split('/').at(-1)!.replaceAll('-',' '),bounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],points,
 source:sources.map(v=>v.positionMm!),pointZ:check.taskPlaneCentreMm[2],averageTarget:check.targets.averageLux,minimumTarget:check.targets.minimumLux,
 minimum:stats.minimumLux,average:stats.averageLux,maximum:stats.maximumLux,uniformity:stats.uniformityMinOverMean,
 assumption:sources.map(v=>`${v.peakCd} cd · cosine^${v.exponent} · ${v.hemisphereFluxLm.toFixed(0)} lm (hypothetical)`).join('; '),
 qualification:'Clear full output; degraded output and occlusion cases are separate comparisons.'}
}))
const photo=drawRoomLightPhotometry(photoGrids,identity)
const hallPanel=(v:typeof hall,alternate:boolean):HallAccessDrawing=>{
 const g=v.geometry,bounds:Box=[supportWindow[0],supportWindow[1],supportWindow[2],Math.max(supportWindow[3],g.stairNoseYMm+250)]
 return {studyFaceY:g.hallFaceYMm,viewBounds:bounds,floorBands:[g.untrimmedBayMm],obstacles:g.obstacles.map(o=>({id:o.id,box:o.boxMm})),preservedPath:hallBasis.existing.points,radiusMm:g.existing.bodyRadiusMm,presenter:v.presenterPlanMm,escapeReserveMm:(alternate?v.alternate:v.existing).presentation.reserveMm,candidatePath:alternate?v.alternate.fixed.points:undefined,worker:v.worker.planMm,turn:alternate?turn:undefined,notes:[]}
}
const commonOutlet={outletX:old.localOpenRoute.newOutlet[0],outletY:old.localOpenRoute.newOutlet[1]}
const alternativePlan=drawHallAlternativeComparison([
 {name:'01  Existing crossing — rejected',drawing:hallPanel(hall,false),noseY:hallBasis.stairNoseYMm,crossingX:hallChoice.crossingXZMm[0],...commonOutlet,workerEscapeMm:hall.existing.workerEscapeReserveMm,workerPresenterMm:hall.worker.presenterReserveMm,workerReachMm:hall.worker.reachReserveMm,note:'Existing protected path fails before actual tooling.'},
 {name:'02  +40 mm landing sensitivity only',drawing:hallPanel(landing40,true),noseY:landing40.geometry.stairNoseYMm,crossingX:shiftedChoice.crossingXZMm[0],...commonOutlet,workerEscapeMm:landing40.alternate.workerEscapeReserveMm,workerPresenterMm:landing40.worker.presenterReserveMm,workerReachMm:landing40.worker.reachReserveMm,note:'Conditional plan reservation; stair and tool proof withheld.',detail:`Turn / worker ${turnWorkerGap.toFixed(1)} mm; actual trim transition held.`}
],identity)

const outputs={'room-lighting-low-station.results.json':JSON.stringify(result,null,2)+'\n',
 'room-lighting-low-station-section.svg':section,'room-lighting-low-station-alternative.svg':alternativePlan,'room-lighting-low-station-photometry.svg':photo}
for(const [name,value]of Object.entries(outputs)){
 if(process.argv.includes('--write'))writeFileSync(path(name),value)
 else assert.equal(readFileSync(path(name),'utf8'),value,'Stale low station output '+name)
}
