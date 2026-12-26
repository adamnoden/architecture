import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {compareRoomLightingDirectFitted,screenDirectStationNativeDoor,type DirectFittedSource,type NativeStudyDoor} from './current-design/assemblies/room-lighting-direct-fitted.js'
import type {FittedStationChoice,FittedStationSource} from './current-design/assemblies/room-lighting-fitted-station.js'
const c=JSON.parse(readFileSync('project/ias/studies/room-lighting-fitted-station-inputs.json','utf8')) as FittedStationChoice
// Recovered checkpoint comparison geometry; not a second live producer.
// Hall obstacle edit below is synthetic and explicitly scoped.
const s:FittedStationSource={
 sourceId:'pure-control:d622088e',crossingXZMm:[800,600],finishFacesYMm:[3150.5,3344.5],reservedStationPlanMm:[725,3075.5,875,3150.5],
 mouthMm:14,radialAllowanceMm:1,roomBands:[[1289.5,429.5,4703,489.5],[489.5,489.5,4703,1103],[489.5,1103,3303,1289.5],[429.5,1289.5,3303,2553],[429.5,2553,2720.5,3150.5]],
 occupied:[{id:'study-desk',box:[680,600,2280,1300]},{id:'study-chair',box:[900,1400,1900,2300]},{id:'service-emitter-study-W',box:[429.5,1325,629.5,2475]},{id:'candidate-floor-lamp-base',box:[469.5,2675.5,719.5,2925.5]}],
 ceilingZ:3100,operatorOffsetsMm:[300,430],applianceComponents:{plugEnvelopeMm:[60,70,30],unpluggedPlugEnvelopeMm:[60,70,52],plugDrawMm:60,socketGripNormalMm:100,operatorRadiusMm:300,reachLimitMm:600,clearanceMm:25,kneelingShoulderMm:600},
 floorConnectionMm:[594.5,2800.5,0],leadAllowanceMm:200,suppliedLeadMm:2500,retainedMI:{stockDiameterMm:6.6,capEnvelopeMm:[10,20]},doorRoughXMm:[1350,2250],frontDrawRequirementMm:50,receiverWidthMm:100,hallOccupied:[],board:{stationXYWHMm:[9397,1750,300,650],workingFieldXYWHMm:[9697,1750,1000,650],incoming:{id:'power-incoming',path:[[12000,2200,1500],[9697,2200,1500]]},dryDistribution:{id:'power-distribution',path:[[11200,1500,2925],[11200,5000,2925],[9800,5000,2925]]},retainedWays:[{way:'DB-UTILITY/L3/STUDY-LIGHTING',article:'HagerADB906R',ratedA:6},{way:'DB-UTILITY/L3/STUDY-SOCKETS',article:'HagerADB916R',ratedA:16}],obstacles:[]}
}


const door=JSON.parse(readFileSync('project/had/studies/water-replan.json','utf8')).model.studyDoorOperation as NativeStudyDoor
const src:DirectFittedSource={fitted:s,bindingDigest:'synthetic-control-native-door',waterReplanBlob:'local-native-source-control',door,legacyApproachBoxes:[[1350,2250.5,2250,3150.5]]}
const choice={crossingXZMm:[1150,600],workerCentreMm:[1035,2610],floorLampDeltaMm:[-10,0],chairDeltaMm:[0,-15]}

