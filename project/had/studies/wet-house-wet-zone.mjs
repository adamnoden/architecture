// Alternative house-side territories; no source operation retired by assertion.
import assert from 'node:assert/strict'
import {finiteBends} from './incoming-water-geometry.mjs'
import {pathSeparation,segmentBodyDistance} from './service-interface-geometry.mjs'
import {tubeBoxGap,boxGap,compareUtilityRemoval} from './wet-terminal-assembly.mjs'
import {bindWetHouseSources} from './wet-house-sources.mjs'
const f=n=>+n.toFixed(6),min=rows=>Math.min(...rows.map(r=>r.reserveMm))
const mk=(id,vertices,radius,bend=75,step=3)=>{const p=finiteBends(vertices,bend,step);return {id,vertices,points:p.path,radius,sagitta:p.hausdorffError,bends:p.bends}}
const tube=(a,b)=>f(pathSeparation(a.points,b.points)-a.radius-a.sagitta-b.radius-(b.sagitta??0))
const box=(a,b)=>f(tubeBoxGap(a.points,b,a.radius+a.sagitta))
const plan=b=>[b[0],b[1],b[3],b[4]],zBox=(p,z0,z1)=>[p[0],p[1],z0,p[2],p[3],z1-z0]
const gap=(a,b)=>{let x=Math.max(a[0]-b[0]-b[2],b[0]-a[0]-a[2]),y=Math.max(a[1]-b[1]-b[3],b[1]-a[1]-a[3]);return x>0||y>0?Math.hypot(Math.max(0,x),Math.max(0,y)):Math.max(x,y)}
const overlap=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]))
const inside=(p,b)=>Math.min(p[0]-b[0],p[1]-b[1],b[0]+b[2]-p[0]-p[2],b[1]+b[3]-p[1]-p[3])
export const wetHouseWetZoneSettings={settingEach:10,targetReserve:15,bendR:75,stepDeg:3,highZ:3055,
 eastTurnYs:[1400,1530,1660,1790],passXs:[10540,10540,10400,10400],passZs:[2100,2405,2100,2405],endY:4050,
 dryPartitionWestX:10620,partitionThickness:194,dryOperatorRadius:325,dryActorY:4600,
 actual:{electricalRelocation:null,retirementOfFormerVesselsAndControls:null,actualIndependentElectricalFeed:null,actualElectricalCabinetAndTool:null,
  actualWallFireAndWeatherClosure:null,actualDryThresholdAndAccess:null,actualFittedOpenings:null,actualFloorAndWallSupport:null,
  actualWetTailCaptureAndRenewal:null,actualNativeTrunkTakeoff:null,actualManifoldAndFittings:null,
  actualPressureAndReceiving:null,actualElectricalSeparationAndCommissioning:null}}
