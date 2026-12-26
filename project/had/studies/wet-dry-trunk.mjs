// G112 whole former Plant independent wet territory; no shared design mutation.
import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {compareWetHouseWetZone,wetHouseWetZoneSettings as W} from './wet-house-wet-zone.mjs'
import {compareWetHouseRenewalTerritory} from './wet-house-renewal-territory.mjs'
import {compareUtilityRemoval,tubeBoxGap,boxGap} from './wet-terminal-assembly.mjs'
import {finiteBends} from './incoming-water-geometry.mjs'
import {pathSeparation,segmentBodyDistance} from './service-interface-geometry.mjs'
const f=x=>+x.toFixed(6),min=a=>Math.min(...a),planBox=(p,z=0,h=3170)=>[p[0],p[1],z,p[2],p[3],h]
const capsule=(id,vertices,radius,bend=75,step=3)=>{const b=finiteBends(vertices,bend,step);return{id,vertices,points:b.path,radius,sagitta:b.hausdorffError,bends:b.bends}}
const rad=r=>r.radius+r.sagitta
const tube=(a,b)=>f(pathSeparation(a.points,b.points)-rad(a)-rad(b))
const box=(a,b)=>f(tubeBoxGap(a.points,b,rad(a)))
const area=(a,b)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]))
export const wetDryTrunkSettings={
 reserve:15,setting:10,bend:75,step:3,turnYs:[2800,2800,2980,2980],plantXs:[10740,10740,10620,10620],plantZs:[2410,2540,2410,2540],southAisleShiftMm:6,riseYs:[3140,3120,3140,3120],riseEndYs:[3290,3270,3290,3270],
 actual:{retirementAndServiceTransfer:null,branchAndCabinetEquipment:null,pairedPressureIsolations:null,nativeActualTrunkPorts:null,actualFittingsAndTools:null,anchorageAndLoadCapacity:null,stationaryTailCapture:null,drivenMovingCaptureAndPositiveRest:null,actualIndependentDraindownAndOverflow:null,actualRainwaterAndGrade:null,actualDryApproach:null,actualWallFrameAndFireDetail:null}}
