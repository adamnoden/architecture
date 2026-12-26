// G111 comparative reassignment of both dry electrical functions. No actual
// circuit, plant retirement, enclosure, wet emitter change or access is credited.
import assert from 'node:assert/strict'
import {bindWetHouseSources} from './wet-house-sources.mjs'
import {tubeBoxGap} from './wet-terminal-assembly.mjs'
const f=n=>+n.toFixed(6),min=a=>Math.min(...a),x1=a=>a[0]+a[2],y1=a=>a[1]+a[3]
const area=(a,b)=>Math.max(0,Math.min(x1(a),x1(b))-Math.max(a[0],b[0]))*Math.max(0,Math.min(y1(a),y1(b))-Math.max(a[1],b[1]))
const inside=(a,b)=>min([a[0]-b[0],a[1]-b[1],x1(b)-x1(a),y1(b)-y1(a)])
const pointGap=(x,y,b)=>Math.hypot(Math.max(b[0]-x,x-x1(b),0),Math.max(b[1]-y,y-y1(b),0))
const plan=(b)=>[b[0],b[1],b[3],b[4]]
const box=p=>[p[0],p[1],-1,p[2],p[3],2]
const zpath=p=>p.map(([x,y])=>[x,y,0])
const lineGap=(p,b,r)=>f(tubeBoxGap(zpath(p),box(b),r))
export const wetHouseDryPairSettings={dividerWestMm:10620,dividerThicknessMm:194,settingEach:10,targetReserve:15,endOffsetMm:25,actorRadiusMm:325,
 actual:{plantCargoAndControlsRetirement:null,plantWetEmitterAndBranchRetirement:null,heatingReplacementAndRoomDuty:null,independentElectricalCircuitAndProtection:null,
  actualPvCablingIsolationAndCommissioning:null,actualDryEnclosureAndFireWeather:null,actualDryApproachAndThreshold:null,actualDryToolAndWorkingEnvelope:null,
  actualIndependentFixingsAndCapturedHandling:null,actualWetFailureContainmentAndReceiving:null,actualSafeSequentialDryOperation:null}}