export function compareWetHouseWetZone(bound=bindWetHouseSources(),s=wetHouseWetZoneSettings){
 const {source,prior}=bound,{wet,underSill,occupied,material,selectedHouse,wide}=source
 assert.equal(prior.schema,'had-wet-south/1');assert.equal(prior.physicalAcceptance,false)
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetHouseWetZoneSettings.actual).sort())
 assert(Object.values(s.actual).every(v=>v===null),'Actual evidence cannot be invented')
 const g=wet.source.geometry,h=occupied.utility,ceil=g.firstRCUnderside,arch=selectedHouse.model.internalArchControls
 const e=prior.entry.staggered
 assert.deepEqual(e.routePorts.map(p=>[p.id,p.xMm,p.zMm]),[['dhw-hot',9950,2500],['dhw-return',9820,2290],['heating-flow',9690,2500],['heating-return',9560,2290]])
 const routes=e.routePorts.map((p,i)=>{
  const early=e.earlyRise.routes[i],x=p.xMm,y=early.vertices[1][1],z=p.zMm,u=s.eastTurnYs[i],px=s.passXs[i],pz=s.passZs[i]
  return mk(p.id,[[x,e.transitionY,z],[x,y,z],[x,y,s.highZ],[x,u,s.highZ],[px,u,s.highZ],[px,u,pz],[px,s.endY,pz]],early.radius,s.bendR,s.stepDeg)
 })
 const cold=underSill.branches.map(c=>mk(c.id,c.coordinates,material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+s.settingEach,s.bendR,1))
 const retained=[...cold,...wet.source.retained.paths.map(c=>({id:c.id,points:c.pointsMm,radius:c.radiusWithSupportsMm,sagitta:0}))]
 const existingElectricalField={id:'actual-electrical-working',boxMm:zBox(h.electricalWorkingField,0,2800)}
 const retainedBoxes=[...wet.source.retained.boxes,{id:'actual-PV-inverter',boxMm:zBox(h.PVinverter,...h.PVinverterLocalZ)},
  {id:'actual-PV-working',boxMm:zBox(h.PVworkingField,0,2800)}]
 const retainedMargins=routes.flatMap(r=>retained.map(o=>({id:r.id,other:o.id,reserveMm:tube(r,o)})))
 const boxes=routes.flatMap(r=>retainedBoxes.map(o=>({id:r.id,other:o.id,reserveMm:box(r,o.boxMm)})))
 const withOldElectrical=routes.map(r=>({id:r.id,reserveMm:box(r,existingElectricalField.boxMm)}))
 const pairs=routes.flatMap((r,i)=>routes.slice(i+1).map(q=>({id:r.id,other:q.id,reserveMm:tube(r,q)})))
 const fan=wet.source.retained.fan,body=fan.selectedRoute.maintenance.body,fanZ=[700,fan.workerEquipmentRequirement.maximumHeadTopLocal]
 const fanWorker=routes.map(r=>({id:r.id,reserveMm:f(Math.min(...r.points.slice(1).map((p,i)=>segmentBodyDistance(r.points[i],p,body,fanZ,300)))-r.radius-r.sagitta-s.settingEach)}))
 const cargo=prior.inside.operations.cargoChecks
 assert.deepEqual(cargo.map(o=>o.id),['cylinder','buffer'])
 const cargoChecks=cargo.map(o=>({id:o.id,sourceProfile:o.nativeProfile,rows:routes.map(r=>({id:r.id,reserveMm:Math.min(...o.conservativeSweptPrisms.map(p=>box(r,p)))}))}))
 const utilityRemoval=compareUtilityRemoval(wide,routes.map(r=>({id:r.id,points:r.points,radius:r.radius+r.sagitta})))
 const walls=g.groundWalls.filter(o=>['utility-north','plant-intermediate-arch'].includes(o.id))
 const partitionRows=walls.map((o,i)=>{
  const [lo,hi]=o.holes[0],[ys,yn]=o.finishedFaces
  const xHi=i===1?Math.min(hi,s.dryPartitionWestX):hi
  return {id:o.id,sourceRawX:[lo,hi],conditionalWetRawX:[lo,xHi],finishedY:[ys,yn],crossings:routes.map((r,j)=>{
   const x=s.passXs[j],z=s.passZs[j],rad=r.radius+r.sagitta,raw=Math.min(x-lo,hi-x,arch.spring-z)-rad-arch.actualRadialFinish
   const conditionalNewJamb=i===1?xHi-x-rad-s.settingEach:Infinity
   return {id:r.id,centre:[x,ys,z,x,yn,z],finiteStraightBeginsY:s.eastTurnYs[j]+s.bendR,finiteStraightEndsY:s.endY,
    throughStraight:s.eastTurnYs[j]+s.bendR<ys&&s.endY>yn,existingFinishedReserveMm:f(raw),
    conditionalNewJambReserveMm:i===1?f(conditionalNewJamb):null,minimumReserveMm:f(Math.min(raw,conditionalNewJamb))}
  }),actualDoorFrameAndSupport:null}
 })
 const south=walls.find(o=>o.id==='plant-intermediate-arch').finishedFaces[1]
 const north=g.groundWalls.find(o=>o.id==='plant-north').finishedFaces[0]
 const east=g.wallX[0],west=g.groundWalls.find(o=>o.id==='service-spine').finishedFaces[1],partitionEast=s.dryPartitionWestX+s.partitionThickness
 const wetRoom=[west,south,s.dryPartitionWestX-west,north-south],dryRoom=[partitionEast,south,east-partitionEast,north-south]
 const partition=[s.dryPartitionWestX,south,0,s.partitionThickness,north-south,ceil]
 const closureWidth=walls[1].holes[0][1]-s.dryPartitionWestX
 // Geometric forbidden volume within the existing opening, not a new
 // rectangular masonry element or credited arch bearing.
 const existingArchClosure=[s.dryPartitionWestX,south,0,closureWidth,s.partitionThickness,ceil]
 const newTerritoryMargins=routes.flatMap(r=>[{id:r.id,other:'dry-divider',reserveMm:box(r,partition)},{id:r.id,other:'reserved-east-arch-closure',reserveMm:box(r,existingArchClosure)}])
 const centreX=dryRoom[0]+dryRoom[2]/2,sourceElectrical=h.electricalStation
 const directionDepth=sourceElectrical[2],stationWidth=sourceElectrical[3],workingDepth=h.electricalWorkingField[2]
 assert.equal(h.electricalWorkingField[3],stationWidth)
 const newElectrical=[centreX-stationWidth/2,north-directionDepth,stationWidth,directionDepth]
 const electricalWork=[newElectrical[0],newElectrical[1]-workingDepth,stationWidth,workingDepth]
 const rawDoor=wet.source.geometry.opening.rawY,clearDoor=wet.source.fittedFrame.effectiveClearYMm
 const actorR=s.dryOperatorRadius,actor=[centreX,s.dryActorY],entryBody=[actor[0]-actorR,actor[1]-actorR,2*actorR,2*actorR]
 const path=[[east+actorR,s.dryActorY],actor,[centreX,newElectrical[1]-actorR-s.targetReserve-s.settingEach]]
 const actorSweeps=path.slice(1).map((q,i)=>[Math.min(q[0],path[i][0])-actorR,Math.min(q[1],path[i][1])-actorR,Math.abs(q[0]-path[i][0])+2*actorR,Math.abs(q[1]-path[i][1])+2*actorR])
 const plant=occupied.plant
 const oldFixed=[{id:'old-cylinder',p:plant.cylinder.station},{id:'old-buffer',p:plant.primaryBuffer.station},{id:'old-plant-controls',p:plant.controlsHydraulics}]
 const oldFixedChecks=oldFixed.map(o=>({id:o.id,roomOverlapMm2:f(overlap(o.p,dryRoom)),partitionOverlapMm2:f(overlap(o.p,plan(partition))),stationOverlapMm2:f(overlap(o.p,newElectrical))}))
 const priorCargoConflict=cargo.flatMap(o=>o.conservativeSweptPrisms.map((p,i)=>({id:o.id,segment:i,
   compartmentOverlapMm2:f(overlap(plan(p),dryRoom)),partitionOverlapMm2:f(overlap(plan(p),plan(partition)))})))
 const plantEmitter=selectedHouse.model.groundFurniture['service-emitter-plant-N']
 const dryObstacles=[{id:'retained-emitter',p:plantEmitter},{id:'proposed-cabinet',p:newElectrical}]
 const bodyMargins=dryObstacles.map(o=>({id:o.id,reserveMm:f(Math.min(...actorSweeps.map(p=>gap(p,o.p)))-s.settingEach)}))
 const cabinetMoveSize=stationWidth+2*s.settingEach
 const rest=[centreX-cabinetMoveSize/2,newElectrical[1]-cabinetMoveSize-30,cabinetMoveSize,cabinetMoveSize]
 const protectedTrunk=g.retainedTrunk
 const trunkPacketX=[protectedTrunk.selected3DProfile[1][0]-protectedTrunk.ordinaryBand[0]/2,protectedTrunk.selected3DProfile[1][0]+protectedTrunk.ordinaryBand[0]/2]
 const dryReceiver={sourceElectrical,sourceWorking:h.electricalWorkingField,sourcePVRetained:h.PVinverter,sourcePVWorkingRetained:h.PVworkingField,
  newElectrical,workingField:electricalWork,scope:'Only after independently verified cargo/controls retirement and circuit cutover; dry partition reserved, not a selected fire/weather wall.',
  stationLateralReserveMm:f(Math.min(newElectrical[0]-dryRoom[0],dryRoom[0]+dryRoom[2]-newElectrical[0]-newElectrical[2])-2*s.settingEach),
  workSideReserveMm:f(Math.min(electricalWork[0]-dryRoom[0],dryRoom[0]+dryRoom[2]-electricalWork[0]-electricalWork[2])-2*s.settingEach),
  workingFieldSouthReserveMm:f(electricalWork[1]-dryRoom[1]-2*s.settingEach),oldFixedChecks,priorCargoConflict,
  sourceExistingDoor:{rawY:rawDoor,conditionalClearY:clearDoor,actualFrameAcceptance:null},
  actor:{path,bodySweeps:actorSweeps,entryBody,bodyMargins,doorReserveMm:f(Math.min(s.dryActorY-clearDoor[0],clearDoor[1]-s.dryActorY)-actorR-s.settingEach),
   sideReserveMm:f(dryRoom[2]/2-actorR-s.settingEach),actualExteriorDryApproachAndThreshold:null},
  renewal:{squareMovingComparisonMm:cabinetMoveSize,firstRestPlan:rest,installedStationToFirstRestMm:f(newElectrical[1]-rest[1]-rest[3]),
   cabinetToRoomSideReserveMm:f((dryRoom[2]-cabinetMoveSize)/2-s.settingEach),doorReserveMm:f((clearDoor[1]-clearDoor[0]-cabinetMoveSize)/2-s.settingEach),
   restToInsideRoomMm:f(inside(rest,dryRoom)-s.settingEach),independentActorBesideMovingReserveMm:f(dryRoom[2]-cabinetMoveSize-2*actorR-2*s.settingEach-s.targetReserve),
   actualCapturedDriveAndStop:null,actualCabinetLoadAndRelease:null,actualOperatorRouteDuringMovement:null,qualified:false},
  actualRetirementProved:false,actualDryRoomApproved:false,actualElectricalInstallationProved:false}
 const deck=wet.source.fittedDoor.requiredClearExternalWorkDeckPlanMm,hp=wet.source.protectedPlan.heatPump,stage=wet.source.protectedPlan.utilityStage
 const exteriorAccess={requiredExistingDeck:deck,protectedHeatPump:hp,deckHeatPumpOverlapMm2:overlap(deck,hp),
  stageWestToRawHouseMm:stage[0]-12000,stageWestToTrialWeatherFaceMm:stage[0]-g.trialWeatherFaceX,
  stageEastToHeatPumpMm:hp[0]-stage[0]-stage[2],requiredActorWidthMm:2*(actorR+s.settingEach+s.targetReserve),
  retainedInternalDoorAlternative:{clearWidth:g.plantReferenceDoor.effectiveOpenClearWidth,cartRows:cargo.map(o=>({id:o.id,completeDiameterMm:2*o.nativeProfile.completeRadiusMm,reserveMm:f(g.plantReferenceDoor.effectiveOpenClearWidth-2*o.nativeProfile.completeRadiusMm)}))},actualIndependentDryApproach:null,actualDeckAndGrade:null,qualified:false}
 const humanHead=2300
 const apertureHuman=partitionRows.map((p,i)=>{
  const [lo,hi]=p.conditionalWetRawX,obstructions=routes.flatMap((r,j)=>{
   const z=s.passZs[j],radius=r.radius+r.sagitta
   return z-radius-s.settingEach<humanHead+s.targetReserve?[[s.passXs[j]-radius-s.settingEach,s.passXs[j]+radius+s.settingEach]]:[]
  }).sort((a,b)=>a[0]-b[0])
  let at=lo+arch.actualRadialFinish,gaps=[]
  for(const iv of obstructions){if(iv[0]>at)gaps.push(iv[0]-at);at=Math.max(at,iv[1])}
  gaps.push(hi-(i===0?arch.actualRadialFinish:s.settingEach)-at)
  return {id:p.id,largestSingleClearPlanIntervalMm:f(Math.max(...gaps)),requiredActorWidthMm:2*(actorR+s.settingEach+s.targetReserve),actualFittedHumanPassage:null}
 })
 // Different levels are not an independent wet/dry boundary. Compare exact
 // finite projected service capsules over retained PV field and device.
 const pvLeak=routes.flatMap(r=>[['inverter',h.PVinverter],['working-field',h.PVworkingField]].map(([id,p])=>({
  id:r.id,retained:id,reserveMm:f(tubeBoxGap(r.points.map(([x,y])=>[x,y,0]),zBox(p,-1,1),r.radius+r.sagitta)),
  actualIndependentCatchmentAndVisibleReceiver:null})))
 const higher=[2380,2500,2380,2500]
 const higherRoutes=routes.map((r,i)=>mk(r.id,r.vertices.map((p,j)=>j>=5?[p[0],p[1],higher[i]]:p),r.radius,s.bendR,s.stepDeg))
 const higherMargins=higherRoutes.flatMap(r=>[
  ...retained.map(o=>({id:r.id,other:o.id,reserveMm:tube(r,o)})),
  ...retainedBoxes.map(o=>({id:r.id,other:o.id,reserveMm:box(r,o.boxMm)}))])
 const higherPairs=higherRoutes.flatMap((a,i)=>higherRoutes.slice(i+1).map(b=>({id:a.id,other:b.id,reserveMm:tube(a,b)})))
 // Straight pieces in each occupied room. Do not claim removal through either
 // structural wall or a demountable crossing without an actual receiver.
 const renewal=[]
 for(const [i,r] of routes.entries()){
  const y0=s.eastTurnYs[i]+s.bendR,x=s.passXs[i],z=s.passZs[i],q=210,R=117
  const spans=[[y0,walls[0].finishedFaces[0]],[walls[0].finishedFaces[1],walls[1].finishedFaces[0]],[walls[1].finishedFaces[1],s.endY]]
  for(const [j,[a,b]] of spans.entries()){
   const length=b-a,count=Math.max(1,Math.ceil((length-q)/(1200+q))),part=(length-(count+1)*q)/count
   const row={id:r.id+'/region-'+j,straightMm:length,freeConnectorGapMm:q,partLengthMm:part>0?f(part):null,parts:[],actualCrossingSleevesAndSeams:null}
   if(part>0)for(let k=0;k<count;k++){
    const from=a+q+k*(part+q),to=from+part,move=i%2?250:-250
    const initial=[x-R,from-R,z-R,2*R,to-from+2*R,2*R]
    const sweep=[initial[0],initial[1],initial[2]+Math.min(0,move),initial[3],initial[4],initial[5]+Math.abs(move)]
    const rest=[initial[0],initial[1],initial[2]+move,...initial.slice(3)]
    const others=routes.filter(o=>o!==r),margins=others.map(o=>({id:o.id,reserveMm:f(tubeBoxGap(o.points,sweep,o.radius+o.sagitta))}))
    const retainedM=[...retained.map(o=>({id:o.id,reserveMm:f(tubeBoxGap(o.points,sweep,o.radius+o.sagitta))})),...retainedBoxes.map(o=>({id:o.id,reserveMm:f(boxGap(sweep,o.boxMm))}))]
    row.parts.push({initial,sweep,rest,moveMm:move,minimumSiblingReserveMm:min(margins),minimumRetainedReserveMm:min(retainedM),
     sameLegTailReserveMm:f(q-R-r.radius-r.sagitta),ceilingReserveMm:f(ceil-sweep[2]-sweep[5]),
     actualStationaryAndMovingCapture:null,actualSupportAndFirstRest:null,qualified:false})
   }
   renewal.push(row)
  }
 }
 const bounds={retainedMm:min(retainedMargins),retainedBoxesMm:min(boxes),pairMm:min(pairs),fanWorkerMm:min(fanWorker),
  cargoMm:Math.min(...cargoChecks.flatMap(c=>c.rows.map(q=>q.reserveMm))),partitionMm:Math.min(...partitionRows.flatMap(p=>p.crossings.map(q=>q.minimumReserveMm))),
  newTerritoryMm:min(newTerritoryMargins),ceilingMm:Math.min(...routes.map(r=>f(ceil-Math.max(...r.points.map(p=>p[2]))-r.radius-r.sagitta))),
  source620Mm:Math.min(...utilityRemoval.stages.map(s=>s.minimumNewEnvelopeMargin))}
 return {schema:'had-wet-house-wet-zone/1',units:'mm',settings:s,routes,entryPorts:e.routePorts,
  rooms:{wetRoom,dryRoom,partition,reservedReversibleEastArchReturn:existingArchClosure,sourceWetArchWidth:walls[1].holes[0][1]-walls[1].holes[0][0],conditionalScreenedWetThroatWidth:s.dryPartitionWestX-walls[1].holes[0][0],
   noNativeRingCutOrSupportCredit:true,actualPartitionMaterialAndFireClosure:null},
  retainedMargins,boxes,pairs,withOldElectrical,fanWorker,cargoChecks,partitionRows,newTerritoryMargins,utilityRemoval,bounds,
  minimumOldElectricalWorkingConflictMm:min(withOldElectrical),dryReceiver,exteriorAccess,apertureHuman,
  retainedPVContainment:{projectedLeakChecks:pvLeak,minimumProjectedReserveMm:min(pvLeak),independentWetDryContainmentProved:false,actualBarrierAndIndependentReceiving:null},
  higherHeadSensitivity:{passZs:higher,routes:higherRoutes,minimumRetainedMm:min(higherMargins),minimumPairMm:min(higherPairs),
   actualUtilityFittedHeader:null,conservativeBelowSpringMargins:higherRoutes.map((r,i)=>({id:r.id,reserveMm:f(arch.spring-higher[i]-r.radius-r.sagitta-arch.actualRadialFinish)})),adopted:false},
  renewal:{regions:renewal,actualSeparateSleevesAndRetainedTails:null,actualManifoldJointAndFittedRoute:null,qualified:false},
  trunk:{sourceProfile:protectedTrunk.selected3DProfile,sourcePacketX:trunkPacketX,partitionToNativePacketReserveMm:s.dryPartitionWestX-trunkPacketX[1],
   proposedTrialEndpoints:routes.map(r=>({id:r.id,point:r.vertices.at(-1)})),actualNativePortsAndConnection:null,actualColdContinuityProofAtCutover:null},
  requiredSequence:['Preserve PV and both actual cold indoor cuts. Retain current electrical task until independent circuits and dry receiver are separately qualified.',
   'Remove incumbent cylinder, buffer and obsolete controls through existing native cargo route before introducing any dry partition or reversible return screen.',
   'Verify isolated dry territory without cutting native arch ring; no reuse of blocked deck as qualified dry access.',
   'Commission dry equipment only after independent electrical feeds, fire/weather, operator route and fitting/renewal supports verified; then verify each wet line, its captured isolation/blank/receiving and independent barrier above PV.',
   'No future wet cargo through dry cabinet room; source access and connected takeoff must be separately demonstrated.'],
  allRepresentedInstalledMarginsMeet15AfterElectricalRelocation:Object.values(bounds).every(v=>v>=s.targetReserve),
  actual:s.actual,completeRouteProved:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
}
