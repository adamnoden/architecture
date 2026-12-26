import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {compareRoomLightingFittedStation,type FittedStationChoice,type FittedStationSource} from './current-design/assemblies/room-lighting-fitted-station.js'

const c=JSON.parse(readFileSync('project/ias/studies/room-lighting-fitted-station-inputs.json','utf8')) as FittedStationChoice
// Recovered checkpoint comparison geometry; not a second live producer.
// Hall obstacle edit below is synthetic and explicitly scoped.
const s:FittedStationSource={
 sourceId:'pure-control:5d4c286a',crossingXZMm:[800,600],finishFacesYMm:[3150.5,3344.5],reservedStationPlanMm:[725,3075.5,875,3150.5],
 mouthMm:14,radialAllowanceMm:1,roomBands:[[1289.5,429.5,4703,489.5],[489.5,489.5,4703,1103],[489.5,1103,3303,1289.5],[429.5,1289.5,3303,2553],[429.5,2553,2720.5,3150.5]],
 occupied:[{id:'study-desk',box:[680,600,2280,1300]},{id:'study-chair',box:[900,1400,1900,2300]},{id:'service-emitter-study-W',box:[429.5,1325,629.5,2475]},{id:'candidate-floor-lamp-base',box:[469.5,2675.5,719.5,2925.5]}],
 ceilingZ:3100,operatorOffsetsMm:[300,430],applianceComponents:{plugEnvelopeMm:[60,70,30],unpluggedPlugEnvelopeMm:[60,70,52],plugDrawMm:60,socketGripNormalMm:100,operatorRadiusMm:300,reachLimitMm:600,clearanceMm:25,kneelingShoulderMm:600},
 floorConnectionMm:[594.5,2800.5,0],leadAllowanceMm:200,suppliedLeadMm:2500,retainedMI:{stockDiameterMm:6.6,capEnvelopeMm:[10,20]},doorRoughXMm:[1350,2250],frontDrawRequirementMm:50,receiverWidthMm:100,hallOccupied:[],board:{stationXYWHMm:[9397,1750,300,650],workingFieldXYWHMm:[9697,1750,1000,650],incoming:{id:'power-incoming',path:[[12000,2200,1500],[9697,2200,1500]]},dryDistribution:{id:'power-distribution',path:[[11200,1500,2925],[11200,5000,2925],[9800,5000,2925]]},retainedWays:[{way:'DB-UTILITY/L3/STUDY-LIGHTING',article:'HagerADB906R',ratedA:6},{way:'DB-UTILITY/L3/STUDY-SOCKETS',article:'HagerADB916R',ratedA:16}],obstacles:[]}
}

test('MK outer geometry changes station face and lead, with nominal rear alignment; alternatives preserve limits',()=>{
 const r=compareRoomLightingFittedStation(s,c)
 assert.deepEqual(r.station.directMounted.outlet,[800,3099.5,600])
 assert.deepEqual(r.station.directMounted.bodyPlanMm,[757,3099.5,843,3150.5])
 assert.deepEqual(r.station.directMounted.bodyZRangeMm,[557,643])
 assert.equal(r.station.reservedPlane.carrierGrossDepthMm,24)
 assert.equal(r.station.directMounted.appliance.status,'CONDITIONAL_APPLIANCE_ACCESS')
 assert.equal(r.station.directMounted.lead.reserveMm,1225.5)
 assert.deepEqual(r.station.directMounted.fixedBackboxPlanMm,[757,3112.5,843,3150.5])
 assert.equal(r.station.alternateSocket.status,'REAR_PORT_EXISTS_CENTRE_UNLOCATED')
 assert.equal(r.station.adverseSocket.status,'DIRECT_REAR_ENTRY_REJECTED')
 assert.equal(r.station.adverseSocket.faceY,3108.5)
 assert.equal(r.station.rearPort.status,'NOMINAL_PORT_ALIGNMENT_ONLY')
 assert.equal(r.station.rearPort.trialNominalReserveMm,2)
 assert.equal(r.station.frontComponentQualified,false)
 assert.equal(r.station.directMounted.pinCentreDomain.actualPinCentreMm,null)
 assert.equal(r.station.directMounted.pinCentreDomain.status,'BOUNDED_ACCESS_ONLY')
 assert.ok(r.station.directMounted.pinCentreDomain.boundedReachReserveMm>0)
})

