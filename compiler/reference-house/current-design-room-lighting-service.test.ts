import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {compareRoomLightingService,compareLowStraightBoundary,screenStraightReceiverPlan} from './current-design/assemblies/room-lighting-service.js'
import {deriveStudyRoomLightingService,type ServiceChoice} from '../../project/ias/studies/room-lighting-service.js'
import {readStudyLightingSection} from '../../project/ias/studies/study-lighting-occupied-section.js'

const c={plugEnvelopeMm:[60,70,30],unpluggedPlugEnvelopeMm:[60,70,52],plugDrawMm:60,socketGripNormalMm:100,operatorRadiusMm:300,reachLimitMm:600,clearanceMm:25,kneelingShoulderMm:600}
const input={sourceId:'synthetic-geometry-control',stationId:'test-outlet',outlet:[500,1200,600],inward:[0,-1],roomBands:[[0,0,1200,1200]],occupied:[],ceilingZ:3100,operatorCentre:[600,770]}

test('ordinary plug removal owns station, moving plug and working access, not fixed supply or whole appliance handling',()=>{
 const r=compareRoomLightingService(input,c)
 assert.equal(r.status,'CONDITIONAL_APPLIANCE_ACCESS')
 assert.deepEqual(r.normalDrawPlanMm,[470,1088,530,1200])
 assert.deepEqual(r.usePlanMm,[470,1070,530,1200])
 assert.deepEqual(r.withdrawnPlanMm,[470,1088,530,1140])
 assert.ok(r.reachReserveMm>0)
 assert.equal(r.fixedSupplyRenewalQualified,false)
 assert.equal(r.completeFittedMovingEnvelopeQualified,false)
 assert.equal(r.unsupportedStateCount,null)
})

test('actual access logic rejects obstructed withdrawal, out of room and excess reach; unchanged local dimensions remain unchanged',()=>{
 const base=compareRoomLightingService(input,c)
 const obstruction=compareRoomLightingService({...input,occupied:[{id:'new-furniture',box:[470,1080,520,1120]}]},c)
 assert.ok(obstruction.issues.includes('IAS_ROOM_SERVICE_OCCUPIED_ACCESS_REJECTED'))
 assert.notEqual(base.applicabilityDigest,obstruction.applicabilityDigest)
 assert.deepEqual(base.normalDrawPlanMm,obstruction.normalDrawPlanMm)
 const reach=compareRoomLightingService({...input,outlet:[500,1200,2500]},c)
 assert.ok(reach.issues.includes('IAS_ROOM_SERVICE_OPERATOR_REACH_REJECTED'))
 const room=compareRoomLightingService({...input,roomBands:[[0,0,1200,1060]]},c)
 assert.ok(room.issues.includes('IAS_ROOM_SERVICE_DRAW_OUTSIDE_ROOM'))
 assert.throws(()=>compareRoomLightingService({...input,inward:[1,1]},c))
})

test('overlapping room bands do not create false coverage for an operator/access strip over a gap',()=>{
 const r=compareRoomLightingService({...input,roomBands:[[0,0,1200,500],[0,0,1200,500],[0,1000,1200,1200]]},c)
 assert.equal(r.operatorContained,false)
 assert.equal(r.useContained,true)
})

const b={sourceId:'synthetic-boundary-control',existingAxis:[960,2925],adjacentAxis:[1000,2965],coreFacesYMm:[3177.5,3317.5],finishFacesYMm:[3150.5,3344.5],wallXRangeMm:[0,2817.5],doorRoughXMm:[1350,2250],crossingXZMm:[700,600],mouthMm:14,stockDiameterMm:6.6,capEnvelopeMm:[10,20],guideRadialAllowanceMm:1,boreMm:20,roomHeightMm:3100,settingMm:5}
test('different low straight boundary owns new cut and both exterior receiving fields; no complete fit credit',()=>{
 const r=compareLowStraightBoundary(b)
 assert.equal(r.status,'LOW_STRAIGHT_COMPARISON_ONLY')
 assert.equal(r.rawRadialReserveMm,2.7)
 assert.equal(r.capRadialReserveMm,1)
 assert.deepEqual(r.studyStraightReceiverYMm,[2936.5,3150.5])
 assert.deepEqual(r.hallStraightPresenterYMm,[3344.5,3558.5])
 assert.equal(r.newBoundaryQualified,false)
 assert.equal(r.continuousSupplyQualified,false)
 assert.equal(r.minimumWholeClearanceMm,null)
 const door=compareLowStraightBoundary({...b,crossingXZMm:[1800,600]})
 assert.ok(door.issues.includes('IAS_ROOM_LOW_BOUNDARY_APERTURE_GEOMETRY_REJECTED'))
 const narrow=compareLowStraightBoundary({...b,mouthMm:11.5})
 assert.ok(narrow.issues.includes('IAS_ROOM_LOW_BOUNDARY_RAW_STOCK_REJECTED'))
 const deeper=compareLowStraightBoundary({...b,finishFacesYMm:[3140.5,3344.5]})
 assert.equal(deeper.axialRequirementMm,r.axialRequirementMm+10)
 assert.notEqual(deeper.applicabilityDigest,r.applicabilityDigest)
 assert.equal(deeper.rawRadialReserveMm,r.rawRadialReserveMm)
})

