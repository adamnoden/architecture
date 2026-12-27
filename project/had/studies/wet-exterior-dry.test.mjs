import assert from 'node:assert/strict'
import {test} from 'node:test'
import {compareWetExteriorDry,readG113ExteriorDry,evaluateDryReceivingSequence} from './wet-exterior-dry.mjs'

const g113=readG113ExteriorDry(),r=compareWetExteriorDry(g113)
test('exact G113 geometry, complete host/cargo shift and retained Study/escape remain distinct',()=>{
 assert.deepEqual(r.host.outer,[1000,-3675,3009,2209]);assert.deepEqual(r.host.room,[1429.5,-3245.5,2150,1350])
 assert.deepEqual(r.host.dryExternalApproach,[4009,-5425,1200,3959]);assert.equal(r.host.geometricIndependentDryEnvelopeScreen,true)
 assert.deepEqual(r.host.cargoLanes.map(v=>v.rest),[[1459.5,-4365,690,680],[2159.5,-4365,690,680]])
 assert(r.hostShiftProof.every(v=>v.moved[0]===v.old[0]&&v.moved[1]===v.old[1]-125&&v.moved[2]===v.old[2]&&v.moved[3]===v.old[3]))
 assert.deepEqual(r.preserved.studyAxis,[3210,1911.25,600]);assert.equal(r.preserved.escapeReserveMm,17.5)
 assert.deepEqual(r.preserved.studyReceiver,g113.dry.retained.localReceiver);assert.deepEqual(r.preserved.storage,g113.dry.retained.localStorage)
})
test('850×1939 sidecar and north-door/offset mouth preserve independent actor and stationary rest geometry only',()=>{
 const s=r.sidecar,a=s.offsetNorthDoorTrial,c=s.centredTrial
 assert.deepEqual(s.outer,[-744,-4264,1709,2798]);assert.deepEqual(s.room,[-314.5,-3834.5,850,1939])
 assert.deepEqual(s.approach,[-1944,-5464,1200,3998]);assert.deepEqual(s.door,[-744,-2620.5,429.5,700]);assert.equal(a.northOpeningReturnMm,25)
 assert.equal(s.widthReserveToActorAndReceiverMm,0);assert.equal(s.sourceLinearTwoCoilSeparateReceiverAndWorkerMm,1939);assert.equal(s.commonActorLinearTwoCoilsSeparateReceiverMm,2039)
 assert.equal(c.geometry.pair.sideWidthShortfallMm,350);assert.equal(c.geometry.actorApproachClear,false)
 assert.equal(a.geometry.pair.geometricallyDistinct,true);assert.equal(a.geometry.actorApproachClear,true);assert.equal(a.geometry.actorEscapeClear,true)
 assert.equal(a.ingress.maxOutsideAllowedUnionMm2,0);assert.equal(a.egress.maxOutsideAllowedUnionMm2,0)
 assert(a.geometry.activeLaneConflicts.every(x=>x.overlapMm2===0))
 assert.equal(a.geometry.fixedRestGapMm,25);assert.equal(a.coilAlignment.xOffsetFromOldRestCentreMm,500)
 assert.equal(a.coilAlignment.axialAlignmentRawOutsideRoomMm,175);assert.equal(a.coilAlignment.axialAlignmentAfterSettingDeficitMm,200)
 assert.equal(a.actualOperationQualified,false);assert.equal(r.completeDryRenewalQualified,false)
})
test('serial old/new whole coil transfer catches actor and sibling interference without inventing winding or support',()=>{
 const [old,newer]=r.sidecar.offsetNorthDoorTrial.movingCoils
 assert(old.entry.overlaps.some(v=>v.id==='actor reserved envelope'))
 assert(newer.entry.overlaps.some(v=>v.id==='actor reserved envelope'))
 assert.equal(newer.serialWithoutActorEntry.overlaps.length,0)
 assert(old.serialWithoutActorReversal.overlaps.some(v=>v.id==='new coil presenter'&&v.overlapMm2>=250000))
 assert.equal(old.afterBothActorAndOtherCoilRemoved.overlaps.length,0)
 assert.equal(r.protocol.geometricStages.at(-1).actualSupport,null)
 assert.equal(r.sidecar.offsetNorthDoorTrial.coilAlignment.actualFlexibleBendingAndPullForce,null)
})
test('separate optimistic reach and historical full platform sensitivity, no actual platform credit',()=>{
 const a=r.sidecar.offsetNorthDoorTrial
 assert.equal(a.reach.gradeComparatorReserveMm,-26.99681)
 assert.equal(a.optimisticPlatformSensitivity.gradeComparatorReserveMm,3.656978)
 assert.equal(a.historicalPlatform.lateralWidthDeficitMm,55)
 assert.equal(a.historicalPlatform.linearDeficitMm,261)
 assert.equal(a.optimisticPlatformSensitivity.actualSupportedPlatformAndReach,null)
 assert.equal(a.historicalPlatform.actualPlacementAndCapture,null)
})
test('frontage 1376 vs1360 and segmented line lengths do not grant independent workstations/supply/cuts',()=>{
 assert.equal(r.frontage.rawWidthMm,1376);assert.equal(r.frontage.requiredWidthMm,1360);assert.equal(r.frontage.reserveAboveTargetMm,16)
 assert.equal(r.frontage.widthShortfallWithoutCarrierMm,559);assert.equal(r.frontage.stationShortfallWithoutCarrierMm,709)
 assert.deepEqual(r.segmentation.segments.map(v=>v.spanMm),[504.5,1374.75,1374.75,1391,429.5,1481.75,93,194])
 assert.equal(r.segmentation.totalPlanLengthMm,6843.25);assert.equal(r.segmentation.allRigidLengthLowerBoundsFitEmptySidecar,true)
 assert(r.segmentation.segments.every(v=>v.actualStartAndEndStation===null&&v.actualSupportedRigidExtraction===null&&v.actualReverseInsertion===null))
 assert(r.segmentation.stations.some(v=>v.frontageRetainedLaneOverlapMm2>0))
 const ax=r.segmentation.axialSweeps
 assert.deepEqual(ax[0].outs[0].to,[460.5,-2425,600]);assert.equal(ax[0].outs[0].otherTerritoryConflicts.length,0)
 assert.equal(ax[0].outs[1].otherTerritoryConflicts[0].overlapMm2,47950)
 assert.deepEqual(ax[1].outs[1].collinearRetainedSiblingConflicts.map(q=>[q.id,q.overlapMm2]),[['D3',137475]])
 assert.equal(ax[3].outs[0].otherTerritoryConflicts.find(q=>q.id==='host independent service aisle').overlapMm2,88650)
 assert.deepEqual(ax[4].outs.map(o=>o.collinearRetainedSiblingConflicts.map(q=>q.overlapMm2)),[[45450],[45450]])
 assert.deepEqual(ax[5].outs[1].to,[3210,3418,600]);assert.equal(r.route.studyNorthAxialRest.shortfallMm,883)
 assert.equal(r.route.headroomSensitivity.afterSettingReserveMm,25)
 const c=r.route.fixedOffAxisCut
 assert.equal(c.wholeBranchRigidDeficitMm,98);assert.equal(c.throughWallRigidDeficitMm,5);assert.equal(c.throughWallRawCapReserveMm,0);assert.equal(c.midWallAccessible,false)
 assert.equal(c.independentCabinetSideDeficitMm,110)
 assert.deepEqual(c.studyNorthReceiverConflicts.map(v=>v.overlapMm2),[7525,5187]);assert.equal(c.cornerWorkerWestExcluded,true)
 assert.equal(r.route.supplyJoin.boardReceiverOverlapMm2,18900);assert.equal(r.route.supplyJoin.directX3210HostAisleOverlapMm2,18900)
 assert.equal(r.route.supplyJoin.overlapWithReturningFrontageMm2,144400)
})
test('adverse one-mm frontage and sidecar width controls',()=>{
 const a=compareWetExteriorDry(g113,{hostSouthShiftMm:108,clearWidthMm:849,clearLengthMm:1938})
 assert.equal(a.frontage.rawWidthMm,1359);assert.equal(a.frontage.reserveAboveTargetMm,-1)
 assert.equal(a.sidecar.widthReserveToActorAndReceiverMm,-1)
 assert.equal(a.sidecar.offsetNorthDoorTrial.geometry.pair.sideWidthShortfallMm,1)
 assert.equal(a.sidecar.offsetNorthDoorTrial.geometry.pair.geometricallyDistinct,false)
 const b=compareWetExteriorDry(g113,{hostSouthShiftMm:109,clearWidthMm:850,clearLengthMm:1939})
 assert.equal(b.frontage.reserveAboveTargetMm,0);assert.equal(b.physicalAcceptance,false)
})
test('source drift, invented evidence, reordered/loaded release and unverified physical claims fail closed',()=>{
 const drift=structuredClone(g113);drift.dry.retained.studyAxis[0]+=1
 assert.throws(()=>compareWetExteriorDry(drift),/Exact supplied G113/)
 assert.throws(()=>compareWetExteriorDry(g113,{actual:{...r.actual,actualRatedSupport:'assumed'}}))
 assert.throws(()=>compareWetExteriorDry(g113,{actual:{...r.actual,siteAndBoundary:'assumed'}}),/Unknown actual/)
 assert.equal(r.protocol.verification.declaredSequenceOnly,true)
 const sequence=structuredClone(r.protocol.declaredSequence);sequence[4].loadedTurn=true
 assert.equal(evaluateDryReceivingSequence(r.protocol.sourceStages,sequence).declaredSequenceOnly,false)
 assert(Object.values(r.actual).every(v=>v===null))
 assert.equal(r.completeRouteProved,false);assert.equal(r.operationalPermission,false);assert.equal(r.physicalAcceptance,false);assert.equal(r.adoptedHouse,false)
})