test('same-section raw stock fails original mouth; trial cap absent physical evidence',()=>{
 const r=compareRoomLightingFittedStation(s,c)
 assert.ok(Math.abs(r.fixedFeed.stockDiagonalMm-12.7059041394)<1e-8)
 assert.ok(Math.abs(r.fixedFeed.requiredEffectiveMouthMm-14.7059041394)<1e-8)
 assert.equal(r.fixedFeed.mainCurrent.status,'RAW_STOCK_REJECTED')
 assert.equal(r.fixedFeed.mainTrial.status,'RAW_STOCK_SCREEN_ONLY')
 assert.equal(r.fixedFeed.targetHead.radialReserveMm,0.5)
 assert.equal(r.fixedFeed.targetHead.manufacturerEvidence,null)
 assert.equal(r.fixedFeed.comparisonStock[0]?.status,'RAW_STOCK_SCREEN_ONLY')
 assert.ok(r.fixedFeed.issues.includes('IAS_CONVENTIONAL_FIXED_FEED_CURRENT_MOUTH_REJECTED'))
 assert.equal(r.fixedFeed.receiverLengthMm,214)
 assert.equal(r.fixedFeed.hallPresenter.roomContained,null)
 assert.equal(r.fixedFeed.hallTurn.protectedRouteQualified,false)
 assert.equal(r.fixedFeed.stageTable.length,5)
 assert.equal(r.fixedFeed.unsupportedStateCount,null)
 assert.equal(r.fixedFeed.minimumWholeClearanceMm,null)
 assert.equal(r.fixedFeed.continuousSupplyQualified,false)
 assert.equal(r.protection.qualified,false)
 assert.equal(r.physicalAcceptance,false)
})

test('edited furniture withdraws body/plug screens; unchanged stock remains unchanged',()=>{
 const base=compareRoomLightingFittedStation(s,c)
 const edit=compareRoomLightingFittedStation({...s,occupied:[...s.occupied,{id:'furniture-edit',box:[765,3056,835,3110]}]},c)
 assert.notEqual(edit.applicabilityDigest,base.applicabilityDigest)
 assert.ok(edit.station.issues.includes('IAS_FITTED_STATION_BODY_DRAW_REJECTED'))
 assert.ok(edit.station.issues.includes('IAS_ROOM_SERVICE_OCCUPIED_ACCESS_REJECTED'))
 assert.deepEqual(edit.fixedFeed.mainTrial,base.fixedFeed.mainTrial)
 const hall=compareRoomLightingFittedStation({...s,hallOccupied:[{id:'hall-obstacle',box:[830,3400,870,3450]}]},c)
 assert.ok(hall.fixedFeed.issues.includes('IAS_CONVENTIONAL_FIXED_FEED_ROUTE_SCREEN_REJECTED'))
 assert.deepEqual(hall.station.directMounted.outlet,base.station.directMounted.outlet)
})

test('port absent, unknown, misaligned and trial head too large are adverse; centred port cannot grant fitted release',()=>{
 const absent=compareRoomLightingFittedStation(s,{...c,socket:{...c.socket,rearKnockoutPresent:false}})
 assert.equal(absent.station.rearPort.status,'REAR_PORT_ABSENT')
 assert.ok(absent.station.issues.includes('IAS_FITTED_STATION_PORT_ALIGNMENT_REJECTED'))
 const unknown=compareRoomLightingFittedStation(s,{...c,socket:{...c.socket,rearEntryOffsetXZMm:null}})
 assert.equal(unknown.station.rearPort.status,'PORT_UNLOCATED')
 const offset=compareRoomLightingFittedStation(s,{...c,socket:{...c.socket,rearEntryOffsetXZMm:[0,4]}})
 assert.equal(offset.station.rearPort.status,'PORT_ALIGNMENT_REJECTED')
 const centred=compareRoomLightingFittedStation(s,{...c,requirements:{...c.requirements,trialEffectiveMouthMm:14.6}})
 assert.ok(centred.fixedFeed.issues.includes('IAS_CONVENTIONAL_FIXED_FEED_TRIAL_MOUTH_OR_HEAD_REJECTED'))
 assert.equal(centred.station.frontComponentQualified,false)
 assert.equal(centred.physicalAcceptance,false)
 assert.throws(()=>compareRoomLightingFittedStation({...s,reservedStationPlanMm:[725,3075.5,875,3155.5]},c),/RESERVED_SOURCE_MISMATCH/)
})

test('existing board working field is independently screened; overlap is adverse but upstream low feed held always',()=>{
 const base=compareRoomLightingFittedStation(s,c)
 assert.deepEqual(base.upstreamBoard.boardFieldPlanMm,[9697,1750,10697,2400])
 assert.equal(base.upstreamBoard.geometryStatus,'DECLARED_WORKING_FIELD_STATIC_SCREEN_ONLY')
 assert.equal(base.upstreamBoard.newLowFeedQualified,false)
 const edit=compareRoomLightingFittedStation({...s,board:{...s.board,obstacles:[{id:'parked-washer',box:[10076,1500,10674,2100]}]}},c)
 assert.equal(edit.upstreamBoard.geometryStatus,'WORKING_FIELD_CONFLICT_SCREEN')
 assert.equal(edit.upstreamBoard.boardConflicts[0]?.fieldOverlapMm2,209300)
 assert.deepEqual(edit.station.directMounted.outlet,base.station.directMounted.outlet)
})