test('finite receiver reservation checks occupied field and withholds an unbound hall',()=>{
 const hall=screenStraightReceiverPlan(800,[3344.5,3558.5],100,25,[],null)
 assert.equal(hall.status,'BOUNDED_OBSTACLE_SCREEN_ONLY')
 assert.equal(hall.roomContained,null)
 const room=[[429.5,2553,2720.5,3150.5]]
 const floor=[{id:'floor-lamp',box:[469.5,2675.5,719.5,2925.5]}]
 const positive=screenStraightReceiverPlan(800,[2936.5,3150.5],100,25,floor,room)
 const adverse=screenStraightReceiverPlan(700,[2936.5,3150.5],100,25,floor,room)
 assert.equal(positive.status,'CONDITIONAL_STRIP_GEOMETRY')
 assert.equal(adverse.status,'REJECTED')
 assert.ok(positive.objectChecks[0]!.gapMm>25)
 assert.equal(adverse.objectChecks[0]!.gapMm,11)
})

test('live saved occupied adapter recomputes after the actual service candidate and does not reinterpret prior held feed',()=>{
 const s=readStudyLightingSection(),choice=JSON.parse(readFileSync('project/ias/studies/room-lighting-service-inputs.json','utf8')) as ServiceChoice
 const r=deriveStudyRoomLightingService(s,choice)
 assert.equal(r.appliance.outlet[0],s.lighting.corner.socketCentreMm[0])
 assert.equal(r.appliance.outlet[1],s.lighting.corner.socketCentreMm[1])
 assert.equal(r.lowBoundary.crossingXZMm[0],s.basis.room.door.rough[0]!+choice.lowCrossingDoorwardOffsetMm)
 assert.equal(r.sourceWitness.existingLightingContinuity.newInstalledIntermediateJoints,0)
 const edit=deriveStudyRoomLightingService(s,{...choice,lowCrossingDoorwardOffsetMm:10})
 assert.ok(edit.lowBoundary.issues.includes('IAS_ROOM_LOW_BOUNDARY_APERTURE_GEOMETRY_REJECTED'))
 assert.deepEqual(edit.appliance.normalDrawPlanMm,r.appliance.normalDrawPlanMm)
 assert.notEqual(edit.sourceId,r.sourceId)
 assert.equal(edit.physicalAcceptance,false)
 assert.equal(r.receivers.study.status,'CONDITIONAL_STRIP_GEOMETRY')
 assert.equal(r.receivers.hall.roomContained,null)
 assert.ok(r.receivers.doorRoughGapMm>0)
 assert.equal(r.localOpenRoute.newOutlet[0],r.lowBoundary.crossingXZMm[0])
 assert.equal(r.localOpenRoute.newStation.status,'CONDITIONAL_APPLIANCE_ACCESS')
 assert.ok(r.localOpenRoute.leadReserveMm>0)
 const obstruct=deriveStudyRoomLightingService(s,{...choice,surfaceStationProjectionMm:200})
 assert.ok(obstruct.localOpenRoute.newStation.issues.includes('IAS_ROOM_SERVICE_OCCUPIED_ACCESS_REJECTED'))
 assert.deepEqual(obstruct.appliance.normalDrawPlanMm,r.appliance.normalDrawPlanMm)
})
