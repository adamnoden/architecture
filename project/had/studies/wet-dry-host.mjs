// G112: independent west dry electrical/PV host comparison. No site, circuit,
// product, enclosure, opening, structural adoption or occupied cutover assumed.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const sha=b=>createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')
const sha256=b=>createHash('sha256').update(b).digest('hex')
const f=n=>+n.toFixed(6),x2=a=>a[0]+a[2],y2=a=>a[1]+a[3],min=a=>Math.min(...a)
const fromXYXY=([x,y,a,b])=>[x,y,a-x,b-y]
const area=(a,b)=>Math.max(0,Math.min(x2(a),x2(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y2(a),y2(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>Math.hypot(Math.max(a[0]-x2(b),b[0]-x2(a),0),Math.max(a[1]-y2(b),b[1]-y2(a),0))
const expand=(a,k)=>[a[0]-k,a[1]-k,a[2]+2*k,a[3]+2*k]
const inside=(a,b)=>min([a[0]-b[0],a[1]-b[1],x2(b)-x2(a),y2(b)-y2(a)])
const toBox=p=>[p[0],p[1],-1,p[2],p[3],2]
const pathGap=(points,rect,r)=>f(tubeBoxGap(points.map(p=>[...p,0]),toBox(rect),r))
const rotate=p=>[p[1],p[0],p[3],p[2]] // south→west by reflecting in design-relative x=y
const exactG44={commit:'a74231d8d1eebb1c39da29f957e658e78ed2d40c',tree:'71b4d68549326911b66ef663093f39abb5a5d9b9',parent:'e74d5127d61316c55b101305056405b9cebf79bc',feederBlob:'fbb5372686e9f5fc18c583fe6d929b1f6b8baf37',nicheBlob:'c51f271aebb3e03c29faacad4dbe495dafb321b6',geometryDigest:'082f0a2648cf7dd1954502e9e7826f23dec5838841d060d0b23d31e2125991c9',nicheReceipt:'abe65cb438bec4fbaed0dccb9fe77ed6864fcfa4d70e685cdc4c4fb65ac7fe7e'}
export function bindWestHostG44(workdir=root,expected=exactG44){
 assert.deepEqual(expected,exactG44,'Exact G44 source identity required')
 const get=args=>{const r=spawnSync('git',['-C',workdir,...args],{maxBuffer:10*1024*1024});assert.equal(r.status,0,'G44 exact object absent; fetch retained branch before replay');return r.stdout}
 assert.equal(get(['rev-parse',expected.commit+'^{tree}']).toString().trim(),expected.tree)
 assert.equal(get(['rev-parse',expected.commit+'^']).toString().trim(),expected.parent)
 const read=(name,blob)=>{const b=get(['show',expected.commit+':project/ias/studies/'+name]);assert.equal(sha(b),blob);return JSON.parse(b)}
 const feeder=read('room-lighting-independent-feeder.results.json',expected.feederBlob),niche=read('room-lighting-niche.results.json',expected.nicheBlob)
 assert.equal(feeder.source.geometry.geometryDigest,expected.geometryDigest);assert.equal(niche.identity,expected.nicheReceipt)
 const {identity,...old}=niche;assert.equal(sha256(JSON.stringify(old)),identity)
 assert.equal(feeder.source.local.receipt,identity);assert.deepEqual(feeder.source.local.sourceEdit,niche.selected.edit)
 assert.equal(niche.selected.edit.cloakSouthShiftMm,125);assert.equal(niche.selected.edit.storageSouthShiftMm,125)
 assert.equal(feeder.source.local.escapeReserveMm,17.5);assert.equal(feeder.source.local.lowTrial.dryWorkerCrossing.northDeficitMm,185)
 assert.equal(feeder.source.local.retainedStairAndProtectedRoute,true);assert.equal(feeder.physicalAcceptance,false);assert.equal(niche.physicalAcceptance,false)
 const sourceRows=Object.entries(feeder.source.sourceHashes).map(([p,h])=>{
  // G43's isolated study files were not integrated. Only those explicitly
  // named files may come from the pinned exact G44 tree; canonical source
  // paths must still agree with the current local base, or fail closed.
  const predecessorOnly=p.startsWith('project/ias/studies/room-lighting-niche')
  const path=resolve(workdir,p),present=existsSync(path)
  assert(present||predecessorOnly,'G44 live source missing: '+p)
  const b=present?readFileSync(path):get(['show',expected.commit+':'+p])
  assert.equal(sha256(b),h,'G44 source drift: '+p)
  return {path:p,sha256:h,scope:present?'actual working base':'immutable predecessor study'}
 })
 return {account:expected,sourceRows,feeder,niche}
}
export const wetDryHostSettings={settingEach:10,targetReserve:15,outerSetting:25,hostOuterOrigin:[1000,-3550],hostClear:[2150,1350],hostWallMassTrial:429.5,exteriorApproachWidth:1200,
 actual:{authorisedIncomingAndBoardWays:null,actualPvDcRouteAndIsolators:null,actualFittedCabinetsToolsAndMass:null,actualCapturedHandlingAndIndependentRest:null,actualWeatherFireAcousticSeparation:null,actualDryHostSupportRoofRunoffAndGrade:null,actualIndependentDoorThresholdAndEgress:null,actualDryApproachAndSiteBoundary:null,actualRetirementAndCircuitContinuity:null,actualIndependentHousePenetrationAndRestoration:null}}
// Exact orthogonal rectangle packing screen in a UNION of source floor strips,
// with full represented tasks and occupied furniture excluded in plan. Edges
// of the union and exclusion rectangles enumerate every candidate contact.
function packing(bands,objects,dimensions){
 const [w,d]=dimensions,obs=objects.map(o=>({...o,expanded:expand(o.plan,25)}))
 const ee=[...bands,...obs.map(v=>v.expanded)]
 const axes=(a,k,n)=>[...new Set(a.flatMap(p=>[p[k],p[k]+p[k+2],p[k]-n,p[k]+p[k+2]-n]))].sort((x,y)=>x-y)
 const xs=axes(ee,0,w),ys=axes(ee,1,d),eligible=[]
 for(const x of xs)for(const y of ys){const p=[x,y,w,d];if(Math.abs(bands.reduce((s,v)=>s+area(v,p),0)-w*d)<1e-6)eligible.push(p)}
 const fits=eligible.filter(p=>obs.every(o=>area(p,o.expanded)===0))
 return {dimensions,bands,obstacles:obs,eligibleCount:eligible.length,fitCount:fits.length,firstFit:fits[0]??null,
  scope:'Necessary orthogonal rectangular plan packing in the represented nonoverlapping floor-band union and inflated task exclusions; not universal impossibility, qualified wall or room.'}
}
export function compareWetDryHost(inputs=bindWetHouseSources(),s=wetDryHostSettings){
 const ias=bindWestHostG44()
 const {source,bound,prior}=inputs,{feeder,niche}=ias,model=source.selectedHouse.model,u=source.occupied.utility,g=feeder.source.geometry
 assert.deepEqual(ias.account,exactG44)
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetDryHostSettings.actual).sort());assert(Object.values(s.actual).every(v=>v===null),'Unknown actual electrical/site evidence must remain null')
 for(const k of ['settingEach','targetReserve','outerSetting','hostClear','hostWallMassTrial','exteriorApproachWidth'])assert.deepEqual(s[k],wetDryHostSettings[k],'Exact trial parameter drift; use a new comparison')
 assert.deepEqual([u.electricalStation[2],u.electricalStation[3],u.electricalWorkingField[2],u.electricalWorkingField[3]], [300,650,1000,650])
 assert.deepEqual([u.PVinverter[2],u.PVinverter[3],u.PVworkingField[2],u.PVworkingField[3]], [250,500,1000,600])
 assert.deepEqual(fromXYXY(feeder.source.basis.boardStationMm),u.electricalStation)
 assert.deepEqual(fromXYXY(feeder.source.basis.boardWorkingFieldMm),u.electricalWorkingField)
 assert.deepEqual(g.cloakBoundsMm,[3497,1172,4703,2553]);assert.deepEqual(g.storageBoxMm,[3537.5,1212.5,4662.5,1812.5])
 const actor=prior.access.settings.actorRadius,bodyR=actor+s.settingEach+s.targetReserve,lane=2*bodyR,gauge=prior.access.gaugeRenewal.sourceGauge
 assert.equal(actor,325);assert.equal(lane,700);assert.deepEqual(gauge,[640,630,720])
 const equipmentWidth=[u.electricalStation[3],u.PVinverter[3]],equipmentDepth=[u.electricalStation[2],u.PVinverter[2]],fieldWidth=[u.electricalWorkingField[3],u.PVworkingField[3]],fieldDepth=[u.electricalWorkingField[2],u.PVworkingField[2]]
 assert.deepEqual(s.hostClear,[3*lane+2*s.outerSetting,Math.max(...equipmentDepth)+Math.max(...fieldDepth)+2*s.outerSetting])
 const access=niche.selected.access,fitted=niche.selected.fitted
 const studyObstacles=[...g.studyObstacles.map(v=>({id:v.id,plan:fromXYXY(v.boxMm)})),
  {id:'G43-study-operator',plan:fromXYXY(access.study.workerPlanMm)},{id:'G43-receiver',plan:fromXYXY(access.study.receiverPlanMm)},{id:'G43-first-rest',plan:fromXYXY(fitted.frontRest.restPlanMm)},
  {id:'G43-lamp',plan:fromXYXY(niche.inputs.accessChoice.studyLampReservationMm)},
  ...access.study.accessStripsMm.map((p,i)=>({id:'G43-study-access-'+i,plan:fromXYXY(p)})),
  ...g.studyDoor.checkedFramePieces.map((p,i)=>({id:'study-door-frame-'+i,plan:p}))]
 const studyDoorLeaf=g.studyDoor.leaf,doorHinge=g.studyDoor.hinge
 studyObstacles.push({id:'study-door-conservative-full-swing',plan:[doorHinge[0]-studyDoorLeaf[1],doorHinge[1]-studyDoorLeaf[0]-studyDoorLeaf[1],studyDoorLeaf[0]+2*studyDoorLeaf[1],studyDoorLeaf[0]+2*studyDoorLeaf[1]]})
 const studyEmitter=source.material.heat.emitterSchedule.find(v=>v.id==='study-W'),liveEmitter=g.studyObstacles.find(v=>v.id==='service-emitter-study-W')
 const e=fromXYXY(liveEmitter.boxMm);studyObstacles.push({id:'study-emitter-full-front-pull',plan:[e[0],e[1],e[2]+studyEmitter.renewal.requiredFrontPull,e[3]]})
 const cloakBand=fromXYXY(g.cloakBoundsMm),cloakObstacles=[{id:'G44-hanging',plan:fromXYXY(g.storageBoxMm)},...feeder.source.basis.extraCloakReservations.map(v=>({id:v.id,plan:fromXYXY(v.boxMm)})),{id:'G44-slide-operator',plan:fromXYXY(feeder.source.basis.slide.operatorStripMm)}]
 const studyBands=g.studyBandsMm.map(fromXYXY),living=model.rooms.living.bounds,
  livingObstacles=Object.entries(model.groundFurniture).filter(([id,p])=>area(p,living)>0).map(([id,plan])=>({id,plan}))
 for(const id of ['living-W','living-N2']){const v=source.material.heat.emitterSchedule.find(q=>q.id===id),p=v.completePlanWithValvesAndBrackets,k=v.renewal.requiredFrontPull;livingObstacles.push({id:id+'/full-pull',plan:id.endsWith('-W')?[p[0],p[1],p[2]+k,p[3]]:[p[0],p[1]-k,p[2],p[3]+k]})}
 const orientations=[s.hostClear,[...s.hostClear].reverse()]
 const interior={study:orientations.map(d=>packing(studyBands,studyObstacles,d)),cloak:orientations.map(d=>packing([cloakBand],cloakObstacles,d)),living:orientations.map(d=>packing([living],livingObstacles,d)),
  studyEvenEmpty:orientations.map(d=>packing(studyBands,[],d)),studyAfterDeskChairOnlyMove:orientations.map(d=>packing(studyBands,studyObstacles.filter(q=>!['study-desk','study-chair'].includes(q.id)),d)),
  actualIndependentNewRoomDoor:null,actualWestRoomReauthoring:null,stairChanged:false,trimAllowanceScope:'G44 band union before further trim; original periphery may only reduce the available rectangle; comparisons include 25 task reserve.'}
 const [X,Y]=s.hostOuterOrigin,m=s.hostWallMassTrial,[W,D]=s.hostClear,outer=[X,Y,W+2*m,D+2*m],room=[X+m,Y+m,W,D]
 const centres=[0,1,2].map(i=>room[0]+s.outerSetting+(i+.5)*lane),north=y2(room)-s.outerSetting
 const cabinet=(i)=>[centres[i]-equipmentWidth[i]/2,north-equipmentDepth[i],equipmentWidth[i],equipmentDepth[i]]
 const field=(i)=>[centres[i]-fieldWidth[i]/2,north-equipmentDepth[i]-fieldDepth[i],fieldWidth[i],fieldDepth[i]]
 const board=cabinet(0),pv=cabinet(1),boardWorking=field(0),pvWorking=field(1),dryAisle=[centres[2]-lane/2,room[1]+s.outerSetting,lane,D-2*s.outerSetting]
 const cargoPlaneY=Y,restY=Y-350,bodyWidth=Math.max(gauge[0],gauge[1]),bodyHalf=bodyWidth/2+s.settingEach+s.targetReserve
 // This is an already-supported in-plane gauge stress from the front of
 // the installed station, not a detached live or fitted product operation.
 const cargoLanes=[board,pv].map((p,i)=>{
  const c=centres[i],startY=p[1]-gauge[1]/2,rest=[c-bodyHalf,restY-gauge[1]/2-s.settingEach-s.targetReserve,2*bodyHalf,gauge[1]+2*(s.settingEach+s.targetReserve)],sweep=[c-bodyHalf,rest[1],2*bodyHalf,startY+gauge[1]/2+s.settingEach+s.targetReserve-rest[1]]
  const aperture=[c-lane/2,c+lane/2]
  return {id:i===0?'board':'PV',axis:[[c,startY],[c,restY]],requiredCaptureGauge:gauge,alreadySupportedProxyOnly:true,workingLane:[c-lane/2,room[1],lane,D],rest,sweep,requiredPortalClearWidthMm:lane,cargoPortalSouthAxisY:cargoPlaneY,cargoPortalXBand:aperture,
   sideReserveBeyondGaugeSettingsMm:f(lane/2-bodyHalf),opposedAisleOverlapMm2:f(area(sweep,dryAisle)),otherStationOverlapMm2:f(area(sweep,i===0?pv:board)),actualCompleteMovingLoadAndTransfer:null}
 })
 const cargoPortal=[centres[0]-lane/2,Y,2*lane,m], personnelPortal=[x2(room),room[1]+s.outerSetting+300,m,lane]
 // Separate side exit and external approach; no shared cargo door. The
 // external dry and cargo lanes are disjoint, site/actual grade are null.
 const dryExternalApproach=[x2(outer),Y-1750,s.exteriorApproachWidth,D+2*m+1750],
  doorMid=personnelPortal[1]+lane/2,bodyRoute=[[centres[2],doorMid],[x2(outer)+s.exteriorApproachWidth/2,doorMid],[x2(outer)+s.exteriorApproachWidth/2,dryExternalApproach[1]+s.exteriorApproachWidth/2]]
 const canopy=bound.geometry.walkway.outerBands,posts=bound.geometry.walkway.postEnvelopeRectangles,
  exteriorCheck=(id,rect,obstacles)=>({id,rect,rows:obstacles.map(q=>({id:q.id,overlapMm2:f(area(rect,q.plan)),rawGapMm:f(gap(rect,q.plan)),reserveAfterTwoSettingsMm:f(gap(rect,q.plan)-2*s.settingEach)}))})
 const house=bound.geometry.house,frontX=bound.geometry.frontDoor.centre-s.exteriorApproachWidth/2
 const frontProjection=[frontX,dryExternalApproach[1]-1200,s.exteriorApproachWidth,-dryExternalApproach[1]+1200]
 const knownExternal=[...canopy.map((plan,i)=>({id:'pedestrian-only-covered-outer-band-'+i,plan})),...posts.map((plan,i)=>({id:'independent-canopy-post-'+i,plan})),{id:'front-straight-approach-projection',plan:frontProjection},{id:'detached-wet-pavilion',plan:bound.geometry.pavilionBody},{id:'southern-wet-bay',plan:prior.exactFixedBay.access.bay},...Object.entries(bound.geometry.protectedPlan).map(([id,plan])=>({id,plan})),{id:'foul-stack',plan:bound.geometry.foulStack}]
 const exactWindowRows=side=>model.archOpeningRegister.GROUND.filter(v=>v.wall===side&&v.kind==='window').map(v=>{
  const q=source.corner.changes.find(r=>r.id===v.id&&r.level==='GROUND'&&r.side===side)
  const band=q?.clear??[v.centre-v.width/2,v.centre+v.width/2]
  return {id:v.id,authoredCentre:q?.new??v.centre,rawBand:band,sill:q?.sill??v.sill,head:q?.head??v.head,rewound:!!q}
 })
 const weatherProjection=bound.geometry.weatherFaceX-house[2],faceTrial=-weatherProjection
 const build=(id,rotation)=>{
  const r=rotation?rotate:p=>p,body=r(outer),approach=r(dryExternalApproach),lanes=cargoLanes.map(v=>({...v,rest:r(v.rest),sweep:r(v.sweep),workingLane:r(v.workingLane),axis:v.axis.map(p=>rotation?[p[1],p[0]]:p)}))
  const dryRoute=bodyRoute.map(p=>rotation?[p[1],p[0]]:p),side=rotation?'outer-west':'outer-south',edge=rotation?[body[1],y2(body)]:[body[0],x2(body)]
  const approachEdge=rotation?[approach[1],y2(approach)]:[approach[0],x2(approach)]
  const projection=(band,a)=>f(Math.max(0,Math.min(a[1],band[1])-Math.max(a[0],band[0])))
  const windowRows=exactWindowRows(side).map(v=>({...v,bodyProjectionOverlapMm:projection(v.rawBand,edge),approachProjectionOverlapMm:projection(v.rawBand,approachEdge),actualDaylightWindowAccessAndScaffold:null}))
  const frontClear=faceTrial-(rotation?x2(body):y2(body))
  const checks=[exteriorCheck('dry host',body,knownExternal),exteriorCheck('independent dry approach',approach,knownExternal),...lanes.map(v=>exteriorCheck(v.id+'/outer first rest',v.rest,knownExternal))]
  // Strict full-plan screen for alternative host and approaches against
  // finite known wet/drain/support reservations, not a model of uncommissioned terrain.
  const wetTerritories=bound.geometry.reentry.filter(v=>/RWT|wet|MAT-duty-(foul|incoming-water|rear-soil|east-soil)/i.test(v.id)).filter(v=>Array.isArray(v.axesXYZMm[0])&&Array.isArray(v.axesXYZMm[1])).map(v=>({id:v.id,plan:[v.axesXYZMm[0][0],v.axesXYZMm[1][0],v.axesXYZMm[0][1]-v.axesXYZMm[0][0],v.axesXYZMm[1][1]-v.axesXYZMm[1][0]]})).filter(v=>v.plan.every(Number.isFinite))
  const wetScreen=checks.flatMap(q=>wetTerritories.filter(v=>area(q.rect,v.plan)>0).map(v=>({id:q.id,wet:v.id,overlapMm2:f(area(q.rect,v.plan))})))
  const bodyObstacleRows=[r(board),r(pv),...lanes.map(v=>v.sweep)].map((v,i)=>({id:['board','pv','board-withdrawal','PV-withdrawal'][i],reserveMm:f(pathGap(dryRoute,v,actor+s.settingEach))}))
  const taskPaths=[boardWorking,pvWorking].map((field,i)=>{
   const centre=[centres[i],field[1]+field[3]/2],points=[[centres[2],doorMid],[centres[2],centre[1]],centre].map(p=>rotation?[p[1],p[0]]:p)
   return {id:i===0?'board':'PV',points,reverse:[...points].reverse(),fixedRows:[r(board),r(pv)].map((p,j)=>({id:j===0?'board':'PV',reserveMm:pathGap(points,p,actor+s.settingEach)})),roomReserveAfterActorAndSettingMm:f(min(points.map(p=>inside([p[0],p[1],0,0],r(room))))-actor-s.settingEach),
    ifAnotherCargoMoves:lanes.filter(v=>v.id!==(i===0?'board':'PV')).map(v=>({id:v.id,reserveMm:pathGap(points,v.sweep,actor+s.settingEach)})),actualSameTimeTaskAndMaintainedEgress:null}
  })
  const sequentialTaskAccessComparison=taskPaths.every(q=>q.roomReserveAfterActorAndSettingMm>=s.targetReserve&&q.fixedRows.every(v=>v.reserveMm>=s.targetReserve))
  return {id,outer:body,room:r(room),board:r(board),boardWorking:r(boardWorking),pv:r(pv),pvWorking:r(pvWorking),dryAisle:r(dryAisle),cargoPortal:r(cargoPortal),personnelPortal:r(personnelPortal),cargoLanes:lanes,dryExternalApproach:approach,bodyRoute:dryRoute,bodyObstacleRows,taskPaths,sequentialTaskAccessComparison,actualSimultaneousCabinetHandlingNotQualified:true,
   clearRoomMm:s.hostClear,wallMassReservationMm:m,wallMassScope:'Reuses actual Reference House envelope dimension as conservative exterior footprint comparison only, not a dry lodge wall selection.',
   windowInterference:{side,weatherPlaneDesignRelativeTrialMm:faceTrial,scope:'Opposite mirror of actual source east weather-plane projection for geometry sensitivity; actual west/south finish and support/lighting access not assumed.',frontageClearWidthMm:f(frontClear),sourceApproachTargetMm:s.exteriorApproachWidth,reserveAfterTwoSettingsMm:f(frontClear-s.exteriorApproachWidth-2*s.settingEach),windowRows,actualShadeWindowOperationAndAccess:null},
   envelopeRows:checks,wetTerritoryPlanOverlaps:wetScreen,geometricIndependentDryEnvelopeScreen:checks.every(v=>v.rows.every(q=>q.overlapMm2===0&&q.reserveAfterTwoSettingsMm>=s.targetReserve))&&wetScreen.length===0&&bodyObstacleRows.every(q=>q.reserveMm>=s.targetReserve)&&frontClear-s.exteriorApproachWidth-2*s.settingEach>=s.targetReserve&&lanes.every(q=>q.opposedAisleOverlapMm2===0&&q.otherStationOverlapMm2===0)&&sequentialTaskAccessComparison,
   sourceExteriorGradeComparatorMm:bound.geometry.frontApproach.authoredExteriorGrade,ifHouseFloorHostWithoutGradeRiseMm:bound.geometry.frontApproach.front.rise,ifHouseFloorHostWithoutGradeRampReservationMm:bound.geometry.frontApproach.front.totalStraightReservation,
   actualHostFloorZ:null,actualHostCeilingOrRoofZ:null,actualSiteLevelAndGrade:null,actualIndependentIncomingSource:null,actualFullRoomAndEnvelopeQualification:null,physicalAcceptance:false,operationalPermission:false}
 }
 const south=build('south-west detached dry host',false),west=build('west-side detached dry host',true)
 // The west alternative cannot borrow a local path through the retained
 // radiator/Study occupied operation: explicitly sample the direct face.
 const oldTerminal=g.cloakHostFaceXMm,westDirect=[[faceTrial,2100],[oldTerminal,2100]],westEntryRows=studyObstacles.map(q=>({id:q.id,marginMm:f(pathGap(westDirect,q.plan,50+s.settingEach))}))
 return {schema:'had-wet-dry-host/1',sourceAccount:{G44:ias.account,G44Bindings:ias.sourceRows,G111Prior:inputs.account,source:source.source,scope:'G44 exact source comparison (never adopted), G110 occupied source and actual corner rewind, retained walkway, site unknown.'},settings:s,
  retainedG44:{terminal:feeder.source.local.terminal,nicheReceipt:exactG44.nicheReceipt,edit:feeder.source.local.sourceEdit,storage:g.storageBoxMm,escape:g.escape,stairRetained:true,hostDoesNotAuthorSharedEdit:true},interior,selectedSouthTrial:south,westTrial:west,westDirectFeederObstacleRows:westEntryRows,
  installationScreen:{actualStationaryBodyAndWorkingWidth:[equipmentWidth,fieldWidth],actualSourcePVLocalZ:u.PVinverterLocalZ,gauge,bodyRadius:actor,requiredLaneWidth:lane,minimumPVStressTopMm:(u.PVinverterLocalZ[0]+u.PVinverterLocalZ[1])/2+gauge[2]/2+s.settingEach+s.targetReserve,actualHostClearHeight:null,actualLoweringSupportAndRest:null,gaugeFullWidthWithSettings:bodyHalf*2,minimumCrossLaneReserveMm:lane/2-bodyHalf,scope:'Separate stationary plan and supported horizontal stress proxy after hypothetical dead disconnection. Actual fitted electrical/PV cabinet/body, tools, load restraint, hoist lowering and shared access unknown; no powered or unsupported handling credited.',actualCertifiedFittedRenewal:null},
  decision:'South-west detached dry host plan is a conditional finite reservation only; retain west detached comparator and failed interior fits. Preference is independent supply/approach, preserving G44 niche and wet-only Plant; actual site, envelope and incoming/cable route unknown.',actual:s.actual,completeRouteProved:false,adoptedHouse:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
}