export function packetBoxes(trunk,jacket){
 const [width,height]=trunk.ordinaryBand,wx=width/2+jacket,hz=height/2+jacket,p=trunk.selected3DProfile,rows=[]
 // Vertical transitions use the larger transverse dimension on both plan axes;
 // actual fittings and supports are not known.
 for(let i=1;i<p.length;i++){
  const a=p[i-1],b=p[i],d=b.map((v,j)=>Math.abs(v-a[j])),k=d.findIndex(n=>n>0);if(k<0)continue
  assert.equal(d.filter(n=>n>0).length,1,'Native packet profile no longer orthogonal')
  const e=k===0?[0,wx,hz]:k===1?[wx,0,hz]:[wx,wx,0]
  rows.push({id:'native-packet/'+i,segment:i,start:a,end:b,box:a.map((v,j)=>Math.min(v,b[j])-e[j]).concat(d.map((v,j)=>v+2*e[j])),actualCoverAndSupport:null})
 }
 return rows
}
function mappedRow(row,rack,crossOffset){
 const axisX=rack[0]+rack[2]/2,crossY=rack[1]+335+crossOffset
 const map=([x,y,z,w,d,h])=>[axisX+y,crossY+x,z,d,w,h].map(f)
 return{...row,axis:[axisX,crossY+row.x,row.z].map(f),initial:map(row.initial),sweep:map(row.sweep),rest:map(row.rest)}
}
export function compareWetDryTrunk(input=bindWetHouseSources(),settings=wetDryTrunkSettings){
 const {source:s,prior}=input,{wet,underSill,material}=s,g=wet.source.geometry
 assert.equal(settings.reserve,15);assert.equal(settings.setting,10);assert.deepEqual(Object.keys(settings.actual).sort(),Object.keys(wetDryTrunkSettings.actual).sort())
 assert(Object.values(settings.actual).every(v=>v===null),'Actual evidence not available')
 assert.deepEqual(prior.exactFixedBay.access.bay,[12153,-4715,2429,2880]);assert.equal(prior.access.gaugeRenewal.minimumMovingSiblingReserve,-77.053541)
 const old=compareWetHouseWetZone(input),renewal=compareWetHouseRenewalTerritory(input),rack=renewal.entirePlantWetOnlyTrial.radiatorRelocation.east.firstRepresentedEmptyPlan
 assert.deepEqual(rack,[9960,3899.9,1130,1758]);assert.equal(renewal.independentDryAisleWidthMm,700)
 const trunk=g.retainedTrunk,section=material.pipeInsulation,packets=packetBoxes(trunk,section.jacketThicknessEachSide)
 const oldPacketRows=old.routes.flatMap(r=>packets.map(p=>({id:r.id,other:p.id,reserveMm:box(r,p.box)})))
 const lowered=compareWetHouseWetZone(input,{...W,passZs:[2100,2300,2100,2300]})
 const loweredPacketRows=lowered.routes.flatMap(r=>packets.map(p=>({id:r.id,other:p.id,reserveMm:box(r,p.box)})))
 const routes=old.routes.map((r,i)=>{
  const [x,y,z]=r.vertices.at(-1),u=settings.turnYs[i],px=settings.plantXs[i],pz=settings.plantZs[i],a=settings.riseYs[i],b=settings.riseEndYs[i]
  return capsule(r.id,[...r.vertices.slice(0,-1),[x,u,z],[px,u,z],[px,a,z],[px,b,pz],[px,y,pz]],r.radius,settings.bend,settings.step)
 })
 const cold=underSill.branches.map(c=>capsule('retained-cold/'+c.id,c.coordinates,material.pipeInsulation.pipeBodiesAndInsulatedOD.cold22/2+settings.setting,settings.bend,1))
 const retained=[...cold,...wet.source.retained.paths.map(p=>({id:p.id,points:p.pointsMm,radius:p.radiusWithSupportsMm,sagitta:0}))]
 const pathRows=routes.flatMap(r=>retained.map(p=>({id:r.id,other:p.id,reserveMm:tube(r,p)})))
 const packetRows=routes.flatMap(r=>packets.map(p=>({id:r.id,other:p.id,reserveMm:box(r,p.box)})))
 const pairRows=routes.flatMap((r,i)=>routes.slice(i+1).map(q=>({id:r.id,other:q.id,reserveMm:tube(r,q)})))
 const boxRows=routes.flatMap(r=>wet.source.retained.boxes.map(p=>({id:r.id,other:p.id,reserveMm:box(r,p.boxMm)})))
 const pv=s.occupied.utility,stillLiveElectrical=[['electrical',pv.electricalWorkingField],['PV',pv.PVworkingField]].flatMap(([id,p])=>routes.map(r=>({id:r.id,other:id,projectedLeakReserveMm:box({...r,points:r.points.map(([x,y])=>[x,y,0])},planBox(p,-1,2))})))
 const fan=wet.source.retained.fan,worker=fan.selectedRoute.maintenance.body,head=fan.workerEquipmentRequirement.maximumHeadTopLocal
 const fanRows=routes.map(r=>({id:r.id,reserveMm:f(min(r.points.slice(1).map((p,i)=>segmentBodyDistance(r.points[i],p,worker,[700,head],300)))-rad(r)-settings.setting)}))
 const cargo=prior.inside.operations.cargoChecks.flatMap(c=>routes.map(r=>({id:r.id,other:c.id,reserveMm:f(min(c.conservativeSweptPrisms.map(b=>box(r,b))))})))
 const utility620=compareUtilityRemoval(s.wide,routes.map(r=>({id:r.id,points:r.points,radius:rad(r)})))
 const arch=s.selectedHouse.model.internalArchControls
 const archRows=g.groundWalls.filter(w=>['utility-north','plant-intermediate-arch'].includes(w.id)).map((wall,j)=>{
  const [lo,hi]=wall.holes[0],[ys,yn]=wall.finishedFaces,centre=(lo+hi)/2,half=(hi-lo)/2,R=(half**2+arch.rise**2)/(2*arch.rise)
  return{id:wall.id,finishedY:[ys,yn],rawX:[lo,hi],centre,rows:routes.map((r,i)=>{
   const x=j===0?W.passXs[i]:settings.plantXs[i],z=j===0?W.passZs[i]:settings.plantZs[i]
   const rawZ=arch.spring+Math.sqrt(R*R-(x-centre)**2)-(R-arch.rise),circleZ=arch.spring-(R-arch.rise)
   const jambReserve=Math.min(x-lo,hi-x)-rad(r)-arch.actualRadialFinish
   const radialReserve=R-Math.hypot(x-centre,z-circleZ)-rad(r)-arch.actualRadialFinish
   const reserve=f(z+rad(r)>arch.spring?Math.min(jambReserve,radialReserve):jambReserve)
   const segment=r.vertices.slice(1).findIndex((p,k)=>{const a=r.vertices[k];return a[0]===x&&p[0]===x&&a[2]===z&&p[2]===z&&a[1]+settings.bend<=ys&&p[1]-(j===1?0:settings.bend)>=yn})
   return{id:r.id,x,z,rawIntradosMm:f(rawZ),minimumReserveMm:reserve,straightAcrossFiniteThickness:segment>=0,actualFireWeatherSupport:null}
  })}
 })
 const staticMinima={nativePacket:min(packetRows.map(v=>v.reserveMm)),retainedPaths:min(pathRows.map(v=>v.reserveMm)),retainedBoxes:min(boxRows.map(v=>v.reserveMm)),pair:min(pairRows.map(v=>v.reserveMm)),fanWorker:min(fanRows.map(v=>v.reserveMm)),oldCargo:min(cargo.map(v=>v.reserveMm)),full620:min(utility620.stages.map(v=>v.minimumNewEnvelopeMargin)),arch:min(archRows.flatMap(v=>v.rows.map(q=>q.minimumReserveMm))),rc:f(min(routes.map(r=>g.firstRCUnderside-Math.max(...r.points.map(p=>p[2]))-rad(r))))}
 const room=renewal.rooms.plant,em=renewal.entirePlantWetOnlyTrial.radiatorRelocation
 const fullRiser=planBox(s.occupied.plant.riserGross,0,g.firstRCUnderside)
 const compareRack=(crossOffset,shift=0)=>{
  const placed=[rack[0],rack[1]+shift,rack[2],rack[3]].map(f)
  assert(placed[1]>=room[1]&&placed[1]+placed[3]<=room[1]+room[3],'Rack must remain within whole Plant')
  const rows=renewal.rows.map(r=>mappedRow(r,placed,crossOffset))
  const aisle=[placed[0],placed[1]+(crossOffset?0:1058),placed[2],700].map(f),aisleBody=planBox(aisle,0,2300+settings.reserve)
  const checks=rows.flatMap(r=>[
   ...packets.map(p=>({id:r.id,other:p.id,reserveMm:f(boxGap(r.sweep,p.box))})),
   ...retained.map(p=>({id:r.id,other:p.id,reserveMm:f(tubeBoxGap(p.points,r.sweep,rad(p)))})),
   ...routes.map(p=>({id:r.id,other:'arrival/'+p.id,reserveMm:f(tubeBoxGap(p.points,r.sweep,rad(p)))})),
   {id:r.id,other:'riser',reserveMm:f(boxGap(r.sweep,fullRiser))},
   {id:r.id,other:'rotated-emitter-pull',reserveMm:f(boxGap(r.sweep,planBox(em.rotatedTrialPull,0,750)))},
   {id:r.id,other:'independent-aisle',reserveMm:f(boxGap(r.sweep,aisleBody))}
  ])
  const aisleChecks=[...retained,...routes].map(p=>({id:p.id,reserveMm:box(p,aisleBody),leakPathPlanReserveMm:box({...p,points:p.points.map(([x,y])=>[x,y,0])},planBox(aisle,-1,2)),actualCatchment:null}))
  const supportZones=rows.map(r=>({id:r.id,axis:r.axis,westProjectedTailSpanMm:[placed[0]+15,r.sweep[0]],eastProjectedTailSpanMm:[r.sweep[0]+r.sweep[3],placed[0]+placed[2]-15],actualAnchorLoadAndDeflection:null,actualToolAndRetainedTailClearance:null}))
  return{rack:placed,rows,aisle,checks,supportZones,minimumSweepReserveMm:min(checks.map(v=>v.reserveMm)),minimumNativePacketSweepMm:min(checks.filter(v=>v.other.startsWith('native-packet/')).map(v=>v.reserveMm)),minimumAisleBodyReserveMm:min(aisleChecks.map(v=>v.reserveMm)),aisleChecks,actualIndependentSupportAndRest:null}
 }
 const originalRack=compareRack(0),southAisleAtG111=compareRack(700),southAisle=compareRack(700,settings.southAisleShiftMm)
 const endpointRows=routes.map(r=>{
  const target=southAisle.rows.find(a=>a.id===r.id),end=r.vertices.at(-1),tailX=rack[0]+rack[2]-15
  return{id:r.id,arrival:end,trialRackAxis:target.axis,eastStationaryEnd:[tailX,target.axis[1],target.axis[2]],straightEndpointDistanceMm:f(Math.hypot(end[0]-tailX,end[1]-target.axis[1],end[2]-target.axis[2])),actualUnionAndTee:null}
 })
 const fitMax=room[1]+room[3]-rack[3],loweredUpperShoulder=trunk.selected3DProfile[2][1]
 const requiredRackSouthMinimumAtNarrowTransition=loweredUpperShoulder+section.internalBandClear[1]/2+section.jacketThicknessEachSide
 const requiredRackSouthConservative=loweredUpperShoulder+section.internalBandClear[0]/2+section.jacketThicknessEachSide
 const emitter=s.material.heat.emitterSchedule.find(e=>e.id==='plant-N'),oldEmitter=[...emitter.pressurePairBranchPlan.map(q=>[...q,emitter.upperBranchAxisLocal]),[...emitter.pressurePairBranchPlan.at(-1),0]]
 const z=emitter.upperBranchAxisLocal,emTrial=[[...emitter.pressurePairBranchPlan[0],z],[10080,5000,z],[10080,4175,z],[9497,4175,z],[9497,4175,100]]
 // Native conservative comparison radius84; larger independent stress uses
 // existing trunk 138-centre / 84 OD plus setting. Neither is a fitted product.
 const pairStress=(section.sectionCentres[1].xy[0]-section.sectionCentres[0].xy[0])/2+section.sectionCentres[0].diameter/2+settings.setting
 const emitterRows=[84,pairStress].map(r=>{
  const branch=capsule('west-emitter-pressure-pair-trial',emTrial,r,settings.bend,settings.step)
  return{comparisonRadiusMm:r,branch,againstRackSweeps:southAisle.rows.map(q=>({id:q.id,reserveMm:box(branch,q.sweep)})),againstNewDuties:routes.map(p=>({id:p.id,reserveMm:tube(branch,p)})),againstRetainedCold:cold.map(p=>({id:p.id,reserveMm:tube(branch,p)})),againstAisle:box(branch,planBox(southAisle.aisle,0,2315)),westWallDropReserveMm:f(emTrial.at(-1)[0]-room[0]-rad(branch)),
   intersectsRetainedTrunkAtSourceTakeoff:true,actualPressurePortsAndSupport:null,actualHeatDutyAndValveRenewal:null}
 })
 const protectedPlan=wet.source.protectedPlan,deck=wet.source.fittedDoor.requiredClearExternalWorkDeckPlanMm,weatherX=g.trialWeatherFaceX
 const stageSouthGap=protectedPlan.utilityStage[0]-weatherX,receiverNorthGap=protectedPlan.eastReceiver[0]-weatherX,
  eastDoorGap=protectedPlan.heatPump[0]-weatherX,door=wet.source.fittedFrame.effectiveClearYMm
 const plantArch=archRows.find(v=>v.id==='plant-intermediate-arch'),branchCold=cold.find(v=>v.id==='retained-cold/plant')
 // The retained source cold crosses the lobby East-West and returns north through
 // the Plant arch at X10245/Z2260. A dry 700 corridor cannot change side under it.
 const coldCross=underSill.branches.find(b=>b.id==='plant').coordinates.find(p=>p[0]===10245&&p[1]===3370)
 assert.deepEqual(coldCross,[10245,3370,2260])
 const actorHalf=350,availableWest=coldCross[0]-rad(branchCold)-plantArch.rawX[0]-arch.actualRadialFinish,
  availableEast=plantArch.rawX[1]-arch.actualRadialFinish-coldCross[0]-rad(branchCold)
 const approachX=coldCross[0]-rad(branchCold)-actorHalf,approachAfterColdY=underSill.branches.find(b=>b.id==='plant').coordinates.at(-1)[1]+rad(branchCold)+actorHalf
 const approachTrial=[[approachX,3797,0],[approachX,approachAfterColdY,0]]
 const internalApproach={sourceColdCrossing:coldCross,westRawIntervalMm:f(availableWest),westShortfallMm:f(700-availableWest),eastRawIntervalMm:f(availableEast),eastShortfallMm:f(700-availableEast),
  necessaryWestRawJambMaximumMm:f(coldCross[0]-rad(branchCold)-700-arch.actualRadialFinish),trialApproachCentreX:f(approachX),turnAfterColdY:f(approachAfterColdY),trialApproach:approachTrial,
  relocatedEmitterPullConflictMm:f(tubeBoxGap(approachTrial,planBox(em.rotatedTrialPull,-1,2),actorHalf)),
  actualContinuousBodyPath:null,actualArchSupportAndEscape:null}
 const fullOldCargo=prior.inside.operations.cargoChecks.map(c=>({id:c.id,sourceProfile:c.nativeProfile,oldNativeSweptPrisms:c.conservativeSweptPrisms,
  overlapsNewRackAisleMm2:Math.max(...c.conservativeSweptPrisms.map(b=>area([b[0],b[1],b[3],b[4]],rack))),actualRetirement:null}))
 const occupantDrops=prior.access.gaugeRenewal
 return {schema:'had-wet-dry-trunk/1',units:'mm',scope:'Whole former Plant, no split. Static route comparison, not supported or pressure qualified. Keeps G111 exact.',settings,
  fixed:{bay:prior.exactFixedBay.access.bay,escape:prior.exactFixedBay.access.escapeAisleX,entryCassette:prior.entry.staggered.facetedPanel.verticesXZ,walkwayBands:input.bound.geometry.walkwayBands},
  nativeTrunk:{id:trunk.id,sourceProfile:trunk.selected3DProfile,sourceBand:trunk.ordinaryBand,sourceSectionCentres:section.sectionCentres,packets,oldRouteMinimumMm:min(oldPacketRows.map(q=>q.reserveMm)),oldPacketRows,
   loweredUpperTier:{z:2300,minimumPacketReserveMm:min(loweredPacketRows.map(q=>q.reserveMm)),minimumRetainedReserveMm:lowered.bounds.retainedMm,packetRows:loweredPacketRows},actualFittedPorts:null},
  routes,pathRows,packetRows,pairRows,boxRows,fanRows,cargo,utility620,archRows,staticMinima,stillLiveElectrical,
  conditionalStaticRoute:{allRepresentedMarginsMeet15:Object.values(staticMinima).every(v=>v>=settings.reserve)&&archRows.every(v=>v.rows.every(q=>q.straightAcrossFiniteThickness)),physicalConnectionProved:false},
  rack:{room,rack,originalRack,southAisleAtG111,southAisle,endpointRows,sourceGauge:renewal.gauge,sourceIdealReserves:renewal.reserves,
   minimumRequiredNorthShiftNarrowTransitionMm:f(requiredRackSouthMinimumAtNarrowTransition-fitMax),minimumRequiredNorthShiftConservativeMm:f(requiredRackSouthConservative-fitMax),maxRackSouthMm:fitMax,
   actualStationaryTailLoads:null,actualPositiveMovingDrive:null,actualReceivingDeckAndModuleTransfer:null,minimumAvailableCatchmentDepthAboveTargetMm:f(min(southAisle.aisleChecks.filter(v=>routes.some(q=>q.id===v.id)).map(v=>v.reserveMm))-settings.reserve),actualLeakCatchmentAndReceiver:null},
  emitter:{original:emitter,oldEmitterAxis:oldEmitter,relocatedBody:em.rotatedTrialBody,relocatedPull:em.rotatedTrialPull,trialBranchRows:emitterRows,pressurePairAndHeatingCommissioned:false},
  access:{doorEffectiveY:door,sourceDeck:deck,deckHeatPumpOverlapMm2:area(deck,protectedPlan.heatPump),eastDoorStripRawMm:eastDoorGap,southStageBottleneckRawMm:stageSouthGap,northReceiverBottleneckRawMm:receiverNorthGap,requiredClearAisleMm:700,internalApproach,actualDryApproachAndElevation:null,qualified:false},
  retirement:{cargo:fullOldCargo,oldControls:s.occupied.plant.controlsHydraulics,oldVessels:[s.occupied.plant.cylinder.station,s.occupied.plant.primaryBuffer.station],existingSafety:s.occupied.plant.independentSafety,
   necessarySequence:['Qualify west independent dry electrical/PV host and maintain both live cold cuts before any electrical relocation.', 'Qualify replacement DHW/heat and retain directly sensed independent T&P path until old vessels isolated/drained; positively capture/remove old cylinder and buffer through actual existing route; verify removed controls and blanked tails.', 'Relocate emitter only with matched pressure pair, both accessible valves, drain/isolation and temporary heat continuity; qualify pull and carrier before rack installation.', 'Capture both stationary tails on independent rated supports; depressurize trapped sections with witnessed open outlet; release only matched union body, capture moving fitting and prove first rest and return with no person beneath suspended load.', 'Prove independent collection at every fitting and release, dry warning, receiving limit, and safe overflow under blocked outlet without wetting independent aisle or electrical host.'],actualComplete:false},
  pressureDrainage:{sourceFlow:prior.designFlow,sourceColdReceivers:underSill.branches.map(c=>({id:c.id,relief:c.reliefReceiver})),oldCylinderD2Outfall:s.occupied.plant.independentSafety.outfall,minimumReleaseGaugeFloorMm:renewal.reserves.floor,maximumAdditionalBasinHeightInExistingDownwardSweepAt15ReserveMm:f(renewal.reserves.floor-settings.reserve),minimumAdditionalRackRisePerMmOfBasin:1,maximumRackRiseScreenNativeCoverMm:f(southAisle.minimumNativePacketSweepMm-settings.reserve),blockedDischargeDesignStressLitres:[1,5,20].map(minutes=>({minutes,volume:minutes*prior.designFlow.litresPerMinute})),actualBasinDepthAndDrainageSlope:null,
   adverseExternalGauge:{moving:occupantDrops.minimumMovingSiblingReserve,rest:occupantDrops.minimumRestSiblingReserve,stationaryTail:occupantDrops.minimumSameLegStationaryReserve},
   noCreditedSharedReceiver:true,actualSupplyPressureAndTemperature:null,actualPressureConnectedTrappedVolumeAndBleed:null,actualIndependentDrainInvertAndReceiver:null,actualDrainUnderBlockedOutlet:null,actualSiteReceiving:null,qualified:false},
  actual:settings.actual,completeRouteProved:false,physicalAcceptance:false,adoptedHouse:false,operationalPermission:false}
}