test('entire direct relocated MK and signed worker, actual inward native door and bounded support rest',()=>{
 const r=compareRoomLightingDirectFitted(src,c,choice)
 assert.equal(r.workerAccess.status,'CLOSED_DOOR_ACCESS_SCREEN_ONLY')
 assert.deepEqual(r.workerAccess.pathMm,[[2275,2800],[2275,2610],[1035,2610]])
 assert.deepEqual(r.workerAccess.reversePathMm,[[1035,2610],[2275,2610],[2275,2800]])
 assert.deepEqual(r.product.outlet,[1150,3099.5,600])
 assert.deepEqual(r.product.bodyPlanMm,[1107,3099.5,1193,3150.5])
 assert.equal(r.roomSideFixedCarrierLateralMm,0)
 assert.equal(r.appliance.lead.reserveMm,865.5)
 assert.equal(r.appliance.pinReachReserveMm>0,true)
 assert.equal(r.appliance.actualPinCentreMm,null)
 assert.equal(r.supply.receiverLengthMm,214)
 assert.equal(r.supply.workerReceiverGapMm,26.5)
 assert.equal(r.legacyApproach.status,'LEGACY_FULL_APPROACH_REJECTED')
 assert.equal(r.defaultPositiveWorker.nativeDoor.status,'NATIVE_INWARD_GEOMETRY_REJECTED')
 assert.equal(r.nativeDoor.status,'NATIVE_INWARD_OPERATION_SCREEN_ONLY')
 assert.equal(r.frontRest.restReceiverGapMm,32)
 assert.equal(r.supply.unsupportedStateCount,null)
 assert.equal(r.supply.reverseFittedSequenceQualified,false)
 assert.equal(r.protectedRouteAcceptance,false)
 assert.equal(r.physicalAcceptance,false)
 assert.equal(r.status,'DIRECT_CONDITIONAL_PLAN_RESERVATION')
})

test('retained lamp or unmoved chair/receiver posture independently reject same direct station',()=>{
 const baseline=compareRoomLightingDirectFitted(src,c,choice)
 const unedited=compareRoomLightingDirectFitted(src,c,{...choice,floorLampDeltaMm:[0,0],chairDeltaMm:[0,0]})
 assert.equal(unedited.status,'DIRECT_PLAN_REJECTED')
 assert.ok(unedited.issues.includes('IAS_ROOM_SERVICE_OCCUPIED_ACCESS_REJECTED'))
 const overlapped=compareRoomLightingDirectFitted(src,c,{...choice,workerCentreMm:[1035,2669.5],chairDeltaMm:[0,0]})
 assert.ok(overlapped.issues.includes('IAS_DIRECT_FITTED_WORKER_RECEIVER_REJECTED'))
 assert.ok(overlapped.issues.includes('IAS_DIRECT_FITTED_WORKER_ACCESS_PATH_REJECTED'))
 assert.deepEqual(overlapped.product.outlet,baseline.product.outlet)
 assert.notEqual(overlapped.applicabilityDigest,baseline.applicabilityDigest)
 assert.deepEqual(overlapped.supply.mainCurrent,baseline.supply.mainCurrent)
})

test('door/native arm or wrong parking side cannot create a false simultaneous release',()=>{
 const r=compareRoomLightingDirectFitted(src,c,{...choice,frontParkingOffsetMm:150})
 assert.ok(r.issues.includes('IAS_DIRECT_FITTED_NATIVE_DOOR_REJECTED')||r.issues.includes('IAS_DIRECT_FITTED_FRONT_REST_REJECTED'))
 const doorConflict=screenDirectStationNativeDoor(door,[{id:'blocking-open-leaf',box:[1365,2750,1395,2850]}],25)
 assert.equal(doorConflict.status,'NATIVE_INWARD_GEOMETRY_REJECTED')
 assert.ok(doorConflict.checks[0]!.leafLowerBoundMm<0)
 assert.equal(doorConflict.actualDoorHardwareQualified,false)
 assert.throws(()=>compareRoomLightingDirectFitted({...src,door:{...door,rough:[1300,2250]}},c,choice),/SOURCE_INVALID/)
})

test('trial mouth and front rest require actual clear passage even when station geometry is unchanged',()=>{
 const r=compareRoomLightingDirectFitted(src,{...c,requirements:{...c.requirements,trialEffectiveMouthMm:14.6}},choice)
 assert.ok(r.issues.includes('IAS_DIRECT_FITTED_FEED_TRIAL_REJECTED'))
 assert.equal(r.supply.targetHead.manufacturerEvidence,null)
 assert.equal(r.materialAdmission,false)
 const low=compareRoomLightingDirectFitted(src,c,{...choice,crossingXZMm:[1150,65]})
 assert.ok(low.issues.includes('IAS_DIRECT_FITTED_PIN_DOMAIN_REJECTED'))
 assert.ok(low.issues.includes('IAS_DIRECT_FITTED_BODY_OR_PORT_REJECTED'))
})
