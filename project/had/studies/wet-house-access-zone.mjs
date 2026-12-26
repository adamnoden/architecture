// G111 access/layout alternative against the immutable G110 southern route.
// No new structural or fire opening is authorized by this comparison.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readWetSouthEntrySources} from './wet-south-entry.mjs'
import {finiteBends} from './incoming-water-geometry.mjs'
import {segmentBodyDistance} from './service-interface-geometry.mjs'
const priorBlob='bf82dfa1b8c337a301ca5b6fab294ed48a02b498'
const f=n=>+n.toFixed(6),x1=r=>r[0]+r[2],y1=r=>r[1]+r[3]
const area=(a,b)=>Math.max(0,Math.min(x1(a),x1(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y1(a),y1(b))-Math.max(a[1],b[1]))
const gap=(a,b)=>{const dx=Math.max(a[0]-x1(b),b[0]-x1(a)),dy=Math.max(a[1]-y1(b),b[1]-y1(a));return dx>0||dy>0?Math.hypot(Math.max(dx,0),Math.max(dy,0)):Math.max(dx,dy)}
const pointRect=(p,b)=>Math.hypot(Math.max(b[0]-p[0],p[0]-x1(b),0),Math.max(b[1]-p[1],p[1]-y1(b),0))
const pointSeg=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],ss=dx*dx+dy*dy,t=ss?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/ss)):0;return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
const on=(a,b,c)=>Math.abs(orient(a,b,c))<1e-8&&c[0]>=Math.min(a[0],b[0])-1e-8&&c[0]<=Math.max(a[0],b[0])+1e-8&&c[1]>=Math.min(a[1],b[1])-1e-8&&c[1]<=Math.max(a[1],b[1])+1e-8
const segSeg=(a,b,c,d)=>{
 const ab1=orient(a,b,c),ab2=orient(a,b,d),cd1=orient(c,d,a),cd2=orient(c,d,b)
 if((ab1*ab2<0&&cd1*cd2<0)||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))return 0
 return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b))
}
const segRect=(a,b,r)=>Math.min(pointRect(a,r),pointRect(b,r),...[[r[0],r[1]],[x1(r),r[1]],[x1(r),y1(r)],[r[0],y1(r)]].map((c,i,cs)=>segSeg(a,b,c,cs[(i+1)%4])))
const pathRect=(path,r)=>Math.min(...path.slice(1).map((p,i)=>segRect(path[i],p,r)))
const pathSeg=(path,a,b)=>Math.min(...path.slice(1).map((p,i)=>segSeg(path[i],p,a,b)))
const square=(x,y,w,h=w)=>[x-w/2,y-h/2,w,h]
const inside=(a,b)=>Math.min(a[0]-b[0],a[1]-b[1],x1(b)-x1(a),y1(b)-y1(a))
const boxPlan=b=>[b[0],b[1],b[3],b[4]]
export const wetHouseAccessZoneSettings={
 units:'mm',settingEach:10,reserve:15,walkingRadius:325,walkingHead:2300,fanRadius:300,reach:650,
 trialOpeningWest:9620,fanCentre:[10350,1900],
 independentDryWallAndBarrier:true,exclusiveFanOperation:true,electricalIsolated:true,washerParked:true,
 positiveIndependentCapture:true,retainedColdEntry:true,
 actual:{newArchAndSupport:null,classifiedClosure:null,accessEquipmentAndTools:null,fanContactAndRemovalPath:null,
  actualTrunkTakeoff:null,gradeAndThermal:null,receivingAndDrainage:null,fullFittedRenewal:null,temporaryClosureAndInterlock:null}
}
// Authored search witness, not a sample-based acceptance calculation. It is
// subsequently simplified and all continuous segments are compared exactly.
const witness=[[8900,3200],[9610,3200],[9910,2900],[9910,2890],[9950,2850],[9950,2840],[9970,2820],[9970,2810],[9980,2800],[9980,2780],[9990,2770],[9990,2750],[10000,2740],[10000,2710],[10010,2700],[10010,2580],[10020,2570],[10020,2560],[10030,2550],[10030,2540],[10040,2530],[10040,2510],[10050,2500],[10050,2460],[10060,2450],[10060,2200],[10350,1910],[10350,1900]]
function pinnedPrior(){const b=readFileSync(new URL('./wet-south-result.json',import.meta.url));assert.equal(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex'),priorBlob,'G110 exact result drift');const r=JSON.parse(b);for(const k of ['completeRouteProved','physicalAcceptance','siteAcceptance','adoptedHouse','operationalPermission'])assert.equal(r[k],false);return r}
function wallsAsRects(walls,finish,west){
 return walls.flatMap(w=>{
  const vertical=w.a[0]===w.b[0],axis=vertical?1:0,start=w.a[axis],end=w.b[axis],holes=(w.holes??[]).map((p,i)=>w.id==='utility-north'&&i===0?[west,p[1]]:p)
  let at=start;const spans=[]
  for(const h of holes){const a=Math.max(start,h[0]+finish),b=Math.min(end,h[1]-finish);if(a>at)spans.push([at,a]);at=Math.max(at,b)}
  if(end>at)spans.push([at,end])
  return spans.map(([a,b],i)=>({id:w.id+'/'+i,plan:vertical?[w.finishedFaces[0],a,w.finishedFaces[1]-w.finishedFaces[0],b-a]:[a,w.finishedFaces[0],b-a,w.finishedFaces[1]-w.finishedFaces[0]]}))
 })
}
// Vertically separated tubes are omitted only when even their complete radius,
// setting and reserve cannot touch the walking-body Z interval.
function lowTubePieces(tubes,s){
 return tubes.flatMap(v=>v.points.slice(1).flatMap((b,i)=>{
  const a=v.points[i],lo=-v.radius-s.settingEach-s.reserve,hi=s.walkingHead+v.radius+s.settingEach+s.reserve,dz=b[2]-a[2]
  let t0=0,t1=1
  if(dz){t0=Math.max(0,Math.min((lo-a[2])/dz,(hi-a[2])/dz));t1=Math.min(1,Math.max((lo-a[2])/dz,(hi-a[2])/dz))}
  else if(a[2]<lo||a[2]>hi)return []
  if(t0>t1)return []
  return [{id:v.id,a:a.map((n,k)=>n+(b[k]-n)*t0),b:a.map((n,k)=>n+(b[k]-n)*t1),radius:v.radius}]
 }))
}
export function compareWetHouseAccessZone(s=wetHouseAccessZoneSettings){
 assert.equal(s.units,'mm');assert(Object.values(s.actual).every(v=>v===null),'Do not invent actual house/service evidence')
 const source=readWetSouthEntrySources(),prior=pinnedPrior(),w=source.wet,interior=prior.inside,m=source.selectedHouse.model,u=source.occupied.utility,fan=w.source.retained.fan
 assert.equal(m.shell,12000);assert.equal(w.source.geometry.shell,12000);assert.deepEqual(fan.selectedRoute.maintenance.body,[11035,2090])
 const walls=w.source.geometry.groundWalls,north=walls.find(v=>v.id==='utility-north'),spine=walls.find(v=>v.id==='service-spine'),plant=walls.find(v=>v.id==='plant-intermediate-arch'),finish=m.internalArchControls.actualRadialFinish
 assert.deepEqual(north.holes,[[10250,11150]]);assert.deepEqual(spine.holes,[[2750,3650]])
 const fixed=[...Object.entries(m.groundFurniture).map(([id,plan])=>({id,plan})),...['washer','sink','valveBay','rearServiceChase','electricalStation','PVinverter','rackFoot','rackPost'].map(id=>({id:'occupied/'+id,plan:u[id]})),...u.seatPlan.map((plan,i)=>({id:'seat-'+i,plan}))]
 const room=[spine.finishedFaces[1],m.envelope,12000-m.envelope-spine.finishedFaces[1],north.finishedFaces[0]-m.envelope]
 const tubes=[...interior.routes.map(v=>({id:v.id,points:v.points,radius:v.radius+v.sagitta})),...w.source.retained.paths.map(v=>({id:v.id,points:v.pointsMm,radius:v.radiusWithSupportsMm})),...source.underSill.branches.map(v=>({id:'cold/'+v.id,points:finiteBends(v.coordinates,75,1).path,radius:source.material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+s.settingEach}))]
 const low=lowTubePieces(tubes,s)
 const walkingRows=(path,west)=>({
  walls:wallsAsRects(walls,finish,west).map(v=>({id:v.id,margin:f(pathRect(path,v.plan)-s.walkingRadius-s.settingEach-s.reserve)})),
  fixtures:fixed.map(v=>({id:v.id,margin:f(pathRect(path,v.plan)-s.walkingRadius-s.settingEach-s.reserve)})),
  tubes:tubes.map(v=>({id:v.id,margin:low.some(q=>q.id===v.id)?f(Math.min(...low.filter(q=>q.id===v.id).map(q=>pathSeg(path,q.a,q.b)-s.walkingRadius-q.radius-s.settingEach-s.reserve))):null}))
 })
 const margin=(path,west)=>{const a=walkingRows(path,west);return Math.min(...Object.values(a).flat().map(v=>v.margin).filter(Number.isFinite))}
 const authored=witness.slice(0,-1).concat([s.fanCentre])
 let path=[authored[0]],idx=0
 while(idx<authored.length-1){let j=authored.length-1;while(j>idx+1&&margin([authored[idx],authored[j]],s.trialOpeningWest)<5)j--;path.push(authored[j]);idx=j}
 const revisedWalking=walkingRows(path,s.trialOpeningWest),oldWalking=walkingRows(path,north.holes[0][0])
 // Quantify maximum west jamb for this exact continuous path, keeping the
 // unchanged north/east faces and raw east jamb. The new opening itself is held.
 let lo=s.trialOpeningWest,hi=north.holes[0][0]
 if(margin(path,lo)>=0&&margin(path,hi)<0)for(let j=0;j<42;j++){const z=(lo+hi)/2;if(margin(path,z)>=0)lo=z;else hi=z}
 const oldDryBand=[north.holes[0][0]+finish+s.walkingRadius+s.settingEach+s.reserve,north.holes[0][1]-finish-s.walkingRadius-s.settingEach-s.reserve]
 const heat=interior.routes.find(v=>v.id==='heating-flow'),maxDryAtHeat=interior.settings.passXs[2]-s.walkingRadius-(heat.radius+heat.sagitta)-s.settingEach-s.reserve
 const openingAlternative={path,authoredWitness:authored,oldOpening:north.holes[0],trialOpening:[s.trialOpeningWest,north.holes[0][1]],
  oldDryOnlyCentreInterval:oldDryBand,maximumDryWestSideCentreBesideLowHeat:f(maxDryAtHeat),oldDryWestLaneDeficit:f(oldDryBand[0]-maxDryAtHeat),
  exactMinimumOpeningWestwardChange:margin(path,s.trialOpeningWest)>=0?f(north.holes[0][0]-lo):null,selectedWestwardChange:north.holes[0][0]-s.trialOpeningWest,
  oldWalking,revisedWalking,oldMinimumMargin:margin(path,north.holes[0][0]),revisedMinimumMargin:margin(path,s.trialOpeningWest),
  protectedSpineUnchanged:spine.holes[0],sourceProtectedDoor:m.protectedRoute.doors.find(v=>v.id==='PLANT'),oldRawWidth:north.holes[0][1]-north.holes[0][0],newRawWidth:north.holes[0][1]-s.trialOpeningWest,oldWestPierRawWidth:north.holes[0][0]-north.a[0],newWestPierRawWidth:s.trialOpeningWest-north.a[0],newFinishedWestPierVisibleWidth:s.trialOpeningWest+finish-spine.finishedFaces[1],actualNewArchStructuralAndFinish:null,actualProtectedFireAndDoorOperation:null,
  representedContinuousApproachClear:margin(path,s.trialOpeningWest)>=0,physicalDryRouteProved:false}
 const fanZ=[700,fan.workerEquipmentRequirement.maximumHeadTopLocal],fanPlatform=square(...s.fanCentre,fan.selectedRoute.maintenance.platform[2]),fullField=square(...s.fanCentre,fan.maintenancePlatformPlan[2],fan.maintenancePlatformPlan[3])
 const fanRows=tubes.map(v=>({id:v.id,margin:f(Math.min(...v.points.slice(1).map((p,i)=>segmentBodyDistance(v.points[i],p,s.fanCentre,fanZ,s.fanRadius)))-v.radius-s.settingEach)}))
 const fixtureMargins=field=>fixed.map(v=>({id:v.id,margin:f(gap(field,v.plan)-2*s.settingEach)}))
 const electricalFields=[{id:'electrical-working',plan:u.electricalWorkingField},{id:'PV-working',plan:u.PVworkingField},{id:'washer-first-rest',plan:u.washerFirstRest}]
 const moves=[{id:'initial-positive-capture-lift',box:w.utilityRemoval.stages[0].box},...w.utilityRemoval.stages.slice(1).map(v=>({id:v.id,box:v.box}))]
 assert.equal(moves.length,4);assert.deepEqual(w.utilityRemoval.package.slice(3),[620,610,700])
 const taskOverlap=field=>[...electricalFields,...moves.map(v=>({id:v.id,plan:boxPlan(v.box)}))].map(v=>({id:v.id,plan:v.plan,overlapArea:f(area(field,v.plan))}))
 const podReach=pointRect(s.fanCentre,fan.podPlan),verticalReach=Math.sqrt(Math.max(0,s.reach**2-podReach**2))
 const movedFanTask={priorBody:fan.selectedRoute.maintenance.body,centre:s.fanCentre,priorSource620Gauge:w.utilityRemoval.package,
  bodyShift:s.fanCentre.map((v,i)=>v-fan.selectedRoute.maintenance.body[i]),selected650Platform:fanPlatform,nativeMaximumFieldTranslated:fullField,
  bodyMargins:fanRows,minimumNewWetBodyMargin:Math.min(...fanRows.filter(v=>interior.routes.some(q=>q.id===v.id)).map(v=>v.margin)),
  minimumAllRetainedBodyMargin:Math.min(...fanRows.map(v=>v.margin)),priorBodyMargin:interior.operations.fanWorker.minimumMm,
  selectedPlatformRoomReserve:inside(fanPlatform,room),maximumFieldRoomReserve:inside(fullField,room),
  selectedPlatformFixed:fixtureMargins(fanPlatform),maximumFieldFixed:fixtureMargins(fullField),selectedPlatformOverlap:taskOverlap(fanPlatform),maximumFieldOverlap:taskOverlap(fullField),
  sourceFanPodPlan:fan.podPlan,horizontalNearestPodFace:podReach,maximumVerticalReach:f(verticalReach),
  minimumShoulderElevationToHighestTaskContact:f(fan.workerEquipmentRequirement.requiredTaskContactLocal[1]-verticalReach),
  sourceWorkerHeadLimit:fan.workerEquipmentRequirement.maximumHeadTopLocal,actualContactAndTool:null,
  exclusiveMaintenanceOnly:taskOverlap(fullField).some(v=>v.overlapArea>0),simultaneousElectricalWasherAndRenewalNotCredited:true,approachTaskFieldIntersections:electricalFields.map(v=>({id:v.id,bodyPlanMargin:f(pathRect(path,v.plan)-s.walkingRadius)})),actualRatedMovablePlatformAndSafeIsolation:null,
  physicalFanMaintenanceProved:false}
 const nativeNorth=interior.operations.northOfWorkerDescent
 const shiftNeeds=nativeNorth.sameAxes.map(pair=>{
  const points=nativeNorth.rows.filter(v=>[pair.a,pair.b].includes(v.id))
  const earliest=Math.min(...points.map(v=>v.earliestNorthDescentYMm)),later=Math.max(...points.map(v=>v.earliestNorthDescentYMm)),latest=nativeNorth.rows[0].latestCentreYMm
  const needed=Math.max(later,earliest+pair.minimumRequiredStationSeparationMm)-latest
  return {a:pair.a,b:pair.b,minimumShiftMm:f(Math.max(0,needed)),scope:'Necessary north-of-retained-worker descent station window only'}
 })
 const wallShift=Math.ceil(Math.max(...shiftNeeds.map(v=>v.minimumShiftMm))),oldPassage=plant.finishedFaces[0]-north.finishedFaces[1],
 newNorth=north.finishedFaces[1]+wallShift,newSouth=north.finishedFaces[0]+wallShift
 const requiredDry=2*(s.walkingRadius+s.settingEach+s.reserve),gauge=w.utilityRemoval.package.slice(3).map(n=>n+2*s.settingEach),requiredGauge=Math.min(gauge[0],gauge[1])+2*(s.settingEach+s.reserve),both=requiredDry+requiredGauge
 const shiftedDivider={shiftNeeds,minimumIntegerNorthShift:wallShift,oldFinishedFaces:north.finishedFaces,newFinishedFaces:[newSouth,newNorth],oldPassageWidth:oldPassage,newPassageWidth:oldPassage-wallShift,
  maximumShiftWithoutRawSpineDoorOverlap:spine.holes[0][0]-north.finishedFaces[1],maximumShiftAfterOpposedAndReserve:spine.holes[0][0]-north.finishedFaces[1]-2*s.settingEach-s.reserve,
  rawSpineDoorOverlapMm:Math.max(0,newNorth-spine.holes[0][0]),
  remainingRawDoorZoneIfNewJambIndependent:plant.finishedFaces[0]-newNorth-2*(2*s.settingEach+s.reserve),requiredExistingDoorRawWidth:spine.holes[0][1]-spine.holes[0][0],
  actualNewArchAndDoorRelocation:null,localDividerOnlyAccepted:false}
 const electricalToEmitter=m.groundFurniture['service-emitter-utility-E'][0]-x1(u.electricalWorkingField),westAtFixtures=u.washerReservation[0]-room[0],westAtPV=u.washerReservation[0]-x1(u.PVinverter)
 const wcWest=walls.find(v=>v.id==='wc-west').finishedFaces[1],wcNorth=walls.find(v=>v.id==='wc-north').finishedFaces[0],wcEast=spine.finishedFaces[0]
 const wcStrip=[wcEast-requiredDry,m.envelope,requiredDry,wcNorth-m.envelope],wcPan=m.groundFurniture['guest-WC-pan'],wcEmitter=m.groundFurniture['service-emitter-guest-WC-E']
 const wcShort=[wcEast-requiredDry,1750,requiredDry,wcNorth-1750],
 nativeWC=m.serviceMaintenanceFields.find(v=>v.id==='ground-WC').platform
 const wholeHouseReservations={houseShell:12000,utilityClearRoom:room,areaM2:f(room[2]*room[3]/1e6),
  dryBodyWidth:requiredDry,fullGaugePassageWidth:requiredGauge,independentAdjacentDryAndGaugeWidth:both,
  existingTransferPassageWidth:oldPassage,existingIndependentAdjacentDeficit:both-oldPassage,newDividerPassageDeficit:both-(oldPassage-wallShift),
  installedElectricalFieldToEmitterWidth:electricalToEmitter,dryDeficitWithElectricalField:requiredDry-electricalToEmitter,adjacentGaugeDeficitWithElectricalField:both-electricalToEmitter,
  fixtureBandWestRaw:westAtFixtures,fixtureBandWestDryDeficit:requiredDry-westAtFixtures,fixtureBandWestAtActualPV:westAtPV,
  dryWestGuestWCCarve:{strip:wcStrip,minimumFloorAreaM2:f(wcStrip[2]*wcStrip[3]/1e6),stripPlus194PartitionWidth:requiredDry+194,
   remainingWCWidthAfterStripAndPartition:wcEast-wcWest-requiredDry-194,panOverlapArea:area(wcStrip,wcPan),emitterOverlapArea:area(wcStrip,wcEmitter),
   shortNorthVestibule:wcShort,shortVestibuleAreaM2:f(wcShort[2]*wcShort[3]/1e6),shortVestibuleEmitterOverlap:area(wcShort,wcEmitter),
   newPartitionFootprint:[wcShort[0]-194,wcShort[1],194,wcShort[3]],newPartitionToFanEquipmentOverlap:area([wcShort[0]-194,wcShort[1],194,wcShort[3]],nativeWC),
   utilityElectricalStationBlocksNewOpening:true,actualWCAndEmitterRelocationAndAccess:null,actualSeparateDryDoorAndClassifiedClosure:null,adopted:false},
  actualIndependentServiceTerritoryAndReceiving:null,wholeHouseLayoutAccepted:false}
 const fullGaugeRenewal={sourcePackage:w.utilityRemoval.package,handlingGauge:gauge,sourceSweeps:moves,retainedG110UtilitySweepMin:interior.bounds.sourceUtilitySweepMinimumMm,
  highAxis:interior.settings.highZ,firstRCUnderside:w.source.geometry.firstRCUnderside,installedGaugeHighestZ:interior.settings.highZ+gauge[2]/2,
  rawHighCeilingReserve:w.source.geometry.firstRCUnderside-interior.settings.highZ-gauge[2]/2,
  afterCeilingSettingAndReserve:w.source.geometry.firstRCUnderside-interior.settings.highZ-gauge[2]/2-s.settingEach-s.reserve,
  maximumGaugeAxisZWithSettingAndReserve:w.source.geometry.firstRCUnderside-gauge[2]/2-s.settingEach-s.reserve,
  actualSmallerFittedJointsAndDirections:null,actualStationaryTailAndMovingCapture:null,actualIndependentFirstRestAndDrainage:null,
  fullGaugeAtHighAxisAccepted:false}
 const retainedG110={resultBlob:priorBlob,exteriorMinimumMovingGauge:prior.access.gaugeRenewal.minimumMovingSiblingReserve,exteriorMinimumRestGauge:prior.access.gaugeRenewal.minimumRestSiblingReserve,
  exteriorMinimumStationaryTailGauge:prior.access.gaugeRenewal.minimumSameLegStationaryReserve,exteriorPlatformOverlap:prior.access.revisedAccess.platformOverlaps,
  actualNewExteriorRoute:null,priorPhysicalAcceptance:prior.physicalAcceptance,priorCompleteRouteProved:prior.completeRouteProved}
 const diagnostics=[]
 if(!openingAlternative.representedContinuousApproachClear)diagnostics.push('alternate-dry-approach-contact')
 if(movedFanTask.minimumNewWetBodyMargin<s.reserve||movedFanTask.minimumAllRetainedBodyMargin<s.reserve||movedFanTask.maximumFieldFixed.some(v=>v.margin<s.reserve)||movedFanTask.maximumFieldRoomReserve<0)diagnostics.push('moved-fan-task-envelope-contact')
 if(movedFanTask.exclusiveMaintenanceOnly&&(!s.exclusiveFanOperation||!s.electricalIsolated||!s.washerParked))diagnostics.push('fan-operation-with-live-electrical-or-occupied-task-field')
 if(!s.independentDryWallAndBarrier||!s.positiveIndependentCapture||!s.retainedColdEntry)diagnostics.push('independent-dry-and-retained-isolation-failure')
 if(shiftedDivider.rawSpineDoorOverlapMm>0)diagnostics.push('divider-alone-compromises-protected-opening')
 if(fullGaugeRenewal.afterCeilingSettingAndReserve<0)diagnostics.push('full-fitted-gauge-high-ceiling-failure')
 if(retainedG110.exteriorMinimumMovingGauge<0||retainedG110.exteriorMinimumRestGauge<0)diagnostics.push('retained-g110-exterior-renewal-failure')
 return {schema:'had-wet-house-access-zone/1',settings:s,sourceAccount:source.source,retainedG110,openingAlternative,movedFanTask,shiftedDivider,wholeHouseReservations,fullGaugeRenewal,
  retainedCargoChecks:interior.operations.cargoChecks,sourceInstalledBounds:interior.bounds,diagnostics,
  completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,adoptedHouse:false,operationalPermission:false}
}