export function compareWetHouseDryPair(s=wetHouseDryPairSettings){
 assert.deepEqual(Object.keys(s.actual).sort(),Object.keys(wetHouseDryPairSettings.actual).sort());assert(Object.values(s.actual).every(v=>v===null),'Actual dry-pair evidence cannot be invented')
 for(const k of ['dividerWestMm','dividerThicknessMm','settingEach','targetReserve','endOffsetMm','actorRadiusMm'])assert.equal(s[k],wetHouseDryPairSettings[k],'This exact source comparison must be rerun for revised territory')
 const input=bindWetHouseSources(),{source,bound,prior,account}=input,w=source.wet.source,g=w.geometry,u=source.occupied.utility,p=source.occupied.plant
 assert.equal(account.commit,'f06144a90c242d9a750fdc77e29f429190977378');assert.equal(account.artifacts['project/had/studies/wet-south-result.json'],'bf82dfa1b8c337a301ca5b6fab294ed48a02b498')
 const wall=id=>g.groundWalls.find(a=>a.id===id),plantWall=wall('plant-intermediate-arch'),south=plantWall.finishedFaces[1],north=wall('plant-north').finishedFaces[0],east=g.wallX[0],west=s.dividerWestMm+s.dividerThicknessMm,
  room=[west,south,east-west,north-south],centreX=west+room[2]/2,archRaw=plantWall.holes[0],arch=source.selectedHouse.model.internalArchControls
 assert.deepEqual(archRaw,[9650,10925]);assert.deepEqual(room,[10814,3797,756.5,1983.5]);assert.deepEqual([u.electricalStation[2],u.electricalStation[3],u.electricalWorkingField[2],u.electricalWorkingField[3]],[300,650,1000,650]);assert.deepEqual([u.PVinverter[2],u.PVinverter[3],u.PVworkingField[2],u.PVworkingField[3]],[250,500,1000,600])
 const returnScreen=[s.dividerWestMm,south,archRaw[1]-s.dividerWestMm,s.dividerThicknessMm],divider=[s.dividerWestMm,south,s.dividerThicknessMm,north-south],
  emitter=source.material.heat.emitterSchedule.find(o=>o.id==='plant-N'),emitterPlan=emitter.completePlanWithValvesAndBrackets
 assert.deepEqual(emitterPlan,source.selectedHouse.model.groundFurniture['service-emitter-plant-N']);assert.equal(emitter.renewal.requiredFrontPull,150)
 const emitterPull=[emitterPlan[0],emitterPlan[1],emitterPlan[2],emitterPlan[3]+emitter.renewal.requiredFrontPull]
 const nativeWetPair=emitter.pressurePairBranchPlan.map(q=>[...q,emitter.upperBranchAxisLocal]);nativeWetPair.push([...emitter.pressurePairBranchPlan.at(-1),0])
 const pairAxisPlan=nativeWetPair.map(q=>q.slice(0,2)),nativePairEnvelopeR=84
 const door=w.fittedFrame.effectiveClearYMm,doorMid=(door[0]+door[1])/2,bodyR=s.actorRadiusMm,bodyRequiredR=bodyR+s.settingEach+s.targetReserve,
  bodyEntryBand=[door[0]+bodyRequiredR,door[1]-bodyRequiredR],bodyCentreXBand=[west+bodyRequiredR,east-bodyRequiredR]
 const oldFixed=[{id:'cylinder',p:p.cylinder.station},{id:'buffer',p:p.primaryBuffer.station},{id:'controls',p:p.controlsHydraulics}]
 const cabinetY=south+s.endOffsetMm,pvY=north-s.endOffsetMm-u.PVinverter[2]
 const pv=[centreX-u.PVinverter[3]/2,pvY,u.PVinverter[3],u.PVinverter[2]],pvWork=[centreX-u.PVworkingField[3]/2,pvY-u.PVworkingField[2],u.PVworkingField[3],u.PVworkingField[2]]
 const layout=(id,eY)=>{
  const electrical=[centreX-u.electricalStation[3]/2,eY,u.electricalStation[3],u.electricalStation[2]],work=[centreX-u.electricalWorkingField[3]/2,y1(electrical),u.electricalWorkingField[3],u.electricalWorkingField[2]],
   southStance=[centreX,y1(electrical)+bodyRequiredR],northStance=[centreX,pvY-bodyRequiredR],
   obstacles=[{id:'electrical-cabinet',p:electrical},{id:'PV-device',p:pv},{id:'independent-return-screen',p:returnScreen},{id:'retained-wet-emitter',p:emitterPlan}]
  const accessAt=entryY=>{
   const entryPath=[[east,entryY],[centreX,entryY]],paths=[{id:'entry-to-electrical',points:[...entryPath,southStance]},{id:'entry-to-PV',points:[...entryPath,northStance]}]
   return paths.map(v=>({id:v.id,points:v.points,minimumSideContainmentMm:f(room[2]/2-bodyR-s.settingEach),doorReserveMm:f(Math.min(entryY-door[0],door[1]-entryY)-bodyR-s.settingEach),rows:obstacles.map(o=>({id:o.id,reserveMm:f(lineGap(v.points,o.p,bodyR)-s.settingEach)})),actualToolAndOperator:null,qualified:false}))
  }
  const access=accessAt(doorMid),shiftedDoorEntryY=Math.max(bodyEntryBand[0],Math.min(bodyEntryBand[1],Math.max(doorMid,southStance[1]))),shiftedAccess=accessAt(shiftedDoorEntryY)
  const bestDoorPlanePoint=bodyEntryBand[1],doorPlaneCabinetClearance=pointGap(east,bestDoorPlanePoint,electrical),possibleNorthEntryY=y1(electrical)+Math.sqrt(Math.max(0,bodyRequiredR*bodyRequiredR-(east-x1(electrical))**2))
  const pairLeak= [ ['electrical-cabinet',electrical],['electrical-field',work],['PV-device',pv],['PV-field',pvWork],['dry-room',room] ].map(([id,o])=>({id,conservativeProjectedWetPairGapMm:lineGap(pairAxisPlan,o,nativePairEnvelopeR),axisIntersectsPlan:lineGap(pairAxisPlan,o,0)<=0,actualIndependentWetBarrierAndReceiver:null}))
  const oldChecks=oldFixed.flatMap(o=>[{id:o.id,against:'electrical',overlapMm2:f(area(o.p,electrical))},{id:o.id,against:'PV',overlapMm2:f(area(o.p,pv))}])
  return {id,electrical,pv,workElectrical:work,workPV:pvWork,equipmentRoomReservesMm:[f(inside(electrical,room)-2*s.settingEach),f(inside(pv,room)-2*s.settingEach)],workingRoomReservesMm:[f(inside(work,room)-2*s.settingEach),f(inside(pvWork,room)-2*s.settingEach)],
   workingFieldsMutualOverlapMm2:f(area(work,pvWork)),eachWorkToOtherEquipmentOverlapMm2:[f(area(work,pv)),f(area(pvWork,electrical))],individualFieldsFitGeometrically:inside(work,room)>=2*s.settingEach+s.targetReserve&&inside(pvWork,room)>=2*s.settingEach+s.targetReserve,
   simultaneousDryTasksQualified:false,exclusiveDryTaskSequenceAndEgress:null,workingFieldBodyFullWidthSurplusMm:[f(work[2]-2*bodyRequiredR),f(pvWork[2]-2*bodyRequiredR)],
   exactReturnScreenOverlapMm2:f(area(electrical,returnScreen)),retainedWetEmitterOverlapMm2:f(area(electrical,emitterPlan)),retainedEmitterPullOverlapMm2:f(area(electrical,emitterPull)),oldChecks,access,shiftedDoorEntryY,shiftedAccess,
   southCabinetDoorPlane:{bestNorthCentreYMm:bestDoorPlanePoint,bestNorthCabinetClearanceMm:f(doorPlaneCabinetClearance),necessaryCentreYMm:f(possibleNorthEntryY),northEntryStationDeficitMm:f(bodyEntryBand[1]-possibleNorthEntryY),marginAfterBodyAndSettingMm:f(doorPlaneCabinetClearance-bodyR-s.settingEach),rawNorthDoorPlaneAtTargetPossible:doorPlaneCabinetClearance>=bodyRequiredR,actualTurnAndThreshold:null},pairLeak,
   qualified:false}
 }
 const literal=layout('nominal 25-mm end offsets',cabinetY)
 const screenAndEmitterOffset=layout('move south cabinet 25 mm beyond existing screen and emitter body',Math.max(y1(returnScreen),y1(emitterPlan))+s.endOffsetMm)
 const preserveEmitterPull=layout('move south cabinet 25 mm beyond retained emitter withdrawal',Math.max(y1(returnScreen),y1(emitterPull))+s.endOffsetMm)
 const cargo=prior.inside.operations.cargoChecks,cargoRows=cargo.map(c=>({id:c.id,sourcePath:c.nativeProfile.pathMm,completeDiameterMm:2*c.nativeProfile.completeRadiusMm,partitionOverlapsMm2:c.conservativeSweptPrisms.map(b=>f(area(plan(b),divider))),compartmentOverlapsMm2:c.conservativeSweptPrisms.map(b=>f(area(plan(b),room))),oldInternalDoorReserveMm:f(g.plantReferenceDoor.effectiveOpenClearWidth-2*c.nativeProfile.completeRadiusMm),actualRetirementAndAlternativeFutureCargo:null}))
 const protectedPlan=bound.geometry.protectedPlan,deck=w.fittedDoor.requiredClearExternalWorkDeckPlanMm,stage=protectedPlan.utilityStage,hp=protectedPlan.heatPump,foul=bound.geometry.foulStack,dock=protectedPlan.dock,
  gauge=prior.access.gaugeRenewal.sourceGauge,aisle=2*bodyRequiredR
 assert.deepEqual(gauge,[640,630,720]);assert.equal(prior.access.settings.actorRadius,bodyR)
 return {schema:'had-wet-house-dry-pair/1',sourceAccount:account,sourceIdentities:source.source,nativeOperationSourceBlobs:prior.inside.operationSourceBlobs,scope:'Only a conditional separate electrical pair within the existing shell. Deliberately retains failed literal and offset geometry; no equipment retirement or operational readiness.',
  room,sourceElectrical:u.electricalStation,sourceElectricalWorking:u.electricalWorkingField,sourcePV:u.PVinverter,sourcePVWorking:u.PVworkingField,sourcePVLocalZ:u.PVinverterLocalZ,
  divider:{plan:divider,reversibleReturnScreen:returnScreen,originalRawArchX:archRaw,structuralCoreY:plantWall.structuralCore,ringMm:arch.radialRing,rawSpringMm:arch.spring,rawHeadMm:arch.head,actualReturnIndependentFixingAndClassification:null,noMasonryInfillOrRingCut:true},
  literal,screenAndEmitterOffset,preserveEmitterPull,
  retainedWetEmitter:{source:emitter,physicalPlan:emitterPlan,requiredPullPlan:emitterPull,wetPressurePairAxis:nativeWetPair,existingPairComparisonRadiusMm:nativePairEnvelopeR,comparisonRadiusScope:'Existing native Utility heat-pair comparison radius reused conservatively for this Plant axis; actual Plant supports unknown and the exact axis itself enters dry room.',actualWetBranchRetirementAndIndependentBlank:null,actualReplacementHeatDuty:null,roomGenuinelyDry:false},
  cargoRetirement:{rows:cargoRows,oldControlsOverlapPVmm2:f(area(p.controlsHydraulics,pv)),priorVesselAndControlsRetirementProved:false},
  access:{doorRawY:g.opening.rawY,doorEffectiveY:door,doorConditionalClearWidthMm:w.fittedFrame.effectiveOpenWidthMm,doorConditionalClearHeightMm:w.fittedFrame.clearHeightMm,
   sourceParkedLeaf:w.fittedDoor.parkedLeafBoxMm,bodyEntryBand,bodyCentreXBand,deck,protectedDock:dock,heatPump:hp,stage,foul,
   deckHeatPumpOverlapMm2:f(area(deck,hp)),dockHeatPumpOverlapMm2:f(area(dock,hp)),southernWestGapMm:f(stage[0]-g.shell),southernEastGapMm:f(hp[0]-x1(stage)),northernGapMm:f(hp[0]-x1(foul)),requiredActorWidthMm:aisle,
   protectedWalkwayNotAUtilityCarrier:true,actualDryApproachDeckAndGrade:null,operationallyIndependent:false},
  renewal:{exactSourceProxyGaugeMm:gauge,persistentDryAisleMm:aisle,minimumTransverseGaugeMm:Math.min(gauge[0],gauge[1]),requiredCombinedWidthMm:Math.min(gauge[0],gauge[1])+aisle+s.targetReserve,
   combinedWidthSurplusMm:f(room[2]-Math.min(gauge[0],gauge[1])-aisle-s.targetReserve),gaugeIs620SourceStressNotActualElectricalCabinet:true,actualCabinetDimensionsToolCaptureAndSupport:null,actualIndependentAisleDuringHandling:null,qualified:false},
  cableAndWetSeparation:{actualIndependentDryFeederAndNewPenetration:null,priorFeederCrossingStillUnproved:prior.dryFeeder.actualDryProtectedCrossingFromEscapeToWork===null,actualPVStringRouteAndIndependentIsolation:null,actualWetEmitterReplacementHeatAndProtection:null},
  actual:s.actual,completeRouteProved:false,adoptedHouse:false,physicalAcceptance:false,siteAcceptance:false,operationalPermission:false}
}
