/** Exact generation-40 predecessor; ordinary direct rear entry comparison, not a shared-document writer. */
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readGeorgianDesignSnapshot} from '../../../compiler/reference-house/current-design/georgian-source.js'
import {resolveCurrentDesign} from '../../../compiler/reference-house/current-design/resolve.js'
import {readBoundOccupiedServices} from '../../../compiler/reference-house/current-design/occupied-services.js'
import {compileOccupiedLightingGeometry,readOccupiedLightingGeometry} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-occupied.js'
import {readFittedStationSource,type FittedStationChoice} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-fitted-station.js'
import {readDirectFittedSource,compareRoomLightingDirectFitted} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-direct-fitted.js'
import {readHallAccessGeometry,type HallAccessChoice} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-hall-access.js'
import {compareDirectHallLighting} from '../../../compiler/reference-house/current-design/assemblies/room-lighting-direct-hall.js'
import {readStudyLightingSection} from './study-lighting-occupied-section.js'
import {deriveStudyRoomLightingService,type ServiceChoice} from './room-lighting-service.js'
import {compareDirectLightingPhotos} from './room-lighting-direct-photometry.js'
import {drawDirectPlan,drawDirectSection} from './room-lighting-direct-drawing.js'
const path=(n:string)=>new URL(n,import.meta.url),root=new URL('../../../',import.meta.url)
const read=(n:string):unknown=>JSON.parse(readFileSync(path(n),'utf8'))
const hash=(v:string|Buffer)=>createHash('sha256').update(v).digest('hex')
const predecessor=read('room-lighting-low-station.results.json') as {identity:string;sourceHashes:Record<string,string>;physicalAcceptance:boolean}
assert.equal(predecessor.identity,'8d3fdc30332d6fe9b777350e026e34026a3d7bb03fcf1b5147aa88d0b4904c69')
const {identity:oldIdentity,...oldBody}=predecessor
assert.equal(hash(JSON.stringify(oldBody)),oldIdentity)
for(const [p,sha] of Object.entries(predecessor.sourceHashes))assert.equal(hash(readFileSync(new URL(p,root))),sha,'Generation-40 source changed: '+p)
const earlier=read('room-lighting-system.results.json') as {sourceHashes:Record<string,string>;occupied:ReturnType<typeof compileOccupiedLightingGeometry>}
for(const [p,sha] of Object.entries(earlier.sourceHashes))assert.equal(hash(readFileSync(new URL(p,root))),sha,'Generation-39 source changed: '+p)
const design=resolveCurrentDesign(readGeorgianDesignSnapshot()),study=readStudyLightingSection(),native=readBoundOccupiedServices(design)
const basis=readOccupiedLightingGeometry(design,study),caseInput=read('room-lighting-occupied-candidate.json')
const occupied=compileOccupiedLightingGeometry(basis,caseInput)
assert.deepEqual(occupied,earlier.occupied,'Bound room source must reproduce prior exact geometry')
const room=occupied.rooms.find(r=>r.roomId==='GROUND/G-STUDY')
assert.ok(room&&'openings'in room&&room.openings)
const door=room.openings.find(r=>r.id==='GROUND/study-door')
assert.ok(door&&'doorApproachBoxesMm'in door&&door.doorApproachBoxesMm)
const service=deriveStudyRoomLightingService(study,read('room-lighting-service-inputs.json') as ServiceChoice)
assert.deepEqual(service,read('room-lighting-service.results.json'))
const fittedBasis=readFittedStationSource(study,service),fittedChoice=read('room-lighting-fitted-station-inputs.json') as FittedStationChoice
const fittedSource=readDirectFittedSource(fittedBasis,native,study.basis.source.occupiedBindingDigest,door.doorApproachBoxesMm)
const choice={crossingXZMm:[1150,600],workerCentreMm:[1035,2610],floorLampDeltaMm:[-10,0],chairDeltaMm:[0,-15]}
const direct=compareRoomLightingDirectFitted(fittedSource,fittedChoice,choice)
assert.equal(direct.status,'DIRECT_CONDITIONAL_PLAN_RESERVATION')
assert.equal(direct.workerAccess.status,'CLOSED_DOOR_ACCESS_SCREEN_ONLY')
const unchangedFurniture=compareRoomLightingDirectFitted(fittedSource,fittedChoice,{...choice,floorLampDeltaMm:[0,0],chairDeltaMm:[0,0]})
const defaultPosture=compareRoomLightingDirectFitted(fittedSource,fittedChoice,{...choice,workerCentreMm:direct.defaultPositiveWorker.centreMm,floorLampDeltaMm:[0,0],chairDeltaMm:[0,0]})
assert.equal(unchangedFurniture.status,'DIRECT_PLAN_REJECTED')
assert.equal(defaultPosture.status,'DIRECT_PLAN_REJECTED')
const hallBasis=readHallAccessGeometry(native,study.basis.source.occupiedBindingDigest)
const hallChoice:HallAccessChoice={crossingXZMm:[1150,600],hallStraightPresenterYMm:[hallBasis.hallFaceYMm,hallBasis.hallFaceYMm+direct.supply.receiverLengthMm],receiverWidthMm:service.choice.receiverWidthMm,minimumAccessGapMm:service.choice.minimumAccessGapMm,workerRadiusMm:fittedBasis.applianceComponents.operatorRadiusMm,workerReachLimitMm:fittedBasis.applianceComponents.reachLimitMm,workerShoulderMm:fittedBasis.applianceComponents.kneelingShoulderMm}
const turn={sourceId:direct.source.candidateSourceId,applicabilityDigest:direct.applicabilityDigest,occupiedBindingDigest:direct.source.bindingDigest,waterReplanBlob:direct.source.waterReplanBlob,hallTurnPlanMm:direct.supply.hallTurn.hallTurnPlanMm,bendCentrelineLimitsMm:direct.supply.hallTurn.bendCentrelineLimitsMm,bendRadiusMm:direct.supply.hallTurn.bendRadiusMm,inletTangentMm:fittedChoice.requirements.inletTangentMm}
const replay=(landingExtensionMm:number,turnSetbackMm:number,tailYMm:number)=>compareDirectHallLighting(hallBasis,hallChoice,turn,{schema:'ias-direct-hall-lighting-trial/1',sourceGeometryDigest:hallBasis.source.geometryDigest,landingExtensionMm,turnSetbackMm,tailSegmentIndex:3,tailYMm})
const requested=replay(50,43,3475),reachSensitivity=replay(50,60,3475),separated=replay(50,239,3475),largerLanding=replay(180,239,3475)
const contrasts=[replay(35,43,3475),replay(40,43,3475),replay(50,42,3475),replay(50,43,3485),replay(50,50,3475),replay(50,51,3475),replay(50,55,3475),requested,reachSensitivity,replay(50,238,3475),separated,replay(179,239,3475),largerLanding]
const hallSummary=(v:ReturnType<typeof replay>)=>({trial:v.source.trial,status:v.status,issues:v.issues,globalReserveMm:v.globalRoute.fixedReserveMm,globalControlling:v.globalRoute.controlling,supportMode:v.turn.supportMode,axialSeparationMm:v.turn.axialSeparationMm,workerEscapeMm:v.sensitivities.workerEscapeReserveMm,rectangularEscape:v.workerEscape.rectangularWorkReservation,trimGapMm:v.turn.controllingObstacle?.gapMm,outerReachMm:v.turn.outerReservationReach.reserveMm,stockReachMm:v.turn.stockCentreline.reach.reserveMm,turnWorkerMm:v.turn.workerRectangleGapMm,stemWorkerMm:v.stem.workerRectangleGapMm,stemOverlapMm2:v.turn.stemOverlapMm2,remainingAxialDepthMm:v.stem.planMm[3]-v.turn.translatedPlanMm[3],identity:v.applicabilityDigest,physicalAcceptance:v.physicalAcceptance})
assert.equal(requested.status,'CONDITIONAL_DIRECT_HALL_CIRCULAR_BODY_RESERVATION')
assert.ok(requested.turn.outerReservationReach.reserveMm<0)
assert.ok(requested.workerEscape.rectangularWorkReservation.reserveMm<0)
assert.equal(reachSensitivity.status,'CONDITIONAL_DIRECT_HALL_CIRCULAR_BODY_RESERVATION')
assert.ok(reachSensitivity.turn.outerReservationReach.reserveMm>0)
assert.ok(reachSensitivity.workerEscape.rectangularWorkReservation.reserveMm<0)
assert.equal(separated.turn.supportMode,'SEPARATED_STEM_AND_TURN_WITH_CONTINUATION_PLAN_SCREEN_ONLY')
assert.ok(separated.workerEscape.rectangularWorkReservation.reserveMm<0)
assert.equal(largerLanding.workerEscape.combinedRectangularStatus,'COMBINED_RECTANGULAR_PLAN_SCREEN_ONLY')
assert.equal(contrasts[9].status,'GEOMETRY_REJECTED')
assert.ok(contrasts[11].workerEscape.rectangularWorkReservation.reserveMm<25)
assert.equal(contrasts[0].status,'GEOMETRY_REJECTED')
assert.equal(contrasts[1].status,'CONDITIONAL_DIRECT_HALL_CIRCULAR_BODY_RESERVATION') // thin +40 is not a negative under combined hypotheses
assert.equal(contrasts[2].status,'GEOMETRY_REJECTED')
assert.equal(contrasts[3].status,'GEOMETRY_REJECTED')
assert.ok(contrasts[4].turn.outerReservationReach.reserveMm<0&&contrasts[5].turn.outerReservationReach.reserveMm>0)
const xyz=(v:readonly number[]):readonly[number,number,number]=>{assert.equal(v.length,3);return[v[0],v[1],v[2]]}
const photos=compareDirectLightingPhotos(basis,caseInput,read('room-lighting-photometry-inputs.json'),xyz(direct.product.outlet),[-10,0],[0,-15])
assert.equal(photos.kitchenUnchanged,true)
assert.deepEqual(photos.direct.occupied.station?.centreMm,direct.product.outlet)
assert.ok(photos.staleLead.occupied.lamp?.issues.includes('ROUTE_STATION_ENDPOINT_STALE'))
const sourcePaths=[
 'project/ias/studies/room-lighting-low-station.results.json','project/ias/studies/room-lighting-system.results.json','project/ias/studies/room-lighting-service.results.json',
 'project/ias/studies/room-lighting-occupied-candidate.json','project/ias/studies/room-lighting-service-inputs.json','project/ias/studies/room-lighting-fitted-station-inputs.json','project/ias/studies/room-lighting-photometry-inputs.json',
 'compiler/reference-house/current-design/assemblies/room-lighting-direct-fitted.ts','compiler/reference-house/current-design/assemblies/room-lighting-direct-hall.ts',
 'project/ias/studies/room-lighting-direct-photometry.ts','project/ias/studies/room-lighting-direct-drawing.ts','project/ias/studies/room-lighting-direct-station.ts'
]
const sourceHashes=Object.fromEntries(sourcePaths.map(p=>[p,hash(readFileSync(new URL(p,root)))]))
const body={schema:'ias-room-direct-station-result/1',scope:'Development comparison: no furnished, stair, protected-path, material, tool, electrical or physical adoption.',
 predecessor:{head:'d622088eae1cdcbed010188f3c53ae43a256e5de',tree:'a5c1971f0a1eb71d25fafa52564ed75003d0d440',identity:oldIdentity,oldHighAxes:[service.lowBoundary.previousAxisXZMm,service.lowBoundary.retainedAdjacentAxisXZMm]},sourceHashes,
 direct,negativeStudy:{unchangedFurniture:{status:unchangedFurniture.status,issues:unchangedFurniture.issues,identity:unchangedFurniture.applicabilityDigest},defaultPosture:{status:defaultPosture.status,issues:defaultPosture.issues,identity:defaultPosture.applicabilityDigest}},
 hall:{requested,reachSensitivity,separated,largerLanding,contrasts:contrasts.map(hallSummary),recommendation:'A +239 separated turn avoids the axial capture conflict but +50 landing still fails the square work reservation. +180 landing is the first tested whole-mm rectangular plan sensitivity; not adopted, zero global spare, stair/route/support and fitted tool remain unproved. Prefer a measured smaller tool/rest field before such a stair change.'},
 photos,physicalAcceptance:false,ownerAcceptance:false,engineeringSharedBindings:'Held for single RWT/CCR/Wick writer on composed exact source; no saved document or guard changed.'}
const identity=hash(JSON.stringify(body)),core=service.lowBoundary.coreFacesYMm
assert.equal(core.length,2)
const plan=drawDirectPlan(direct,separated,fittedBasis,identity),largePlan=drawDirectPlan(direct,largerLanding,fittedBasis,identity),section=drawDirectSection(direct,fittedBasis,[core[0],core[1]],identity)
const outputs={'room-lighting-direct-station.results.json':JSON.stringify({...body,identity},null,2)+'\n','room-lighting-direct-station-plan.svg':plan,'room-lighting-direct-station-landing-sensitivity.svg':largePlan,'room-lighting-direct-station-section.svg':section}
for(const [name,value] of Object.entries(outputs))if(process.argv.includes('--write'))writeFileSync(path(name),value);else assert.equal(readFileSync(path(name),'utf8'),value,'Stale direct station output '+name)
console.log(identity)
